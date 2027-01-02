package com.raize.tracker;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationCompat;

public class BackgroundGpsService extends Service {
    public static final String CHANNEL_ID = "raize_bg_gps_channel";
    public static final int NOTIFICATION_ID = 4107;
    public static final String EXTRA_TITLE = "title";
    public static final String EXTRA_TEXT = "text";

    public interface LocationCallback {
        void onLocation(Location location);
    }

    private static volatile LocationCallback locationCallback = null;
    private static volatile boolean running = false;

    private static final long GPS_MIN_TIME_MS = 1000L;
    private static final float GPS_MIN_DISTANCE_M = 0f;
    private static final float MAX_NATIVE_ACCURACY_M = 28f;
    private static final long MAX_FIX_AGE_NS = 10_000_000_000L; // 10 seconds

    private LocationManager locationManager;
    private PowerManager.WakeLock wakeLock;
    private long lastAcceptedElapsedNanos = 0L;

    private boolean isAcceptableGpsFix(@Nullable Location location) {
        if (location == null) return false;
        // Only accept pure GNSS/GPS fixes — never mix cell/Wi-Fi NETWORK_PROVIDER into route tracking
        if (!LocationManager.GPS_PROVIDER.equals(location.getProvider())) return false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            if (location.isMock()) return false;
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.JELLY_BEAN_MR2) {
            if (location.isFromMockProvider()) return false;
        }

        double lat = location.getLatitude();
        double lng = location.getLongitude();
        if (Double.isNaN(lat) || Double.isNaN(lng) || (lat == 0.0 && lng == 0.0)) return false;

        if (!location.hasAccuracy() || location.getAccuracy() <= 0f || location.getAccuracy() > MAX_NATIVE_ACCURACY_M) {
            return false;
        }

        long fixNanos = location.getElapsedRealtimeNanos();
        long nowNanos = SystemClock.elapsedRealtimeNanos();
        if (fixNanos <= 0L || (nowNanos - fixNanos) > MAX_FIX_AGE_NS) {
            return false;
        }
        if (fixNanos <= lastAcceptedElapsedNanos) {
            return false;
        }
        lastAcceptedElapsedNanos = fixNanos;
        return true;
    }

    private final LocationListener locationListener = new LocationListener() {
        @Override
        public void onLocationChanged(@NonNull Location location) {
            if (!isAcceptableGpsFix(location)) return;
            LocationCallback cb = locationCallback;
            if (cb != null) {
                cb.onLocation(location);
            }
        }

        @Override
        public void onStatusChanged(String provider, int status, Bundle extras) {}

        @Override
        public void onProviderEnabled(@NonNull String provider) {}

        @Override
        public void onProviderDisabled(@NonNull String provider) {}
    };

    public static void setLocationCallback(@Nullable LocationCallback callback) {
        locationCallback = callback;
    }

    public static boolean isRunning() {
        return running;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        locationManager = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        createNotificationChannel();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String title = "Raize & PrismZ1 GPS Tracking";
        String text = "Recording your route in the background";
        if (intent != null) {
            String t = intent.getStringExtra(EXTRA_TITLE);
            String m = intent.getStringExtra(EXTRA_TEXT);
            if (t != null && !t.isEmpty()) title = t;
            if (m != null && !m.isEmpty()) text = m;
        }

        Notification notification = buildNotification(title, text);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }

        acquireWakeLock();
        startLocationUpdates();
        running = true;
        return START_STICKY;
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "Background GPS Tracking",
                NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("Keeps GPS tracking active when screen is off or app is minimized");
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }

    private Notification buildNotification(String title, String text) {
        Intent launchIntent = new Intent(this, MainActivity.class);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            piFlags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent pendingIntent = PendingIntent.getActivity(this, 0, launchIntent, piFlags);

        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle(title)
            .setContentText(text)
            .setSmallIcon(android.R.drawable.ic_menu_mylocation)
            .setOngoing(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setCategory(NotificationCompat.CATEGORY_NAVIGATION)
            .setContentIntent(pendingIntent)
            .build();
    }

    private void acquireWakeLock() {
        if (wakeLock != null && wakeLock.isHeld()) return;
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "RaizeTracker::BackgroundGpsWakeLock");
            wakeLock.setReferenceCounted(false);
            wakeLock.acquire(12 * 60 * 60 * 1000L); // up to 12 hours safety cap
        }
    }

    private void releaseWakeLock() {
        if (wakeLock != null && wakeLock.isHeld()) {
            try {
                wakeLock.release();
            } catch (Exception ignored) {}
        }
        wakeLock = null;
    }

    private void startLocationUpdates() {
        if (locationManager == null) return;
        boolean hasFine = ActivityCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION)
            == PackageManager.PERMISSION_GRANTED;
        boolean hasCoarse = ActivityCompat.checkSelfPermission(this, Manifest.permission.ACCESS_COARSE_LOCATION)
            == PackageManager.PERMISSION_GRANTED;
        if (!hasFine && !hasCoarse) return;

        try {
            locationManager.removeUpdates(locationListener);
        } catch (Exception ignored) {}

        lastAcceptedElapsedNanos = 0L;

        // Pure 1Hz GNSS updates (minTime=1000ms, minDistance=0m) for crisp Doppler speed & spike-free polylines
        try {
            if (locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
                locationManager.requestLocationUpdates(
                    LocationManager.GPS_PROVIDER,
                    GPS_MIN_TIME_MS,
                    GPS_MIN_DISTANCE_M,
                    locationListener,
                    Looper.getMainLooper()
                );
            }
        } catch (Exception ignored) {}

        // Emit last known GPS location immediately only if very fresh (< 10s) and accurate (<= 25m)
        try {
            Location lastGps = locationManager.getLastKnownLocation(LocationManager.GPS_PROVIDER);
            if (lastGps != null
                && lastGps.hasAccuracy()
                && lastGps.getAccuracy() > 0f
                && lastGps.getAccuracy() <= 25f
                && isAcceptableGpsFix(lastGps)) {
                LocationCallback cb = locationCallback;
                if (cb != null) cb.onLocation(lastGps);
            }
        } catch (Exception ignored) {}
    }

    @Override
    public void onDestroy() {
        running = false;
        if (locationManager != null) {
            try {
                locationManager.removeUpdates(locationListener);
            } catch (Exception ignored) {}
        }
        releaseWakeLock();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE);
        } else {
            stopForeground(true);
        }
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
