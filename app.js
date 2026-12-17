(() => {
  const STORAGE_KEY = "raize_fuel_trips_v1";
  const LAST_PRICE_KEY = "raize_last_fuel_price_v1";
  const RAIZE_TANK_LITERS = 36;
  const MAX_ACCEPTABLE_ACCURACY_M = 60;
  const MIN_STEP_KM = 0.008; // 8 m jitter filter
  const STOP_RADIUS_KM = 0.035; // 35 m radius for stop detection
  const STOP_DWELL_MS = 60000; // 1 minute stationary = stop
  const MAX_STORED_POINTS = 1500;

  // Form elements
  const form = document.getElementById("trip-form");
  const dateInput = document.getElementById("trip-date");
  const timeInput = document.getElementById("trip-time");
  const avgKmlInput = document.getElementById("avg-kml");
  const distanceInput = document.getElementById("distance-km");
  const priceInput = document.getElementById("fuel-price");
  const noteInput = document.getElementById("trip-note");
  const previewLitersEl = document.getElementById("preview-liters");
  const previewTankEl = document.getElementById("preview-tank");
  const previewCostEl = document.getElementById("preview-cost");
  const formErrorEl = document.getElementById("form-error");
  const submitBtn = document.getElementById("submit-btn");
  const setNowBtn = document.getElementById("set-now-btn");
  const resetBtn = document.getElementById("reset-btn");
  const attachedBannerEl = document.getElementById("attached-route-banner");
  const attachedSummaryEl = document.getElementById("attached-route-summary");
  const clearAttachedBtn = document.getElementById("clear-attached-btn");

  // Tracker elements
  const startTrackBtn = document.getElementById("start-track-btn");
  const stopTrackBtn = document.getElementById("stop-track-btn");
  const trackerStatusPill = document.getElementById("tracker-status-pill");
  const trackDistanceEl = document.getElementById("track-distance");
  const trackDurationEl = document.getElementById("track-duration");
  const trackPointsEl = document.getElementById("track-points");
  const trackerNoticeEl = document.getElementById("tracker-notice");
  const liveMapPlaceholder = document.getElementById("live-map-placeholder");

  // History & stats elements
  const statDistanceEl = document.getElementById("stat-distance");
  const statLitersEl = document.getElementById("stat-liters");
  const statAvgEl = document.getElementById("stat-avg");
  const statCountEl = document.getElementById("stat-count");
  const exportCsvBtn = document.getElementById("export-csv-btn");
  const clearAllBtn = document.getElementById("clear-all-btn");
  const emptyStateEl = document.getElementById("empty-state");
  const tableWrapEl = document.getElementById("table-wrap");
  const tripTbody = document.getElementById("trip-tbody");

  // Modal elements
  const routeModalEl = document.getElementById("route-modal");
  const modalTitleEl = document.getElementById("modal-title");
  const modalSubtitleEl = document.getElementById("modal-subtitle");
  const modalPlacesListEl = document.getElementById("modal-places-list");
  const closeModalBtn = document.getElementById("close-modal-btn");

  let trips = loadTrips();
  let editingId = null;
  let attachedRoute = null;

  // Live tracker state
  let trackingState = null;
  let liveMap = null;
  let livePolyline = null;
  let liveStartMarker = null;
  let liveCurrentMarker = null;
  let historyMap = null;

  function loadTrips() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveTrips() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trips));
  }

  function loadLastPrice() {
    try {
      const saved = localStorage.getItem(LAST_PRICE_KEY);
      if (saved !== null && saved !== "" && Number(saved) >= 0) {
        priceInput.value = saved;
      }
    } catch {
      // Ignore storage read failures
    }
  }

  function formatDateInput(dateObj) {
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const day = String(dateObj.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function formatTimeInput(dateObj) {
    const hours = String(dateObj.getHours()).padStart(2, "0");
    const minutes = String(dateObj.getMinutes()).padStart(2, "0");
    return `${hours}:${minutes}`;
  }

  function setCurrentDateTime() {
    const now = new Date();
    dateInput.value = formatDateInput(now);
    timeInput.value = formatTimeInput(now);
  }

  function computeFuel(distanceKm, avgKml, fuelPrice) {
    if (!(distanceKm > 0) || !(avgKml > 0)) {
      return null;
    }
    const litersUsed = distanceKm / avgKml;
    const tankPercent = (litersUsed / RAIZE_TANK_LITERS) * 100;
    const cost = fuelPrice > 0 ? litersUsed * fuelPrice : null;
    return { litersUsed, tankPercent, cost };
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function showError(message) {
    formErrorEl.textContent = message;
    formErrorEl.hidden = false;
  }

  function clearError() {
    formErrorEl.textContent = "";
    formErrorEl.hidden = true;
  }

  function setTrackerNotice(message, isError = false) {
    if (!message) {
      trackerNoticeEl.hidden = true;
      trackerNoticeEl.textContent = "";
      trackerNoticeEl.classList.remove("error");
      return;
    }
    trackerNoticeEl.textContent = message;
    trackerNoticeEl.classList.toggle("error", isError);
    trackerNoticeEl.hidden = false;
  }

  function updateAttachedBanner() {
    if (!attachedRoute) {
      attachedBannerEl.hidden = true;
      attachedSummaryEl.textContent = "";
      return;
    }
    const placeCount = attachedRoute.places?.length || 0;
    const pointCount = attachedRoute.points?.length || 0;
    attachedSummaryEl.textContent = `${pointCount} GPS points, ${placeCount} places`;
    attachedBannerEl.hidden = false;
  }

  function updatePreview() {
    const avgKml = Number.parseFloat(avgKmlInput.value);
    const distanceKm = Number.parseFloat(distanceInput.value);
    const fuelPrice = Number.parseFloat(priceInput.value);

    const result = computeFuel(distanceKm, avgKml, Number.isFinite(fuelPrice) ? fuelPrice : 0);
    if (!result) {
      previewLitersEl.textContent = "-- L";
      previewTankEl.textContent = "-- %";
      previewCostEl.textContent = "--";
      return;
    }

    previewLitersEl.textContent = `${result.litersUsed.toFixed(2)} L`;
    previewTankEl.textContent = `${result.tankPercent.toFixed(1)} %`;
    previewCostEl.textContent = result.cost !== null ? formatNumber(result.cost, 2) : "--";
  }

  function formatNumber(value, decimals) {
    return value.toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }

  function formatDuration(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hrs > 0) {
      return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function formatDisplayDate(dateStr) {
    if (!dateStr) return "";
    const [y, m, d] = dateStr.split("-").map(Number);
    const dateObj = new Date(y, (m || 1) - 1, d || 1);
    return dateObj.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  function formatDisplayTime(timeStr) {
    if (!timeStr) return "";
    const [hStr, mStr] = timeStr.split(":");
    const h = Number(hStr);
    const m = Number(mStr);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return timeStr;
    const period = h >= 12 ? "PM" : "AM";
    const hour12 = h % 12 || 12;
    return `${hour12}:${String(m).padStart(2, "0")} ${period}`;
  }

  function sortTripsNewestFirst(list) {
    return [...list].sort((a, b) => {
      const keyA = `${a.date}T${a.time}`;
      const keyB = `${b.date}T${b.time}`;
      return keyB.localeCompare(keyA);
    });
  }

  function createLeafletMap(containerId) {
    if (typeof window.L === "undefined") {
      return null;
    }
    const map = window.L.map(containerId, {
      zoomControl: true,
      attributionControl: true,
    });
    const useOsm =
      window.location.protocol === "http:" || window.location.protocol === "https:";
    const tileUrl = useOsm
      ? "https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      : "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}";
    const tileAttr = useOsm
      ? "&copy; OpenStreetMap contributors"
      : "Tiles &copy; Esri";

    const tiles = window.L.tileLayer(tileUrl, {
      maxZoom: 19,
      attribution: tileAttr,
    });
    let tileWarned = false;
    tiles.on("tileerror", () => {
      if (tileWarned) return;
      tileWarned = true;
      const hint =
        window.location.protocol === "file:"
          ? "Map tiles were blocked on file://. Run a local server (e.g. npx http-server) and open http://localhost instead."
          : "Map tiles could not load right now (check your internet connection).";
      setTrackerNotice(hint, true);
    });
    tiles.addTo(map);
    return map;
  }

  function ensureLiveMap(lat, lng) {
    liveMapPlaceholder.hidden = true;
    if (typeof window.L === "undefined") {
      liveMapPlaceholder.textContent =
        "Map tiles unavailable offline, but GPS coordinates are still being recorded.";
      liveMapPlaceholder.hidden = false;
      return;
    }

    if (!liveMap) {
      liveMap = createLeafletMap("live-map");
      livePolyline = window.L.polyline([], {
        color: "#e11d48",
        weight: 4,
        opacity: 0.9,
      }).addTo(liveMap);
    }

    liveMap.setView([lat, lng], 16);
    setTimeout(() => liveMap && liveMap.invalidateSize(), 50);
  }

  function resetLiveMapVisuals() {
    if (!liveMap) {
      liveMapPlaceholder.textContent =
        "Click Start Tracking to draw your live driving path on the map.";
      liveMapPlaceholder.hidden = false;
      return;
    }
    if (livePolyline) livePolyline.setLatLngs([]);
    if (liveStartMarker) {
      liveStartMarker.remove();
      liveStartMarker = null;
    }
    if (liveCurrentMarker) {
      liveCurrentMarker.remove();
      liveCurrentMarker = null;
    }
  }

  function updateTrackerMetrics() {
    if (!trackingState) return;
    trackDistanceEl.textContent = `${trackingState.distanceKm.toFixed(2)} km`;
    trackDurationEl.textContent = formatDuration(Date.now() - trackingState.startedAt);
    trackPointsEl.textContent = `${trackingState.points.length} / ${trackingState.stops.length}`;
  }

  async function requestWakeLock() {
    if (!("wakeLock" in navigator)) return null;
    try {
      return await navigator.wakeLock.request("screen");
    } catch {
      return null;
    }
  }

  async function releaseWakeLock(sentinel) {
    if (!sentinel) return;
    try {
      await sentinel.release();
    } catch {
      // Ignore release errors
    }
  }

  function setTrackerStatus(mode) {
    trackerStatusPill.classList.remove("idle", "live", "resolving");
    trackerStatusPill.classList.add(mode);
    if (mode === "live") trackerStatusPill.textContent = "Live";
    else if (mode === "resolving") trackerStatusPill.textContent = "Saving";
    else trackerStatusPill.textContent = "Idle";
  }

  function startTracking() {
    if (!navigator.geolocation) {
      setTrackerNotice("Geolocation is not supported by this browser.", true);
      return;
    }

    setTrackerNotice("");
    resetLiveMapVisuals();

    const now = new Date();
    trackingState = {
      startedAt: now.getTime(),
      startDate: formatDateInput(now),
      startTime: formatTimeInput(now),
      distanceKm: 0,
      points: [],
      stops: [],
      dwellAnchor: null,
      watchId: null,
      timerId: null,
      wakeLock: null,
    };

    startTrackBtn.disabled = true;
    stopTrackBtn.disabled = false;
    setTrackerStatus("live");
    updateTrackerMetrics();

    trackingState.timerId = window.setInterval(updateTrackerMetrics, 1000);
    requestWakeLock().then((sentinel) => {
      if (trackingState) trackingState.wakeLock = sentinel;
    });

    trackingState.watchId = navigator.geolocation.watchPosition(
      handlePosition,
      handleGeoError,
      {
        enableHighAccuracy: true,
        maximumAge: 3000,
        timeout: 15000,
      }
    );
  }

  function handlePosition(position) {
    if (!trackingState) return;
    const { latitude: lat, longitude: lng, accuracy } = position.coords;
    const ts = position.timestamp || Date.now();

    if (trackingState.points.length > 0 && accuracy > MAX_ACCEPTABLE_ACCURACY_M) {
      return;
    }

    if (trackingState.points.length === 0) {
      trackingState.points.push({ lat, lng, ts });
      trackingState.dwellAnchor = { lat, lng, ts, recorded: false };
      ensureLiveMap(lat, lng);
      if (liveMap && window.L) {
        liveStartMarker = window.L.circleMarker([lat, lng], {
          radius: 7,
          color: "#22c55e",
          fillColor: "#22c55e",
          fillOpacity: 1,
        })
          .bindPopup("Start")
          .addTo(liveMap);
        livePolyline.addLatLng([lat, lng]);
        liveCurrentMarker = window.L.circleMarker([lat, lng], {
          radius: 7,
          color: "#ffffff",
          weight: 2,
          fillColor: "#38bdf8",
          fillOpacity: 1,
        }).addTo(liveMap);
      }
      updateTrackerMetrics();
      return;
    }

    const lastPt = trackingState.points[trackingState.points.length - 1];
    const stepKm = haversineKm(lastPt.lat, lastPt.lng, lat, lng);

    if (stepKm >= MIN_STEP_KM) {
      trackingState.distanceKm += stepKm;
      trackingState.points.push({ lat, lng, ts });

      if (liveMap && livePolyline) {
        livePolyline.addLatLng([lat, lng]);
        if (liveCurrentMarker) {
          liveCurrentMarker.setLatLng([lat, lng]);
        }
        liveMap.panTo([lat, lng], { animate: true });
      }
    }

    // Detect stationary stops along the drive
    const anchor = trackingState.dwellAnchor;
    if (anchor) {
      const distFromAnchor = haversineKm(anchor.lat, anchor.lng, lat, lng);
      if (distFromAnchor > STOP_RADIUS_KM) {
        trackingState.dwellAnchor = { lat, lng, ts, recorded: false };
      } else if (!anchor.recorded && ts - anchor.ts >= STOP_DWELL_MS) {
        anchor.recorded = true;
        trackingState.stops.push({
          lat: anchor.lat,
          lng: anchor.lng,
          ts: anchor.ts,
        });
      }
    }

    updateTrackerMetrics();
  }

  function handleGeoError(err) {
    if (err.code === 1) {
      setTrackerNotice(
        "Location permission was denied. Allow location access (and serve over HTTPS on mobile) to track your drive.",
        true
      );
    } else if (err.code === 2) {
      setTrackerNotice("GPS signal unavailable right now. Waiting for a location fix...", true);
    } else {
      setTrackerNotice("Location request timed out. Still listening for GPS...", true);
    }
  }

  function downsamplePoints(points) {
    if (points.length <= MAX_STORED_POINTS) return points;
    const step = Math.ceil(points.length / MAX_STORED_POINTS);
    const sampled = points.filter((_, idx) => idx % step === 0);
    const last = points[points.length - 1];
    if (sampled[sampled.length - 1] !== last) {
      sampled.push(last);
    }
    return sampled;
  }

  function formatCoordFallback(lat, lng) {
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }

  async function reverseGeocode(lat, lng) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4500);
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        lat
      )}&lon=${encodeURIComponent(lng)}&zoom=17&addressdetails=1`;
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      if (!res.ok) return formatCoordFallback(lat, lng);
      const data = await res.json();
      const addr = data.address || {};
      const primary =
        data.name ||
        addr.road ||
        addr.pedestrian ||
        addr.suburb ||
        addr.neighbourhood ||
        addr.village;
      const area = addr.city || addr.town || addr.municipality || addr.county || addr.state;
      if (primary && area && primary !== area) return `${primary}, ${area}`;
      return primary || area || data.display_name || formatCoordFallback(lat, lng);
    } catch {
      return formatCoordFallback(lat, lng);
    } finally {
      window.clearTimeout(timer);
    }
  }

  async function buildPlacesList(points, stops) {
    if (points.length === 0) return [];
    const candidates = [];
    const first = points[0];
    const last = points[points.length - 1];

    candidates.push({ type: "start", lat: first.lat, lng: first.lng, ts: first.ts });
    for (const stop of stops) {
      candidates.push({ type: "stop", lat: stop.lat, lng: stop.lng, ts: stop.ts });
    }
    if (points.length > 1) {
      candidates.push({ type: "end", lat: last.lat, lng: last.lng, ts: last.ts });
    }

    const places = [];
    for (let i = 0; i < candidates.length; i += 1) {
      const item = candidates[i];
      // Look up up to 6 key places to stay polite to free geocoding endpoints
      const name =
        i < 6
          ? await reverseGeocode(item.lat, item.lng)
          : formatCoordFallback(item.lat, item.lng);
      places.push({
        type: item.type,
        name,
        lat: item.lat,
        lng: item.lng,
        ts: item.ts,
      });
    }
    return places;
  }

  async function stopTracking() {
    if (!trackingState) return;
    const finished = trackingState;
    trackingState = null;

    if (finished.watchId !== null) {
      navigator.geolocation.clearWatch(finished.watchId);
    }
    if (finished.timerId !== null) {
      window.clearInterval(finished.timerId);
    }
    await releaseWakeLock(finished.wakeLock);

    stopTrackBtn.disabled = true;

    if (finished.points.length === 0) {
      startTrackBtn.disabled = false;
      setTrackerStatus("idle");
      setTrackerNotice("Stopped before a GPS position was captured.", true);
      return;
    }

    setTrackerStatus("resolving");
    setTrackerNotice("Resolving place names and saving route to Drive History...");

    const places = await buildPlacesList(finished.points, finished.stops);
    const storedPoints = downsamplePoints(finished.points).map((p) => [
      Number(p.lat.toFixed(6)),
      Number(p.lng.toFixed(6)),
    ]);

    const distanceKm = Math.max(finished.distanceKm, 0.01);
    const avgKmlVal = Number.parseFloat(avgKmlInput.value);
    const rawPrice = priceInput.value.trim();
    const fuelPrice = rawPrice === "" ? 0 : Number.parseFloat(rawPrice);
    const hasValidAvg = Number.isFinite(avgKmlVal) && avgKmlVal > 0;
    const fuelResult = hasValidAvg
      ? computeFuel(distanceKm, avgKmlVal, Number.isFinite(fuelPrice) && fuelPrice >= 0 ? fuelPrice : 0)
      : null;

    const tripRecord = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      date: finished.startDate,
      time: finished.startTime,
      avgKml: hasValidAvg ? avgKmlVal : null,
      distanceKm: Number(distanceKm.toFixed(2)),
      litersUsed: fuelResult ? fuelResult.litersUsed : null,
      fuelPrice: Number.isFinite(fuelPrice) && fuelPrice > 0 ? fuelPrice : 0,
      cost: fuelResult ? fuelResult.cost : null,
      note: noteInput.value.trim(),
      route: {
        points: storedPoints,
        places,
        durationMs: Date.now() - finished.startedAt,
      },
    };

    trips.push(tripRecord);
    saveTrips();
    renderAll();

    startTrackBtn.disabled = false;
    setTrackerStatus("idle");
    setTrackerNotice(
      hasValidAvg
        ? "GPS route and fuel calculation saved to Drive History!"
        : "GPS route saved to Drive History! Click 'Add km/L' on the trip whenever you want to compute fuel used."
    );
  }

  function renderStats() {
    const totals = trips.reduce(
      (acc, trip) => {
        acc.distance += trip.distanceKm;
        if (trip.litersUsed !== null && Number.isFinite(trip.litersUsed)) {
          acc.fuelDistance += trip.distanceKm;
          acc.liters += trip.litersUsed;
        }
        return acc;
      },
      { distance: 0, fuelDistance: 0, liters: 0 }
    );

    const overallAvg = totals.liters > 0 ? totals.fuelDistance / totals.liters : 0;

    statDistanceEl.textContent = `${formatNumber(totals.distance, 1)} km`;
    statLitersEl.textContent = `${formatNumber(totals.liters, 2)} L`;
    statAvgEl.textContent = `${formatNumber(overallAvg, 1)} km/L`;
    statCountEl.textContent = String(trips.length);
  }

  function formatPlacesSummary(places) {
    if (!Array.isArray(places) || places.length === 0) return "";
    if (places.length === 1) return places[0].name;
    const first = places[0].name;
    const last = places[places.length - 1].name;
    const stopCount = Math.max(0, places.length - 2);
    if (stopCount > 0) {
      return `${first} -> (${stopCount} stop${stopCount > 1 ? "s" : ""}) -> ${last}`;
    }
    return `${first} -> ${last}`;
  }

  function renderHistory() {
    const hasTrips = trips.length > 0;
    emptyStateEl.hidden = hasTrips;
    tableWrapEl.hidden = !hasTrips;
    exportCsvBtn.disabled = !hasTrips;
    clearAllBtn.disabled = !hasTrips;

    tripTbody.replaceChildren();
    if (!hasTrips) return;

    const sorted = sortTripsNewestFirst(trips);
    for (const trip of sorted) {
      const tr = document.createElement("tr");
      const hasRoute = Boolean(trip.route && Array.isArray(trip.route.points) && trip.route.points.length > 0);

      // Date, Time, Tags & Places
      const tdDate = document.createElement("td");
      const dateSpan = document.createElement("span");
      dateSpan.className = "date-main";
      dateSpan.textContent = formatDisplayDate(trip.date);

      const timeSpan = document.createElement("span");
      timeSpan.className = "time-sub";
      timeSpan.textContent = formatDisplayTime(trip.time);

      tdDate.append(dateSpan, timeSpan);

      if (hasRoute || trip.note) {
        const tagRow = document.createElement("div");
        tagRow.className = "tag-row";
        if (hasRoute) {
          const gpsBadge = document.createElement("span");
          gpsBadge.className = "gps-tag";
          gpsBadge.textContent = "GPS Route";
          tagRow.append(gpsBadge);
        }
        if (trip.note) {
          const noteBadge = document.createElement("span");
          noteBadge.className = "note-tag";
          noteBadge.textContent = trip.note;
          tagRow.append(noteBadge);
        }
        tdDate.append(tagRow);
      }

      if (hasRoute && trip.route.places?.length) {
        const placesSpan = document.createElement("span");
        placesSpan.className = "places-preview";
        placesSpan.textContent = formatPlacesSummary(trip.route.places);
        tdDate.append(placesSpan);
      }

      // Avg km/L
      const tdAvg = document.createElement("td");
      tdAvg.textContent =
        trip.avgKml !== null ? `${formatNumber(trip.avgKml, 1)} km/L` : "Pending";

      // Distance
      const tdDist = document.createElement("td");
      tdDist.textContent = `${formatNumber(trip.distanceKm, 2)} km`;

      // Fuel Used
      const tdFuel = document.createElement("td");
      tdFuel.textContent =
        trip.litersUsed !== null ? `${formatNumber(trip.litersUsed, 2)} L` : "—";

      // Cost
      const tdCost = document.createElement("td");
      tdCost.textContent = trip.cost !== null ? formatNumber(trip.cost, 2) : "—";

      // Actions
      const tdActions = document.createElement("td");
      const actionsWrap = document.createElement("div");
      actionsWrap.className = "row-actions";

      if (hasRoute) {
        const mapBtn = document.createElement("button");
        mapBtn.type = "button";
        mapBtn.className = "btn-icon map-btn";
        mapBtn.textContent = "View Map";
        mapBtn.addEventListener("click", () => openRouteModal(trip));
        actionsWrap.append(mapBtn);
      }

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn-icon";
      editBtn.textContent = trip.avgKml === null ? "Add km/L" : "Edit";
      editBtn.addEventListener("click", () => startEditTrip(trip.id));

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "btn-icon delete";
      deleteBtn.textContent = "Delete";
      deleteBtn.addEventListener("click", () => deleteTrip(trip.id));

      actionsWrap.append(editBtn, deleteBtn);
      tdActions.append(actionsWrap);

      tr.append(tdDate, tdAvg, tdDist, tdFuel, tdCost, tdActions);
      tripTbody.append(tr);
    }
  }

  function renderAll() {
    renderStats();
    renderHistory();
  }

  function openRouteModal(trip) {
    routeModalEl.hidden = false;
    modalTitleEl.textContent = `${formatDisplayDate(trip.date)} • ${formatDisplayTime(trip.time)}`;
    const avgText = trip.avgKml !== null ? `${formatNumber(trip.avgKml, 1)} km/L` : "km/L pending";
    const durText = trip.route?.durationMs ? ` • ${formatDuration(trip.route.durationMs)}` : "";
    modalSubtitleEl.textContent = `${formatNumber(trip.distanceKm, 2)} km • ${avgText}${durText}`;

    // Populate places list
    modalPlacesListEl.replaceChildren();
    const places = trip.route?.places || [];
    if (places.length === 0) {
      const li = document.createElement("li");
      li.textContent = "No place markers recorded for this route.";
      modalPlacesListEl.append(li);
    } else {
      for (const place of places) {
        const li = document.createElement("li");
        const left = document.createElement("div");

        const badge = document.createElement("span");
        badge.className = `place-badge ${place.type || "stop"}`;
        badge.textContent =
          place.type === "start" ? "Start" : place.type === "end" ? "End" : "Stop";

        const nameSpan = document.createElement("span");
        nameSpan.textContent = place.name;

        left.append(badge, nameSpan);

        const timeSpan = document.createElement("span");
        timeSpan.className = "place-time";
        timeSpan.textContent = place.ts
          ? new Date(place.ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
          : "";

        li.append(left, timeSpan);
        modalPlacesListEl.append(li);
      }
    }

    // Render Leaflet route map
    const mapContainer = document.getElementById("history-map");
    if (historyMap) {
      historyMap.remove();
      historyMap = null;
    }

    if (typeof window.L === "undefined") {
      mapContainer.textContent =
        "Map tiles could not load (check your internet connection). Recorded places are listed below.";
      mapContainer.style.display = "grid";
      mapContainer.style.placeItems = "center";
      mapContainer.style.padding = "16px";
      mapContainer.style.color = "#98a2b3";
      return;
    }

    mapContainer.textContent = "";
    mapContainer.style.display = "block";
    mapContainer.style.padding = "0";

    historyMap = createLeafletMap("history-map");
    const latLngs = trip.route.points.map(([lat, lng]) => [lat, lng]);
    const polyline = window.L.polyline(latLngs, {
      color: "#e11d48",
      weight: 5,
      opacity: 0.92,
    }).addTo(historyMap);

    for (const place of places) {
      const color =
        place.type === "start" ? "#22c55e" : place.type === "end" ? "#e11d48" : "#38bdf8";
      const label =
        place.type === "start" ? "Start" : place.type === "end" ? "End" : "Stop";
      window.L.circleMarker([place.lat, place.lng], {
        radius: 7,
        color: "#ffffff",
        weight: 2,
        fillColor: color,
        fillOpacity: 1,
      })
        .bindPopup(`<strong>${label}</strong><br>${escapeHtml(place.name)}`)
        .addTo(historyMap);
    }

    if (latLngs.length === 1) {
      historyMap.setView(latLngs[0], 16);
    } else {
      historyMap.fitBounds(polyline.getBounds(), { padding: [28, 28] });
    }

    setTimeout(() => historyMap && historyMap.invalidateSize(), 60);
  }

  function closeRouteModal() {
    routeModalEl.hidden = true;
    if (historyMap) {
      historyMap.remove();
      historyMap = null;
    }
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  function resetFormToNew({ keepPrice = true } = {}) {
    editingId = null;
    attachedRoute = null;
    updateAttachedBanner();
    submitBtn.textContent = "Save Trip";
    resetBtn.textContent = "Clear";
    clearError();
    setCurrentDateTime();
    avgKmlInput.value = "";
    distanceInput.value = "";
    noteInput.value = "";
    if (!keepPrice) {
      priceInput.value = "";
    }
    updatePreview();
  }

  function startEditTrip(id) {
    const trip = trips.find((item) => item.id === id);
    if (!trip) return;

    editingId = trip.id;
    attachedRoute = trip.route || null;
    updateAttachedBanner();

    dateInput.value = trip.date;
    timeInput.value = trip.time;
    avgKmlInput.value = trip.avgKml !== null ? String(trip.avgKml) : "";
    distanceInput.value = String(trip.distanceKm);
    priceInput.value = trip.fuelPrice > 0 ? String(trip.fuelPrice) : "";
    noteInput.value = trip.note || "";

    submitBtn.textContent = "Update Trip";
    resetBtn.textContent = "Cancel Edit";
    clearError();
    updatePreview();
    avgKmlInput.focus();
  }

  function deleteTrip(id) {
    trips = trips.filter((item) => item.id !== id);
    if (editingId === id) {
      resetFormToNew();
    }
    saveTrips();
    renderAll();
  }

  function escapeCsvCell(value) {
    const str = String(value ?? "");
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function exportToCsv() {
    if (trips.length === 0) return;

    const headers = [
      "Date",
      "Time",
      "Average (km/L)",
      "Distance (km)",
      "Fuel Used (L)",
      "Fuel Price / L",
      "Estimated Cost",
      "Places Visited",
      "Note",
    ];

    const rows = sortTripsNewestFirst(trips).map((t) => [
      t.date,
      t.time,
      t.avgKml !== null ? t.avgKml.toFixed(2) : "",
      t.distanceKm.toFixed(2),
      t.litersUsed !== null ? t.litersUsed.toFixed(3) : "",
      t.fuelPrice > 0 ? t.fuelPrice.toFixed(2) : "",
      t.cost !== null ? t.cost.toFixed(2) : "",
      t.route?.places?.length ? t.route.places.map((p) => p.name).join(" -> ") : "",
      t.note || "",
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.map(escapeCsvCell).join(","))
      .join("\r\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `toyota-raize-trips-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    clearError();

    const date = dateInput.value.trim();
    const time = timeInput.value.trim();
    const avgKml = Number.parseFloat(avgKmlInput.value);
    const distanceKm = Number.parseFloat(distanceInput.value);
    const rawPrice = priceInput.value.trim();
    const fuelPrice = rawPrice === "" ? 0 : Number.parseFloat(rawPrice);
    const note = noteInput.value.trim();

    if (!date || !time) {
      showError("Please enter both the date and time of your drive.");
      return;
    }

    if (!Number.isFinite(avgKml) || avgKml <= 0) {
      showError("Please enter a valid average km / liter greater than 0.");
      avgKmlInput.focus();
      return;
    }

    if (!Number.isFinite(distanceKm) || distanceKm <= 0) {
      showError("Please enter a valid distance driven greater than 0.");
      distanceInput.focus();
      return;
    }

    if (!Number.isFinite(fuelPrice) || fuelPrice < 0) {
      showError("Fuel price must be 0 or greater.");
      priceInput.focus();
      return;
    }

    const result = computeFuel(distanceKm, avgKml, fuelPrice);
    const tripRecord = {
      id: editingId || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
      date,
      time,
      avgKml,
      distanceKm,
      litersUsed: result.litersUsed,
      fuelPrice,
      cost: result.cost,
      note,
      route: attachedRoute || undefined,
    };

    if (editingId) {
      trips = trips.map((item) => (item.id === editingId ? tripRecord : item));
    } else {
      trips.push(tripRecord);
    }

    try {
      if (rawPrice !== "") {
        localStorage.setItem(LAST_PRICE_KEY, rawPrice);
      }
    } catch {
      // Ignore storage write failures
    }

    saveTrips();
    renderAll();
    resetFormToNew({ keepPrice: true });
  });

  [avgKmlInput, distanceInput, priceInput].forEach((inputEl) => {
    inputEl.addEventListener("input", () => {
      clearError();
      updatePreview();
    });
  });

  startTrackBtn.addEventListener("click", startTracking);
  stopTrackBtn.addEventListener("click", stopTracking);
  clearAttachedBtn.addEventListener("click", () => {
    attachedRoute = null;
    updateAttachedBanner();
  });

  setNowBtn.addEventListener("click", setCurrentDateTime);
  resetBtn.addEventListener("click", () => resetFormToNew({ keepPrice: true }));
  exportCsvBtn.addEventListener("click", exportToCsv);

  clearAllBtn.addEventListener("click", () => {
    if (trips.length === 0) return;
    if (window.confirm("Clear all saved Toyota Raize trips?")) {
      trips = [];
      saveTrips();
      resetFormToNew({ keepPrice: true });
      renderAll();
    }
  });

  closeModalBtn.addEventListener("click", closeRouteModal);
  routeModalEl.addEventListener("click", (event) => {
    if (event.target === routeModalEl) closeRouteModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !routeModalEl.hidden) {
      closeRouteModal();
    }
  });

  // Initialize
  setCurrentDateTime();
  loadLastPrice();
  updatePreview();
  renderAll();
})();
