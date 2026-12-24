package com.raize.tracker;

import android.Manifest;
import android.content.Intent;
import android.os.Build;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(
    name = "BackgroundGps",
    permissions = {
        @Permission(
            alias = "location",
            strings = {
                Manifest.permission.ACCESS_FINE_LOCATION,
                Manifest.permission.ACCESS_COARSE_LOCATION
            }
        ),
        @Permission(
            alias = "notifications",
            strings = {
                Manifest.permission.POST_NOTIFICATIONS
            }
        )
    }
)
public class BackgroundGpsPlugin extends Plugin {

    @Override
    public void load() {
        super.load();
        BackgroundGpsService.setLocationCallback(location -> {
            if (location == null) return;
            JSObject data = new JSObject();
            data.put("latitude", location.getLatitude());
            data.put("longitude", location.getLongitude());
            data.put("accuracy", location.hasAccuracy() ? location.getAccuracy() : 25.0);
            if (location.hasSpeed()) {
                data.put("speed", location.getSpeed());
            } else {
                data.put("speed", JSONObjectNull());
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && location.hasSpeedAccuracy()) {
                data.put("speedAccuracy", location.getSpeedAccuracyMetersPerSecond());
            } else {
                data.put("speedAccuracy", JSONObjectNull());
            }
            if (location.hasBearing()) {
                data.put("bearing", location.getBearing());
            } else {
                data.put("bearing", JSONObjectNull());
            }
            data.put("provider", location.getProvider() != null ? location.getProvider() : "gps");
            data.put("elapsedMs", location.getElapsedRealtimeNanos() / 1_000_000L);
            data.put("timestamp", location.getTime() > 0 ? location.getTime() : System.currentTimeMillis());
            notifyListeners("location", data);
        });
    }

    private Object JSONObjectNull() {
        return org.json.JSONObject.NULL;
    }

    @PluginMethod
    public void start(PluginCall call) {
        if (getPermissionState("location") != PermissionState.GRANTED) {
            requestPermissionForAlias("location", call, "onLocationPermissionResult");
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
            && getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "onNotificationPermissionResult");
            return;
        }
        startServiceInternal(call);
    }

    @PermissionCallback
    private void onLocationPermissionResult(PluginCall call) {
        if (getPermissionState("location") != PermissionState.GRANTED) {
            call.reject("Location permission is required for background GPS tracking.");
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
            && getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "onNotificationPermissionResult");
            return;
        }
        startServiceInternal(call);
    }

    @PermissionCallback
    private void onNotificationPermissionResult(PluginCall call) {
        // Start even if notification permission was declined; service still runs
        startServiceInternal(call);
    }

    private void startServiceInternal(PluginCall call) {
        String title = call.getString("title", "Raize & PrismZ1 GPS Tracking");
        String text = call.getString("text", "Recording your route in the background");

        Intent serviceIntent = new Intent(getContext(), BackgroundGpsService.class);
        serviceIntent.putExtra(BackgroundGpsService.EXTRA_TITLE, title);
        serviceIntent.putExtra(BackgroundGpsService.EXTRA_TEXT, text);
        ContextCompat.startForegroundService(getContext(), serviceIntent);

        JSObject ret = new JSObject();
        ret.put("started", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        Intent serviceIntent = new Intent(getContext(), BackgroundGpsService.class);
        getContext().stopService(serviceIntent);
        JSObject ret = new JSObject();
        ret.put("stopped", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void isRunning(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("running", BackgroundGpsService.isRunning());
        call.resolve(ret);
    }
}
