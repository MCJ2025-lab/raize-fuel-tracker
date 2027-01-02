(() => {
  const STORAGE_KEY = "raize_fuel_trips_v1";
  const LAST_PRICE_KEY = "raize_last_fuel_price_v1";
  const LAST_MAINT_RATE_KEY = "raize_last_maint_rate_v1";
  const MAINT_ITEMS_KEY = "raize_maint_items_v1";
  const VELOZ_MAINT_ITEMS_KEY = "veloz_maint_items_v1";
  const ACTIVE_MAINT_VEHICLE_KEY = "raize_active_maint_vehicle_v1";
  const ACTIVE_TRACK_KEY = "raize_active_track_v1";
  const MAP_THEME_KEY = "raize_map_theme_v1";
  const TOMTOM_KEY_STORAGE = "raize_tomtom_key_v1";
  const TRAFFIC_ENABLED_STORAGE = "raize_traffic_enabled_v1";
  const SCOOTER_KWH_KEY = "prismz1_kwh_rate_v1";
  const SCOOTER_MODE_KEY = "prismz1_speed_mode_v1";
  const SCOOTER_HISTORY_KEY = "prismz1-history";
  const SCOOTER_RIDES_KEY = "prismz1_rides_v1";
  const SUPABASE_URL = "https://gnnrniugwtlubqisfnhv.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_FTIZEXxkAW586GlazEVb3Q_21U0txm7";
  const RAIZE_TANK_LITERS = 36;

  // PrismZ1 Electric Scooter calibration & constants (from prismz1-app)
  const SCOOTER_CALIBRATION = [
    [0, 228],
    [43, 130],
    [73, 62],
    [100, 0],
  ];
  const SCOOTER_BUFFER_MINUTES = 30;
  const SCOOTER_DEFAULT_KWH_RATE = 14.98;
  const SCOOTER_DEFAULT_FULL_COST = 23.63;
  const SCOOTER_MODES = {
    1: { label: "Speed 1", kmPerPct: 0.271 },
    2: { label: "Speed 2", kmPerPct: 0.258 },
    3: { label: "Speed 3", kmPerPct: 0.278 },
    40: { label: "40 Odo", kmPerPct: 0.875 },
  };
  const SCOOTER_MODE_ORDER = ["1", "2", "3", "40"];
  const MAX_ACCEPTABLE_ACCURACY_M = 25;
  const MAX_INITIAL_ACCURACY_M = 30;
  const MAX_RELAXED_ACCURACY_M = 35;
  const MIN_STEP_KM = 0.006;
  const SPEED_DEADBAND_KMH = 2.0;
  const SPEED_EMA_ALPHA = 0.45;
  const MAX_PLAUSIBLE_ACCEL_MPS2 = 8.5;
  const GAP_SNAP_MIN_KM = 0.2;
  const GAP_SNAP_MIN_MS = 12000;
  const STOP_RADIUS_KM = 0.035;
  const STOP_DWELL_MS = 10 * 60 * 1000; // Only record stops > 10 minutes
  const MAX_STORED_POINTS = 1500;

  const DEFAULT_MAINT_ITEMS = [
    {
      id: "oil-pms",
      name: "Oil Change & Filters (PMS)",
      note: "Full synthetic + filter + labor",
      intervalKm: 10000,
      cost: 4500,
    },
    {
      id: "tires",
      name: "Tires (Set of 4)",
      note: "Yokohama / Dunlop / Bridgestone",
      intervalKm: 45000,
      cost: 20000,
    },
    {
      id: "brakes",
      name: "Brake Pads & Cleaning",
      note: "Front pads + labor + rotor check",
      intervalKm: 35000,
      cost: 4000,
    },
    {
      id: "battery-plugs",
      name: "Battery & Spark Plugs",
      note: "Battery (~2.5 yrs) + Iridium plugs",
      intervalKm: 30000,
      cost: 6000,
    },
    {
      id: "fluids",
      name: "Major Fluids (CVT, Coolant)",
      note: "Replaced at 40,000 km & 80,000 km",
      intervalKm: 40000,
      cost: 6000,
    },
    {
      id: "suspension",
      name: "Suspension & Alignment",
      note: "Alignment every 10k km + bushings/shocks",
      intervalKm: 25000,
      cost: 6000,
    },
  ];

  const DEFAULT_VELOZ_MAINT_ITEMS = [
    {
      id: "oil-pms",
      name: "Oil Change & Filters (PMS)",
      note: "1.5L 4-cyl full synthetic (4L) + filters + labor",
      intervalKm: 10000,
      cost: 5500,
    },
    {
      id: "tires",
      name: "Tires (Set of 4 — 17\")",
      note: "205/50 R17 Bridgestone / Yokohama / Dunlop",
      intervalKm: 45000,
      cost: 26000,
    },
    {
      id: "brakes",
      name: "Brake Pads & Cleaning (F+R Discs)",
      note: "Front & rear disc pads (EPB) + rotor check",
      intervalKm: 35000,
      cost: 6500,
    },
    {
      id: "battery-plugs",
      name: "Battery & Spark Plugs (4x)",
      note: "Maintenance-free battery + 4 iridium plugs",
      intervalKm: 30000,
      cost: 7500,
    },
    {
      id: "fluids",
      name: "Major Fluids (CVT, Coolant, Brake)",
      note: "CVT fluid + SLLC coolant + brake fluid",
      intervalKm: 40000,
      cost: 7000,
    },
    {
      id: "suspension",
      name: "Suspension & Alignment",
      note: "7-seater alignment + bushings/shocks",
      intervalKm: 25000,
      cost: 7000,
    },
  ];

  // Layout & navigation elements
  const gridLayout = document.querySelector(".grid-layout");
  const tabButtons = document.querySelectorAll(".tab-btn");
  const tabHistoryCountEl = document.getElementById("tab-history-count");
  const headerWearBtn = document.getElementById("header-wear-btn");
  const headerWearRateEl = document.getElementById("header-wear-rate");
  const headerSyncBtn = document.getElementById("header-sync-btn");
  const headerSyncDotEl = document.getElementById("header-sync-dot");
  const headerSyncLabelEl = document.getElementById("header-sync-label");
  const toastEl = document.getElementById("toast");

  // Sync modal elements
  const syncModalEl = document.getElementById("sync-modal");
  const closeSyncModalBtn = document.getElementById("close-sync-modal-btn");
  const authForm = document.getElementById("auth-form");
  const authEmailInput = document.getElementById("auth-email");
  const authPasswordInput = document.getElementById("auth-password");
  const togglePasswordBtn = document.getElementById("toggle-password-btn");
  const eyeOpenIcon = document.getElementById("eye-open-icon");
  const eyeClosedIcon = document.getElementById("eye-closed-icon");
  const authSigninBtn = document.getElementById("auth-signin-btn");
  const authSignupBtn = document.getElementById("auth-signup-btn");
  const authMessageEl = document.getElementById("auth-message");
  const syncAccountPanel = document.getElementById("sync-account-panel");
  const syncUserEmailEl = document.getElementById("sync-user-email");
  const syncLastUpdatedEl = document.getElementById("sync-last-updated");
  const syncNowBtn = document.getElementById("sync-now-btn");
  const authSignoutBtn = document.getElementById("auth-signout-btn");

  // Form elements
  const liveTripTitleInput = document.getElementById("live-trip-title");
  const liveAvgKmlInput = document.getElementById("live-avg-kml");
  const liveDistanceKmInput = document.getElementById("live-distance-km");
  const manualDriveCard = document.getElementById("manual-drive-card");
  const manualDriveToggleBtn = document.getElementById("manual-drive-toggle-btn");
  const manualDriveTogglePill = document.getElementById("manual-drive-toggle-pill");
  const manualDriveBody = document.getElementById("manual-drive-body");

  const form = document.getElementById("trip-form");
  const dateInput = document.getElementById("trip-date");
  const timeInput = document.getElementById("trip-time");
  const avgKmlInput = document.getElementById("avg-kml");
  const distanceInput = document.getElementById("distance-km");
  const priceInput = document.getElementById("fuel-price");
  const maintRateInput = document.getElementById("maint-rate");
  const noteInput = document.getElementById("trip-note");

  const previewLitersEl = document.getElementById("preview-liters");
  const previewTankEl = document.getElementById("preview-tank");
  const previewGasCostEl = document.getElementById("preview-gas-cost");
  const previewGasKmEl = document.getElementById("preview-gas-km");
  const previewMaintCostEl = document.getElementById("preview-maint-cost");
  const previewMaintRateEl = document.getElementById("preview-maint-rate");
  const previewTotalCostEl = document.getElementById("preview-total-cost");
  const previewAllInKmEl = document.getElementById("preview-allin-km");
  const previewScooterCompareEl = document.getElementById("preview-scooter-compare");
  const previewSplitWrap = document.getElementById("preview-split-wrap");
  const previewGasBar = document.getElementById("preview-gas-bar");
  const previewMaintBar = document.getElementById("preview-maint-bar");
  const previewGasPct = document.getElementById("preview-gas-pct");
  const previewMaintPct = document.getElementById("preview-maint-pct");

  const formErrorEl = document.getElementById("form-error");
  const submitBtn = document.getElementById("submit-btn");
  const setNowBtn = document.getElementById("set-now-btn");
  const resetBtn = document.getElementById("reset-btn");
  const attachedBannerEl = document.getElementById("attached-route-banner");
  const attachedSummaryEl = document.getElementById("attached-route-summary");
  const clearAttachedBtn = document.getElementById("clear-attached-btn");

  // Maintenance table elements
  const maintSectionEl = document.getElementById("maint-section");
  const maintBodyEl = document.getElementById("maint-body");
  const maintToggleBtn = document.getElementById("maint-toggle-btn");
  const maintHeaderSummaryEl = document.getElementById("maint-header-summary");
  const maintVehicleLabelEl = document.getElementById("maint-vehicle-label");
  const maintVehicleButtons = document.querySelectorAll(".maint-vehicle-btn");
  const maintRaizeChipRateEl = document.getElementById("maint-raize-chip-rate");
  const maintVelozChipRateEl = document.getElementById("maint-veloz-chip-rate");
  const maintTotalLabelEl = document.getElementById("maint-total-label");
  const applyMaintRateBtn = document.getElementById("apply-maint-rate-btn");
  const maintTbody = document.getElementById("maint-tbody");
  const maintTotalRateEl = document.getElementById("maint-total-rate");
  const resetMaintBtn = document.getElementById("reset-maint-btn");

  // Tracker elements
  const startTrackBtn = document.getElementById("start-track-btn");
  const stopTrackBtn = document.getElementById("stop-track-btn");
  const fsStartBtn = document.getElementById("fs-start-btn");
  const fsStopBtn = document.getElementById("fs-stop-btn");
  const fsMinimizeBtn = document.getElementById("fs-minimize-btn");
  const trackerStatusPill = document.getElementById("tracker-status-pill");
  const trackCurrentSpeedEl = document.getElementById("track-current-speed");
  const trackAvgSpeedEl = document.getElementById("track-avg-speed");
  const trackDistanceEl = document.getElementById("track-distance");
  const trackDurationEl = document.getElementById("track-duration");
  const trackPointsEl = document.getElementById("track-points");
  const trackerNoticeEl = document.getElementById("tracker-notice");
  const liveMapShell = document.getElementById("live-map-shell");
  const liveMapPlaceholder = document.getElementById("live-map-placeholder");
  const gmapLiveDotEl = document.getElementById("gmap-live-dot");
  const gmapStatusTextEl = document.getElementById("gmap-status-text");
  const gmapPillDistEl = document.getElementById("gmap-pill-dist");
  const gmapPillTimeEl = document.getElementById("gmap-pill-time");
  const mapExpandBtn = document.getElementById("map-expand-btn");
  const mapDirectionsBtn = document.getElementById("map-directions-btn");
  const mapDirectionsFab = document.getElementById("map-directions-fab");
  const mapTrafficSetupBtn = document.getElementById("map-traffic-setup-btn");
  const mapTrafficFab = document.getElementById("map-traffic-fab");
  const raizeTrafficLegendEl = document.getElementById("raize-traffic-legend");
  const raizePickBannerEl = document.getElementById("raize-pick-banner");
  const mapThemeBtn = document.getElementById("map-theme-btn");
  const mapRecenterBtn = document.getElementById("map-recenter-btn");
  const hudCurrentSpeedEl = document.getElementById("hud-current-speed");
  const hudAvgSpeedEl = document.getElementById("hud-avg-speed");
  const sheetCurrentSpeedEl = document.getElementById("sheet-current-speed");
  const sheetAvgSpeedEl = document.getElementById("sheet-avg-speed");
  const sheetDistanceEl = document.getElementById("sheet-distance");
  const sheetDurationEl = document.getElementById("sheet-duration");

  // History & stats elements
  const statDistanceEl = document.getElementById("stat-distance");
  const statCountEl = document.getElementById("stat-count");
  const statLitersEl = document.getElementById("stat-liters");
  const statAvgEl = document.getElementById("stat-avg");
  const statGasCostEl = document.getElementById("stat-gas-cost");
  const statGasKmEl = document.getElementById("stat-gas-km");
  const statMaintCostEl = document.getElementById("stat-maint-cost");
  const statTotalCostEl = document.getElementById("stat-total-cost");
  const statAllInKmEl = document.getElementById("stat-allin-km");
  const statScooterCompareEl = document.getElementById("stat-scooter-compare");
  const statGasBarEl = document.getElementById("stat-gas-bar");
  const statMaintBarEl = document.getElementById("stat-maint-bar");

  const filterButtons = document.querySelectorAll(".filter-chip");
  const exportCsvBtn = document.getElementById("export-csv-btn");
  const clearAllBtn = document.getElementById("clear-all-btn");
  const emptyStateEl = document.getElementById("empty-state");
  const tableWrapEl = document.getElementById("table-wrap");
  const tripTbody = document.getElementById("trip-tbody");

  // Scooter tab elements
  const scooterBatteryInput = document.getElementById("scooter-battery-pct");
  const scooterKwhRateInput = document.getElementById("scooter-kwh-rate");
  const scooterModeButtons = document.querySelectorAll("#scooter-mode-buttons .mode-btn");
  const scooterActiveModePill = document.getElementById("scooter-active-mode-pill");
  const scooterCalcBtn = document.getElementById("scooter-calc-btn");
  const scooterClearBtn = document.getElementById("scooter-clear-btn");
  const scooterChargeTimeEl = document.getElementById("scooter-charge-time");
  const scooterFinishAtEl = document.getElementById("scooter-finish-at");
  const scooterChargeCostEl = document.getElementById("scooter-charge-cost");
  const scooterChargeRateLabelEl = document.getElementById("scooter-charge-rate-label");
  const scooterRangeLabelEl = document.getElementById("scooter-range-label");
  const scooterRemainingRangeEl = document.getElementById("scooter-remaining-range");
  const scooterCheckHistoryEl = document.getElementById("scooter-check-history");
  const scooterFullChargeCostEl = document.getElementById("scooter-full-charge-cost");
  const scooterRateTbody = document.getElementById("scooter-rate-tbody");
  const compareDistanceInput = document.getElementById("compare-distance-km");
  const compareRaizeKmlInput = document.getElementById("compare-raize-kml");
  const useLatestRaizeBtn = document.getElementById("use-latest-raize-btn");
  const compareModeNameEl = document.getElementById("compare-mode-name");
  const compareScooterCostEl = document.getElementById("compare-scooter-cost");
  const compareScooterBattEl = document.getElementById("compare-scooter-batt");
  const compareRaizeCostEl = document.getElementById("compare-raize-cost");
  const compareRaizeSavingsEl = document.getElementById("compare-raize-savings");

  // Scooter Live Tracker elements
  const scooterStartTrackBtn = document.getElementById("scooter-start-track-btn");
  const scooterStopTrackBtn = document.getElementById("scooter-stop-track-btn");
  const scooterFsStartBtn = document.getElementById("scooter-fs-start-btn");
  const scooterFsStopBtn = document.getElementById("scooter-fs-stop-btn");
  const scooterFsMinimizeBtn = document.getElementById("scooter-fs-minimize-btn");
  const scooterTrackerStatusPill = document.getElementById("scooter-tracker-status-pill");
  const scooterTrackCurrentSpeedEl = document.getElementById("scooter-track-current-speed");
  const scooterTrackAvgSpeedEl = document.getElementById("scooter-track-avg-speed");
  const scooterTrackDistanceEl = document.getElementById("scooter-track-distance");
  const scooterTrackDurationEl = document.getElementById("scooter-track-duration");
  const scooterTrackPointsEl = document.getElementById("scooter-track-points");
  const scooterTrackerNoticeEl = document.getElementById("scooter-tracker-notice");
  const scooterLiveMapShell = document.getElementById("scooter-live-map-shell");
  const scooterLiveMapPlaceholder = document.getElementById("scooter-live-map-placeholder");
  const scooterGmapLiveDotEl = document.getElementById("scooter-gmap-live-dot");
  const scooterGmapStatusTextEl = document.getElementById("scooter-gmap-status-text");
  const scooterGmapPillDistEl = document.getElementById("scooter-gmap-pill-dist");
  const scooterGmapPillTimeEl = document.getElementById("scooter-gmap-pill-time");
  const scooterMapExpandBtn = document.getElementById("scooter-map-expand-btn");
  const scooterMapDirectionsBtn = document.getElementById("scooter-map-directions-btn");
  const scooterMapDirectionsFab = document.getElementById("scooter-map-directions-fab");
  const scooterMapTrafficSetupBtn = document.getElementById("scooter-map-traffic-setup-btn");
  const scooterMapTrafficFab = document.getElementById("scooter-map-traffic-fab");
  const scooterTrafficLegendEl = document.getElementById("scooter-traffic-legend");
  const scooterPickBannerEl = document.getElementById("scooter-pick-banner");
  const scooterMapThemeBtn = document.getElementById("scooter-map-theme-btn");
  const scooterMapRecenterBtn = document.getElementById("scooter-map-recenter-btn");
  const scooterHudCurrentSpeedEl = document.getElementById("scooter-hud-current-speed");
  const scooterHudAvgSpeedEl = document.getElementById("scooter-hud-avg-speed");
  const scooterSheetCurrentSpeedEl = document.getElementById("scooter-sheet-current-speed");
  const scooterSheetAvgSpeedEl = document.getElementById("scooter-sheet-avg-speed");
  const scooterSheetDistanceEl = document.getElementById("scooter-sheet-distance");
  const scooterSheetDurationEl = document.getElementById("scooter-sheet-duration");

  // Scooter Ride Form elements
  const scooterRideForm = document.getElementById("scooter-ride-form");
  const scooterRideDateInput = document.getElementById("scooter-ride-date");
  const scooterRideTimeInput = document.getElementById("scooter-ride-time");
  const scooterRideDistanceInput = document.getElementById("scooter-ride-distance");
  const scooterDistSourceBadgeEl = document.getElementById("scooter-dist-source-badge");
  const scooterDistLockHintEl = document.getElementById("scooter-dist-lock-hint");
  const scooterDistUnlockBtn = document.getElementById("scooter-dist-unlock-btn");
  const scooterRideModeSelect = document.getElementById("scooter-ride-mode");
  const scooterRideBattUsedInput = document.getElementById("scooter-ride-batt-used");
  const scooterRideKwhRateInput = document.getElementById("scooter-ride-kwh-rate");
  const scooterRideNoteInput = document.getElementById("scooter-ride-note");
  const scooterPreviewBattEl = document.getElementById("scooter-preview-batt");
  const scooterPreviewBattSubEl = document.getElementById("scooter-preview-batt-sub");
  const scooterPreviewCostEl = document.getElementById("scooter-preview-cost");
  const scooterPreviewCostKmEl = document.getElementById("scooter-preview-cost-km");
  const scooterPreviewRaizeEl = document.getElementById("scooter-preview-raize");
  const scooterPreviewSavedEl = document.getElementById("scooter-preview-saved");
  const scooterPreviewChargeTimeEl = document.getElementById("scooter-preview-charge-time");
  const scooterPreviewModeSubEl = document.getElementById("scooter-preview-mode-sub");
  const scooterFormErrorEl = document.getElementById("scooter-form-error");
  const scooterSubmitBtn = document.getElementById("scooter-submit-btn");
  const scooterSetNowBtn = document.getElementById("scooter-set-now-btn");
  const scooterResetBtn = document.getElementById("scooter-reset-btn");
  const scooterAttachedBannerEl = document.getElementById("scooter-attached-route-banner");
  const scooterAttachedSummaryEl = document.getElementById("scooter-attached-route-summary");
  const scooterClearAttachedBtn = document.getElementById("scooter-clear-attached-btn");

  // Scooter Stats & Ride History elements
  const scooterStatDistanceEl = document.getElementById("scooter-stat-distance");
  const scooterStatCountEl = document.getElementById("scooter-stat-count");
  const scooterStatCostEl = document.getElementById("scooter-stat-cost");
  const scooterStatCostKmEl = document.getElementById("scooter-stat-cost-km");
  const scooterStatBattEl = document.getElementById("scooter-stat-batt");
  const scooterStatChargesEl = document.getElementById("scooter-stat-charges");
  const scooterStatSavedEl = document.getElementById("scooter-stat-saved");
  const scooterStatRaizeRefEl = document.getElementById("scooter-stat-raize-ref");
  const scooterFilterButtons = document.querySelectorAll("[data-scooter-filter]");
  const scooterExportCsvBtn = document.getElementById("scooter-export-csv-btn");
  const scooterClearAllBtn = document.getElementById("scooter-clear-all-btn");
  const scooterEmptyStateEl = document.getElementById("scooter-empty-state");
  const scooterTableWrapEl = document.getElementById("scooter-table-wrap");
  const scooterRideTbody = document.getElementById("scooter-ride-tbody");

  // Live Traffic modal elements
  const trafficModalEl = document.getElementById("traffic-modal");
  const closeTrafficModalBtn = document.getElementById("close-traffic-modal-btn");
  const trafficKeyForm = document.getElementById("traffic-key-form");
  const tomtomKeyInput = document.getElementById("tomtom-key-input");
  const trafficDisableBtn = document.getElementById("traffic-disable-btn");
  const trafficClearKeyBtn = document.getElementById("traffic-clear-key-btn");

  // Modal elements
  const routeModalEl = document.getElementById("route-modal");
  const routeModalCard = document.getElementById("route-modal-card");
  const historyMapEl = document.getElementById("history-map");
  const modalExpandBtn = document.getElementById("modal-expand-btn");
  const modalThemeBtn = document.getElementById("modal-theme-btn");
  const modalTitleEl = document.getElementById("modal-title");
  const modalSubtitleEl = document.getElementById("modal-subtitle");
  const modalPlacesListEl = document.getElementById("modal-places-list");
  const closeModalBtn = document.getElementById("close-modal-btn");

  let trips = loadJsonArray(STORAGE_KEY, []);
  let maintItems = loadMaintItems();
  let velozMaintItems = loadVelozMaintItems();
  let activeMaintVehicle = loadActiveMaintVehicle();
  let scooterHistory = loadJsonArray(SCOOTER_HISTORY_KEY, []);
  let scooterRides = loadJsonArray(SCOOTER_RIDES_KEY, []);
  let scooterKwhRate = loadScooterKwhRate();
  let scooterMode = loadScooterMode();
  let editingId = null;
  let attachedRoute = null;
  let activeFilter = "all";
  let scooterEditingId = null;
  let scooterAttachedRoute = null;
  let scooterActiveFilter = "all";
  let toastTimer = null;

  // Cloud sync state
  const supabaseClient =
    window.supabase && typeof window.supabase.createClient === "function"
      ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
      : null;
  let currentUser = null;
  let isSyncing = false;
  let lastSyncAt = 0;
  let settingsSyncTimer = null;

  // Live tracker state (shared GPS engine for Toyota Raize & PrismZ1 Scooter)
  let trackingState = null;
  let lastKnownLocation = null; // { lat, lng, accuracy, ts }
  let idleWatchId = null;
  const trackerMaps = {
    raize: {
      map: null,
      polylineCasing: null,
      polyline: null,
      startMarker: null,
      accuracyCircle: null,
      haloMarker: null,
      currentMarker: null,
      autoFollow: true,
      hasCenteredOnGps: false,
    },
    scooter: {
      map: null,
      polylineCasing: null,
      polyline: null,
      startMarker: null,
      accuracyCircle: null,
      haloMarker: null,
      currentMarker: null,
      autoFollow: true,
      hasCenteredOnGps: false,
    },
  };
  let historyMap = null;
  let mapTheme = loadMapTheme();
  let tomtomApiKey = loadTomTomKey();
  let trafficEnabled = loadTrafficEnabled();

  function getTrackerUi(vehicle = "raize") {
    if (vehicle === "scooter") {
      return {
        vehicle: "scooter",
        label: "PrismZ1 Scooter",
        mapContainerId: "scooter-live-map",
        shell: scooterLiveMapShell,
        placeholder: scooterLiveMapPlaceholder,
        placeholderText: "Tap Start Tracking to follow your PrismZ1 ride on the map.",
        startBtn: scooterStartTrackBtn,
        stopBtn: scooterStopTrackBtn,
        fsStartBtn: scooterFsStartBtn,
        fsStopBtn: scooterFsStopBtn,
        statusPill: scooterTrackerStatusPill,
        liveDot: scooterGmapLiveDotEl,
        statusText: scooterGmapStatusTextEl,
        pillDist: scooterGmapPillDistEl,
        pillTime: scooterGmapPillTimeEl,
        currentSpeed: scooterTrackCurrentSpeedEl,
        avgSpeed: scooterTrackAvgSpeedEl,
        distance: scooterTrackDistanceEl,
        duration: scooterTrackDurationEl,
        points: scooterTrackPointsEl,
        hudCurrentSpeed: scooterHudCurrentSpeedEl,
        hudAvgSpeed: scooterHudAvgSpeedEl,
        sheetCurrentSpeed: scooterSheetCurrentSpeedEl,
        sheetAvgSpeed: scooterSheetAvgSpeedEl,
        sheetDistance: scooterSheetDistanceEl,
        sheetDuration: scooterSheetDurationEl,
        expandBtn: scooterMapExpandBtn,
        recenterBtn: scooterMapRecenterBtn,
        noticeEl: scooterTrackerNoticeEl,
        casingColor: "#14532d",
        routeColor: "#16a34a",
        haloFill: "#22c55e",
      };
    }
    return {
      vehicle: "raize",
      label: "Toyota Raize",
      mapContainerId: "live-map",
      shell: liveMapShell,
      placeholder: liveMapPlaceholder,
      placeholderText: "Tap Start Tracking to follow your drive on the map.",
      startBtn: startTrackBtn,
      stopBtn: stopTrackBtn,
      fsStartBtn,
      fsStopBtn,
      statusPill: trackerStatusPill,
      liveDot: gmapLiveDotEl,
      statusText: gmapStatusTextEl,
      pillDist: gmapPillDistEl,
      pillTime: gmapPillTimeEl,
      currentSpeed: trackCurrentSpeedEl,
      avgSpeed: trackAvgSpeedEl,
      distance: trackDistanceEl,
      duration: trackDurationEl,
      points: trackPointsEl,
      hudCurrentSpeed: hudCurrentSpeedEl,
      hudAvgSpeed: hudAvgSpeedEl,
      sheetCurrentSpeed: sheetCurrentSpeedEl,
      sheetAvgSpeed: sheetAvgSpeedEl,
      sheetDistance: sheetDistanceEl,
      sheetDuration: sheetDurationEl,
      expandBtn: mapExpandBtn,
      recenterBtn: mapRecenterBtn,
      noticeEl: trackerNoticeEl,
      casingColor: "#0f4c81",
      routeColor: "#1a73e8",
      haloFill: "#4285f4",
    };
  }

  function loadJsonArray(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function loadMaintItems() {
    const saved = loadJsonArray(MAINT_ITEMS_KEY, null);
    if (!saved || saved.length !== DEFAULT_MAINT_ITEMS.length) {
      return DEFAULT_MAINT_ITEMS.map((item) => ({ ...item }));
    }
    return saved.map((item, idx) => ({
      ...DEFAULT_MAINT_ITEMS[idx],
      intervalKm:
        Number(item.intervalKm) > 0
          ? Number(item.intervalKm)
          : DEFAULT_MAINT_ITEMS[idx].intervalKm,
      cost: Number(item.cost) >= 0 ? Number(item.cost) : DEFAULT_MAINT_ITEMS[idx].cost,
    }));
  }

  function loadVelozMaintItems() {
    const saved = loadJsonArray(VELOZ_MAINT_ITEMS_KEY, null);
    if (!saved || saved.length !== DEFAULT_VELOZ_MAINT_ITEMS.length) {
      return DEFAULT_VELOZ_MAINT_ITEMS.map((item) => ({ ...item }));
    }
    return saved.map((item, idx) => ({
      ...DEFAULT_VELOZ_MAINT_ITEMS[idx],
      intervalKm:
        Number(item.intervalKm) > 0
          ? Number(item.intervalKm)
          : DEFAULT_VELOZ_MAINT_ITEMS[idx].intervalKm,
      cost: Number(item.cost) >= 0 ? Number(item.cost) : DEFAULT_VELOZ_MAINT_ITEMS[idx].cost,
    }));
  }

  function loadActiveMaintVehicle() {
    try {
      const saved = localStorage.getItem(ACTIVE_MAINT_VEHICLE_KEY);
      return saved === "veloz" ? "veloz" : "raize";
    } catch {
      return "raize";
    }
  }

  function getActiveMaintItems() {
    return activeMaintVehicle === "veloz" ? velozMaintItems : maintItems;
  }

  function getMaintVehicleName(vehicle = activeMaintVehicle) {
    return vehicle === "veloz" ? "Toyota Veloz" : "Toyota Raize";
  }

  function saveTrips() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trips));
  }

  function saveScooterRides() {
    try {
      localStorage.setItem(SCOOTER_RIDES_KEY, JSON.stringify(scooterRides));
    } catch {
      // Ignore storage write failures
    }
  }

  function saveMaintItems() {
    try {
      localStorage.setItem(MAINT_ITEMS_KEY, JSON.stringify(maintItems));
      localStorage.setItem(VELOZ_MAINT_ITEMS_KEY, JSON.stringify(velozMaintItems));
    } catch {
      // Ignore storage write failures
    }
  }

  function showToast(message) {
    if (toastTimer) window.clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.hidden = false;
    toastTimer = window.setTimeout(() => {
      toastEl.hidden = true;
    }, 2800);
  }

  function setActiveTab(tabName) {
    gridLayout.dataset.activeTab = tabName;
    tabButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });
    if (tabName === "track") {
      if (!trackerMaps.raize.map) {
        initIdleMap("raize");
      } else {
        setTimeout(() => trackerMaps.raize.map && trackerMaps.raize.map.invalidateSize(), 60);
      }
    }
    if (tabName === "scooter") {
      if (!trackerMaps.scooter.map) {
        setTimeout(() => initIdleMap("scooter"), 40);
      } else {
        setTimeout(() => trackerMaps.scooter.map && trackerMaps.scooter.map.invalidateSize(), 60);
      }
    }
  }

  function setMaintExpanded(expanded) {
    maintBodyEl.classList.toggle("collapsed", !expanded);
    maintToggleBtn.setAttribute("aria-expanded", String(expanded));
    maintToggleBtn.textContent = expanded ? "Hide" : "Customize";
  }

  function computeMaintWearRate(items) {
    const sum = items.reduce((acc, item) => {
      if (item.intervalKm > 0 && item.cost >= 0) {
        return acc + item.cost / item.intervalKm;
      }
      return acc;
    }, 0);
    return Number(sum.toFixed(2));
  }

  function loadSavedInputs() {
    try {
      const savedPrice = localStorage.getItem(LAST_PRICE_KEY);
      if (savedPrice !== null && savedPrice !== "" && Number(savedPrice) >= 0) {
        priceInput.value = savedPrice;
      }
      const savedRate = localStorage.getItem(LAST_MAINT_RATE_KEY);
      if (savedRate !== null && savedRate !== "" && Number(savedRate) >= 0) {
        maintRateInput.value = Number(savedRate).toFixed(2);
      } else {
        maintRateInput.value = computeMaintWearRate(maintItems).toFixed(2);
      }
      scooterKwhRateInput.value = scooterKwhRate.toFixed(2);
      scooterRideKwhRateInput.value = scooterKwhRate.toFixed(2);
      scooterRideModeSelect.value = scooterMode;
    } catch {
      maintRateInput.value = computeMaintWearRate(maintItems).toFixed(2);
      scooterKwhRateInput.value = scooterKwhRate.toFixed(2);
      scooterRideKwhRateInput.value = scooterKwhRate.toFixed(2);
      scooterRideModeSelect.value = scooterMode;
    }
    syncHeaderWearRate();
  }

  function loadScooterKwhRate() {
    try {
      const saved = Number.parseFloat(localStorage.getItem(SCOOTER_KWH_KEY));
      return Number.isFinite(saved) && saved > 0 ? saved : SCOOTER_DEFAULT_KWH_RATE;
    } catch {
      return SCOOTER_DEFAULT_KWH_RATE;
    }
  }

  function loadScooterMode() {
    try {
      const saved = localStorage.getItem(SCOOTER_MODE_KEY);
      return saved && SCOOTER_MODES[saved] ? saved : "1";
    } catch {
      return "1";
    }
  }

  function interpolateScooterMinutes(pct) {
    for (let i = 0; i < SCOOTER_CALIBRATION.length - 1; i += 1) {
      const [x0, y0] = SCOOTER_CALIBRATION[i];
      const [x1, y1] = SCOOTER_CALIBRATION[i + 1];
      if (pct >= x0 && pct <= x1) {
        const t = (pct - x0) / (x1 - x0);
        return y0 + t * (y1 - y0);
      }
    }
    return 0;
  }

  function computeScooterChargeCost(pct, rate = scooterKwhRate) {
    const safeRate = Number.isFinite(rate) && rate > 0 ? rate : SCOOTER_DEFAULT_KWH_RATE;
    return ((100 - pct) / 100) * SCOOTER_DEFAULT_FULL_COST * (safeRate / SCOOTER_DEFAULT_KWH_RATE);
  }

  function computeScooterTripEstimate(distanceKm, mode = scooterMode, rate = scooterKwhRate) {
    if (!(distanceKm > 0)) return null;
    const modeInfo = SCOOTER_MODES[mode] || SCOOTER_MODES["1"];
    const safeRate = Number.isFinite(rate) && rate > 0 ? rate : SCOOTER_DEFAULT_KWH_RATE;
    const fullRangeKm = 100 * modeInfo.kmPerPct;
    const fullChargeCost = SCOOTER_DEFAULT_FULL_COST * (safeRate / SCOOTER_DEFAULT_KWH_RATE);
    const battPctUsed = distanceKm / modeInfo.kmPerPct;
    const cost = (distanceKm / fullRangeKm) * fullChargeCost;
    const costPerKm = fullChargeCost / fullRangeKm;
    return {
      modeLabel: modeInfo.label,
      fullRangeKm,
      battPctUsed,
      cost,
      costPerKm,
    };
  }

  function formatScooterDurationSpaced(totalMinutes) {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = Math.round(totalMinutes % 60);
    return `${hours} H ${String(minutes).padStart(2, "0")} M`;
  }

  function formatScooterDurationCompact(totalMinutes) {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = Math.round(totalMinutes % 60);
    return `${hours}H ${String(minutes).padStart(2, "0")}M`;
  }

  function formatClock12(date) {
    let hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;
    return `${hours}:${String(minutes).padStart(2, "0")} ${ampm}`;
  }

  function syncHeaderWearRate() {
    const rate = Number.parseFloat(maintRateInput.value);
    const displayRate = Number.isFinite(rate) && rate >= 0 ? rate : 0;
    headerWearRateEl.textContent = `${formatPeso(displayRate)}/km`;
    const activeRate = computeMaintWearRate(getActiveMaintItems());
    if (maintHeaderSummaryEl) {
      maintHeaderSummaryEl.textContent = `${formatPeso(activeRate)} / km`;
    }
    if (maintRaizeChipRateEl) {
      maintRaizeChipRateEl.textContent = `${formatPeso(computeMaintWearRate(maintItems))} / km`;
    }
    if (maintVelozChipRateEl) {
      maintVelozChipRateEl.textContent = `${formatPeso(computeMaintWearRate(velozMaintItems))} / km`;
    }
  }

  function formatNumber(value, decimals) {
    return value.toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }

  function formatPeso(value, decimals = 2) {
    return `₱${formatNumber(value, decimals)}`;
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

  function computeOperatingCosts(distanceKm, avgKml, fuelPrice, maintRate) {
    const hasDist = Number.isFinite(distanceKm) && distanceKm > 0;
    const hasAvg = Number.isFinite(avgKml) && avgKml > 0;
    const hasPrice = Number.isFinite(fuelPrice) && fuelPrice > 0;
    const safeMaintRate = Number.isFinite(maintRate) && maintRate >= 0 ? maintRate : 0;

    if (!hasDist) return null;

    const maintCost = distanceKm * safeMaintRate;
    const litersUsed = hasAvg ? distanceKm / avgKml : null;
    const tankPercent = litersUsed !== null ? (litersUsed / RAIZE_TANK_LITERS) * 100 : null;
    const gasCost = litersUsed !== null && hasPrice ? litersUsed * fuelPrice : null;
    const gasPerKm = hasAvg && hasPrice ? fuelPrice / avgKml : null;
    const totalCost = gasCost !== null ? gasCost + maintCost : null;
    const allInPerKm = gasPerKm !== null ? gasPerKm + safeMaintRate : null;

    return {
      litersUsed,
      tankPercent,
      gasCost,
      gasPerKm,
      maintRate: safeMaintRate,
      maintCost,
      totalCost,
      allInPerKm,
    };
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

  function setTrackerNotice(message, isError = false, vehicle = "raize") {
    const ui = getTrackerUi(vehicle);
    const noticeEl = ui.noticeEl;
    if (!message) {
      noticeEl.hidden = true;
      noticeEl.textContent = "";
      noticeEl.classList.remove("error");
      return;
    }
    noticeEl.textContent = message;
    noticeEl.classList.toggle("error", isError);
    noticeEl.hidden = false;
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

  function updateSplitBar(gasVal, maintVal, gasBarEl, maintBarEl) {
    const total = gasVal + maintVal;
    if (!(total > 0)) {
      gasBarEl.style.width = "50%";
      maintBarEl.style.width = "50%";
      return { gasPct: 0, maintPct: 0 };
    }
    const gasPct = Math.round((gasVal / total) * 100);
    const maintPct = 100 - gasPct;
    gasBarEl.style.width = `${gasPct}%`;
    maintBarEl.style.width = `${maintPct}%`;
    return { gasPct, maintPct };
  }

  function updatePreview() {
    const avgKml = Number.parseFloat(avgKmlInput.value);
    const distanceKm = Number.parseFloat(distanceInput.value);
    const fuelPrice = Number.parseFloat(priceInput.value);
    const maintRate = Number.parseFloat(maintRateInput.value);

    const safeRate = Number.isFinite(maintRate) && maintRate >= 0 ? maintRate : 0;
    previewMaintRateEl.textContent = `${formatPeso(safeRate)} / km`;
    syncHeaderWearRate();

    const result = computeOperatingCosts(distanceKm, avgKml, fuelPrice, safeRate);
    if (!result) {
      previewLitersEl.textContent = "-- L";
      previewTankEl.textContent = "-- % of 36 L";
      previewGasCostEl.textContent = "--";
      previewGasKmEl.textContent = "-- / km";
      previewMaintCostEl.textContent = "--";
      previewTotalCostEl.textContent = "--";
      previewAllInKmEl.textContent = "All-in: -- / km";
      previewScooterCompareEl.hidden = true;
      previewSplitWrap.hidden = true;
      return;
    }

    const scooterEst = computeScooterTripEstimate(distanceKm);
    if (scooterEst) {
      let compareText = `If PrismZ1 Scooter (${scooterEst.modeLabel} @ ${formatPeso(scooterKwhRate)}/kWh): ${formatPeso(scooterEst.cost)}`;
      if (result.gasCost !== null) {
        const diff = result.gasCost - scooterEst.cost;
        compareText += diff >= 0 ? ` (save ${formatPeso(diff)} vs gas)` : "";
      }
      previewScooterCompareEl.textContent = compareText;
      previewScooterCompareEl.hidden = false;
    } else {
      previewScooterCompareEl.hidden = true;
    }

    previewMaintCostEl.textContent = formatPeso(result.maintCost);

    if (result.litersUsed !== null) {
      previewLitersEl.textContent = `${result.litersUsed.toFixed(3)} L`;
      previewTankEl.textContent = `${result.tankPercent.toFixed(1)} % of 36 L`;
    } else {
      previewLitersEl.textContent = "-- L";
      previewTankEl.textContent = "-- % of 36 L";
    }

    if (result.gasCost !== null) {
      previewGasCostEl.textContent = formatPeso(result.gasCost);
      previewGasKmEl.textContent = `${formatPeso(result.gasPerKm)} / km`;
      previewTotalCostEl.textContent = formatPeso(result.totalCost);
      previewAllInKmEl.textContent = `All-in: ${formatPeso(result.allInPerKm)} / km`;
      const split = updateSplitBar(
        result.gasCost,
        result.maintCost,
        previewGasBar,
        previewMaintBar
      );
      previewGasPct.textContent = `Gas ${split.gasPct}%`;
      previewMaintPct.textContent = `Maint. ${split.maintPct}%`;
      previewSplitWrap.hidden = false;
    } else {
      previewGasCostEl.textContent = "--";
      previewGasKmEl.textContent = "Enter Gas Price / L";
      previewTotalCostEl.textContent = "--";
      previewAllInKmEl.textContent = "All-in: -- / km";
      previewSplitWrap.hidden = true;
    }
  }

  function renderMaintTable() {
    const items = getActiveMaintItems();
    const vehicleName = getMaintVehicleName();

    if (maintVehicleLabelEl) maintVehicleLabelEl.textContent = vehicleName;
    if (maintTotalLabelEl) maintTotalLabelEl.textContent = `${vehicleName} Total Wear Rate`;
    maintVehicleButtons.forEach((btn) => {
      const isSelected = btn.dataset.maintVehicle === activeMaintVehicle;
      btn.classList.toggle("active", isSelected);
      btn.setAttribute("aria-selected", String(isSelected));
    });

    maintTbody.replaceChildren();

    for (const item of items) {
      const tr = document.createElement("tr");

      const tdName = document.createElement("td");
      const nameSpan = document.createElement("span");
      nameSpan.className = "maint-name";
      nameSpan.textContent = item.name;
      const noteSpan = document.createElement("span");
      noteSpan.className = "maint-note";
      noteSpan.textContent = item.note;
      tdName.append(nameSpan, noteSpan);

      const tdInterval = document.createElement("td");
      tdInterval.dataset.label = "Interval (km)";
      const intervalInput = document.createElement("input");
      intervalInput.type = "number";
      intervalInput.className = "maint-input";
      intervalInput.min = "500";
      intervalInput.step = "500";
      intervalInput.value = String(item.intervalKm);
      intervalInput.setAttribute("aria-label", `${item.name} interval in km`);

      const tdCost = document.createElement("td");
      tdCost.dataset.label = "Est. Cost (₱)";
      const costInput = document.createElement("input");
      costInput.type = "number";
      costInput.className = "maint-input";
      costInput.min = "0";
      costInput.step = "50";
      costInput.value = String(item.cost);
      costInput.setAttribute("aria-label", `${item.name} cost in pesos`);

      const tdRate = document.createElement("td");
      tdRate.dataset.label = "Cost / km";
      const itemRate = item.intervalKm > 0 ? item.cost / item.intervalKm : 0;
      tdRate.textContent = `${formatPeso(itemRate)} / km`;

      const handleEdit = () => {
        const nextInterval = Number.parseFloat(intervalInput.value);
        const nextCost = Number.parseFloat(costInput.value);
        if (Number.isFinite(nextInterval) && nextInterval > 0) {
          item.intervalKm = nextInterval;
        }
        if (Number.isFinite(nextCost) && nextCost >= 0) {
          item.cost = nextCost;
        }
        const rowRate = item.intervalKm > 0 ? item.cost / item.intervalKm : 0;
        tdRate.textContent = `${formatPeso(rowRate)} / km`;
        syncWearRateFromTable();
      };

      intervalInput.addEventListener("input", handleEdit);
      costInput.addEventListener("input", handleEdit);

      tdInterval.append(intervalInput);
      tdCost.append(costInput);
      tr.append(tdName, tdInterval, tdCost, tdRate);
      maintTbody.append(tr);
    }

    const totalRate = computeMaintWearRate(items);
    maintTotalRateEl.textContent = `${formatPeso(totalRate)} / km`;
    syncHeaderWearRate();
  }

  function syncWearRateFromTable() {
    saveMaintItems();
    const totalRate = computeMaintWearRate(getActiveMaintItems());
    maintTotalRateEl.textContent = `${formatPeso(totalRate)} / km`;
    if (activeMaintVehicle === "raize") {
      maintRateInput.value = totalRate.toFixed(2);
      try {
        localStorage.setItem(LAST_MAINT_RATE_KEY, maintRateInput.value);
      } catch {
        // Ignore storage write failures
      }
    }
    syncHeaderWearRate();
    scheduleSettingsSync();
    updatePreview();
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

  function loadTomTomKey() {
    try {
      return (localStorage.getItem(TOMTOM_KEY_STORAGE) || "").trim();
    } catch {
      return "";
    }
  }

  function loadTrafficEnabled() {
    try {
      return localStorage.getItem(TRAFFIC_ENABLED_STORAGE) === "true";
    } catch {
      return false;
    }
  }

  function syncTrafficUi() {
    const isOn = Boolean(trafficEnabled && tomtomApiKey);
    [mapTrafficFab, scooterMapTrafficFab].forEach((fab) => {
      if (!fab) return;
      fab.classList.toggle("traffic-on", isOn);
      fab.setAttribute("aria-pressed", String(isOn));
    });
    [mapTrafficSetupBtn, scooterMapTrafficSetupBtn].forEach((btn) => {
      if (!btn) return;
      btn.textContent = isOn ? "Traffic: On" : "Traffic";
    });
    if (raizeTrafficLegendEl) raizeTrafficLegendEl.hidden = !isOn;
    if (scooterTrafficLegendEl) scooterTrafficLegendEl.hidden = !isOn;
  }

  function syncTrafficLayerForMap(map, vehicle = "raize") {
    if (!map || typeof window.L === "undefined") return;
    if (map._trafficLayer) {
      map.removeLayer(map._trafficLayer);
      map._trafficLayer = null;
    }
    if (!trafficEnabled || !tomtomApiKey) return;

    if (!map.getPane("trafficPane")) {
      const pane = map.createPane("trafficPane");
      pane.style.zIndex = "415";
      pane.style.pointerEvents = "none";
    }

    const style = "relative";
    const layer = window.L.tileLayer(
      `https://api.tomtom.com/traffic/map/4/tile/flow/${style}/{z}/{x}/{y}.png?thickness=10&key=${encodeURIComponent(
        tomtomApiKey
      )}`,
      {
        pane: "trafficPane",
        tileSize: 256,
        maxNativeZoom: 20,
        maxZoom: 20,
        opacity: 0.9,
        crossOrigin: true,
        attribution: "&copy; TomTom Traffic",
      }
    );
    let warned = false;
    layer.on("tileerror", () => {
      if (warned) return;
      warned = true;
      setTrackerNotice(
        "Live traffic tiles could not load. Double-check your TomTom API key in Traffic settings.",
        true,
        vehicle
      );
    });
    layer.addTo(map);
    map._trafficLayer = layer;
  }

  function refreshAllTrafficLayers() {
    syncTrafficUi();
    if (trafficEnabled && tomtomApiKey) {
      const activeTab = gridLayout?.dataset?.activeTab || "track";
      const activeVehicle = activeTab === "scooter" ? "scooter" : "raize";
      if (!trackerMaps[activeVehicle].map) {
        initIdleMap(activeVehicle);
      }
    }
    syncTrafficLayerForMap(trackerMaps.raize.map, "raize");
    syncTrafficLayerForMap(trackerMaps.scooter.map, "scooter");
  }

  function openTrafficModal() {
    tomtomKeyInput.value = tomtomApiKey;
    trafficModalEl.hidden = false;
    tomtomKeyInput.focus();
  }

  function closeTrafficModal() {
    trafficModalEl.hidden = true;
  }

  function toggleTrafficOverlay() {
    if (!tomtomApiKey) {
      openTrafficModal();
      return;
    }
    trafficEnabled = !trafficEnabled;
    try {
      localStorage.setItem(TRAFFIC_ENABLED_STORAGE, String(trafficEnabled));
    } catch {
      // Ignore storage errors
    }
    refreshAllTrafficLayers();
    showToast(trafficEnabled ? "Live traffic enabled" : "Live traffic hidden");
  }

  function getOpenFreeMapStyleUrl(theme = mapTheme) {
    return theme === "dark"
      ? "https://tiles.openfreemap.org/styles/dark"
      : "https://tiles.openfreemap.org/styles/bright";
  }

  function createLeafletMap(containerId, vehicle = "raize") {
    if (typeof window.L === "undefined") {
      return null;
    }
    const map = window.L.map(containerId, {
      zoomControl: false,
      attributionControl: true,
    });
    window.L.control.zoom({ position: "bottomright" }).addTo(map);

    // Custom panes so TomTom traffic (420) sits ABOVE MapLibre GL (overlayPane 400)
    // and route polylines (460) sit crisp above traffic.
    const trafficPane = map.createPane("trafficPane");
    trafficPane.style.zIndex = "420";
    trafficPane.style.pointerEvents = "none";
    const routePane = map.createPane("routePane");
    routePane.style.zIndex = "460";
    map._routeRenderer = window.L.svg({ pane: "routePane" });

    // Prefer crisp OpenFreeMap vector tiles (Bright for Day, Dark for Night) via MapLibre GL
    if (typeof window.L.maplibreGL === "function" && typeof window.maplibregl !== "undefined") {
      try {
        const glLayer = window.L.maplibreGL({
          style: getOpenFreeMapStyleUrl(mapTheme),
          attribution: "&copy; OpenFreeMap &copy; OpenStreetMap contributors",
        }).addTo(map);
        map._glLayer = glLayer;
        syncTrafficLayerForMap(map, vehicle);
        return map;
      } catch {
        // Fall through to raster tiles if WebGL is unavailable
      }
    }

    // Fallback: free Esri World Street Map raster tiles (no API key)
    const containerEl = map.getContainer();
    if (containerEl) containerEl.classList.add("raster-fallback");
    const tiles = window.L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
      {
        maxZoom: 19,
        attribution: "Tiles &copy; Esri",
      }
    );
    let tileWarned = false;
    tiles.on("tileerror", () => {
      if (tileWarned) return;
      tileWarned = true;
      const hint =
        window.location.protocol === "file:"
          ? "Map tiles were blocked on file://. Run a local server (e.g. npx http-server) and open http://localhost instead."
          : "Map tiles could not load right now (check your internet connection).";
      setTrackerNotice(hint, true, vehicle);
    });
    tiles.addTo(map);
    map._baseTileLayer = tiles;
    syncTrafficLayerForMap(map, vehicle);
    return map;
  }

  function refreshMapTileLayer(map) {
    if (!map || !map._glLayer) return;
    try {
      const glMap = map._glLayer.getMaplibreMap();
      if (glMap && typeof glMap.setStyle === "function") {
        glMap.setStyle(getOpenFreeMapStyleUrl(mapTheme));
      }
    } catch {
      // Ignore style switch errors
    }
  }

  function loadMapTheme() {
    try {
      const saved = localStorage.getItem(MAP_THEME_KEY);
      return saved === "dark" ? "dark" : "light";
    } catch {
      return "light";
    }
  }

  function applyMapTheme(theme) {
    mapTheme = theme === "dark" ? "dark" : "light";
    liveMapShell.dataset.mapTheme = mapTheme;
    scooterLiveMapShell.dataset.mapTheme = mapTheme;
    historyMapEl.dataset.mapTheme = mapTheme;
    modalThemeBtn.textContent = mapTheme === "dark" ? "Day Map" : "Night Map";
    refreshMapTileLayer(trackerMaps.raize.map);
    refreshMapTileLayer(trackerMaps.scooter.map);
    refreshMapTileLayer(historyMap);
    refreshAllTrafficLayers();
    try {
      localStorage.setItem(MAP_THEME_KEY, mapTheme);
    } catch {
      // Ignore storage write failures
    }
  }

  function saveActiveTrackingState() {
    if (!trackingState) return;
    try {
      const snapshot = {
        vehicle: trackingState.vehicle || "raize",
        startedAt: trackingState.startedAt,
        startDate: trackingState.startDate,
        startTime: trackingState.startTime,
        distanceKm: trackingState.distanceKm,
        currentSpeedKmh: trackingState.currentSpeedKmh,
        maxSpeedKmh: trackingState.maxSpeedKmh,
        points: trackingState.points.slice(-MAX_STORED_POINTS),
        stops: trackingState.stops,
        dwellAnchor: trackingState.dwellAnchor,
        liveTripTitle: liveTripTitleInput ? liveTripTitleInput.value : "",
        liveAvgKml: liveAvgKmlInput ? liveAvgKmlInput.value : "",
        liveDistanceKm: liveDistanceKmInput ? liveDistanceKmInput.value : "",
      };
      localStorage.setItem(ACTIVE_TRACK_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore quota failures during active tracking
    }
  }

  function clearActiveTrackingState() {
    try {
      localStorage.removeItem(ACTIVE_TRACK_KEY);
    } catch {
      // Ignore storage failures
    }
  }

  function updateCurrentLocationVisuals(lat, lng, accuracy = 25, vehicle = "raize") {
    const ui = getTrackerUi(vehicle);
    const mapState = trackerMaps[vehicle];
    if (!mapState.map || typeof window.L === "undefined") return;

    const radiusM = Math.min(120, Math.max(18, Number.isFinite(accuracy) ? accuracy : 25));
    const renderer = mapState.map._routeRenderer || undefined;

    if (!mapState.accuracyCircle) {
      mapState.accuracyCircle = window.L.circle([lat, lng], {
        pane: "routePane",
        renderer,
        radius: radiusM,
        color: ui.routeColor,
        weight: 1.5,
        opacity: 0.4,
        fillColor: ui.haloFill,
        fillOpacity: 0.16,
        interactive: false,
      }).addTo(mapState.map);
    } else {
      mapState.accuracyCircle.setLatLng([lat, lng]);
      mapState.accuracyCircle.setRadius(radiusM);
    }

    // Remove legacy SVG halo if present (now rendered via HTML pulsing marker in markerPane z-index 600)
    if (mapState.haloMarker) {
      mapState.haloMarker.remove();
      mapState.haloMarker = null;
    }

    if (!mapState.currentMarker) {
      const haloRgba = vehicle === "scooter" ? "rgba(34, 197, 94, 0.30)" : "rgba(26, 115, 232, 0.30)";
      const locIcon = window.L.divIcon({
        className: "",
        html: `<div class="gps-loc-wrap" style="--loc-color:${ui.routeColor};--loc-halo:${haloRgba};"><span class="gps-loc-pulse"></span><span class="gps-loc-core"></span></div>`,
        iconSize: [44, 44],
        iconAnchor: [22, 22],
      });
      mapState.currentMarker = window.L.marker([lat, lng], {
        icon: locIcon,
        zIndexOffset: 1000,
      })
        .bindPopup("Your current location")
        .addTo(mapState.map);
    } else {
      mapState.currentMarker.setLatLng([lat, lng]);
    }
  }

  function ensureLiveMap(lat, lng, vehicle = "raize", zoom = 16) {
    const ui = getTrackerUi(vehicle);
    const mapState = trackerMaps[vehicle];
    ui.placeholder.hidden = true;
    if (typeof window.L === "undefined") {
      ui.placeholder.textContent =
        "Map tiles unavailable offline, but GPS coordinates are still being recorded.";
      ui.placeholder.hidden = false;
      return;
    }

    if (!mapState.map) {
      mapState.map = createLeafletMap(ui.mapContainerId, vehicle);
      mapState.polylineCasing = window.L.polyline([], {
        pane: "routePane",
        renderer: mapState.map._routeRenderer,
        color: ui.casingColor,
        weight: 8,
        opacity: 0.75,
        lineJoin: "round",
        lineCap: "round",
      }).addTo(mapState.map);
      mapState.polyline = window.L.polyline([], {
        pane: "routePane",
        renderer: mapState.map._routeRenderer,
        color: ui.routeColor,
        weight: 4.5,
        opacity: 0.98,
        lineJoin: "round",
        lineCap: "round",
      }).addTo(mapState.map);

      mapState.map.on("dragstart", () => {
        mapState.autoFollow = false;
        ui.recenterBtn.classList.remove("active");
      });

      mapState.map.on("click", (event) => {
        handleDirectionsMapClick(vehicle, event.latlng);
      });
    }

    mapState.map.setView([lat, lng], zoom);
    setTimeout(() => mapState.map && mapState.map.invalidateSize(), 60);
  }

  function initIdleMap(vehicle = "raize") {
    if (typeof window.L === "undefined") return;
    const mapState = trackerMaps[vehicle];
    const hasLoc = Boolean(lastKnownLocation);
    const lat = hasLoc ? lastKnownLocation.lat : 14.5995;
    const lng = hasLoc ? lastKnownLocation.lng : 120.9842;
    const zoom = hasLoc ? 16 : 13;

    if (!mapState.map) {
      ensureLiveMap(lat, lng, vehicle, zoom);
    } else {
      setTimeout(() => mapState.map && mapState.map.invalidateSize(), 60);
    }
    if (hasLoc) {
      updateCurrentLocationVisuals(lat, lng, lastKnownLocation.accuracy, vehicle);
      if (!mapState.hasCenteredOnGps) {
        mapState.map.setView([lat, lng], 16);
        mapState.hasCenteredOnGps = true;
      }
    }
  }

  function applyIdleLocationUpdate(lat, lng, accuracy) {
    lastKnownLocation = { lat, lng, accuracy: accuracy || 25, ts: Date.now() };
    ["raize", "scooter"].forEach((vehicle) => {
      const mapState = trackerMaps[vehicle];
      if (!mapState.map) return;
      if (trackingState && trackingState.vehicle === vehicle) return;
      updateCurrentLocationVisuals(lat, lng, accuracy, vehicle);
      if (!mapState.hasCenteredOnGps) {
        mapState.map.setView([lat, lng], 16);
        mapState.hasCenteredOnGps = true;
      } else if (mapState.autoFollow) {
        mapState.map.panTo([lat, lng], { animate: true });
      }
    });
  }

  function startIdleLocationWatch() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        applyIdleLocationUpdate(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 10000 }
    );
    if (idleWatchId !== null) {
      navigator.geolocation.clearWatch(idleWatchId);
    }
    idleWatchId = navigator.geolocation.watchPosition(
      (pos) => {
        applyIdleLocationUpdate(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
  }

  function resetLiveMapVisuals(vehicle = "raize") {
    const ui = getTrackerUi(vehicle);
    const mapState = trackerMaps[vehicle];
    mapState.autoFollow = true;
    ui.recenterBtn.classList.add("active");
    if (!mapState.map) {
      if (lastKnownLocation) {
        initIdleMap(vehicle);
      } else {
        ui.placeholder.textContent = ui.placeholderText;
        ui.placeholder.hidden = false;
      }
      return;
    }
    if (mapState.polylineCasing) mapState.polylineCasing.setLatLngs([]);
    if (mapState.polyline) mapState.polyline.setLatLngs([]);
    if (mapState.startMarker) {
      mapState.startMarker.remove();
      mapState.startMarker = null;
    }
    if (lastKnownLocation) {
      updateCurrentLocationVisuals(
        lastKnownLocation.lat,
        lastKnownLocation.lng,
        lastKnownLocation.accuracy,
        vehicle
      );
    }
  }

  function createOrUpdateLiveMarkers(points, vehicle = "raize", accuracy = 25) {
    const mapState = trackerMaps[vehicle];
    if (!mapState.map || !window.L || points.length === 0) return;
    const first = points[0];
    const last = points[points.length - 1];
    const latLngs = points.map((p) => [p.lat, p.lng]);

    if (mapState.polylineCasing) mapState.polylineCasing.setLatLngs(latLngs);
    if (mapState.polyline) mapState.polyline.setLatLngs(latLngs);

    if (!mapState.startMarker) {
      mapState.startMarker = window.L.circleMarker([first.lat, first.lng], {
        pane: "routePane",
        radius: 7,
        color: "#ffffff",
        weight: 2,
        fillColor: "#16a34a",
        fillOpacity: 1,
      })
        .bindPopup("Start")
        .addTo(mapState.map);
    }

    updateCurrentLocationVisuals(last.lat, last.lng, accuracy, vehicle);
  }

  function getLiveAverageSpeedKmh() {
    if (!trackingState) return 0;
    const elapsedHours = (Date.now() - trackingState.startedAt) / 3600000;
    if (elapsedHours <= 0 || trackingState.distanceKm <= 0) return 0;
    return trackingState.distanceKm / elapsedHours;
  }

  function updateTrackerMetrics() {
    if (!trackingState) return;
    const ui = getTrackerUi(trackingState.vehicle);
    // Decay displayed current speed to 0 if no fresh movement in > 6 seconds
    const isStaleSpeed = Date.now() - (trackingState.lastSpeedAt || 0) > 6000;
    const curSpeed = isStaleSpeed ? 0 : trackingState.currentSpeedKmh;
    const avgSpeed = getLiveAverageSpeedKmh();
    const distText = `${trackingState.distanceKm.toFixed(2)} km`;
    const durText = formatDuration(Date.now() - trackingState.startedAt);
    const curRounded = String(Math.round(curSpeed));
    const avgRounded = String(Math.round(avgSpeed));

    ui.currentSpeed.textContent = `${curRounded} km/h`;
    ui.avgSpeed.textContent = `${avgRounded} km/h`;
    ui.distance.textContent = distText;
    ui.duration.textContent = durText;
    ui.points.textContent = `${trackingState.points.length} / ${trackingState.stops.length}`;

    ui.hudCurrentSpeed.textContent = curRounded;
    ui.hudAvgSpeed.textContent = avgRounded;
    ui.sheetCurrentSpeed.textContent = `${curRounded} km/h`;
    ui.sheetAvgSpeed.textContent = `${avgRounded} km/h`;
    ui.sheetDistance.textContent = distText;
    ui.sheetDuration.textContent = durText;
    ui.pillDist.textContent = distText;
    ui.pillTime.textContent = durText;
  }

  function setTrackingButtons(isTracking, vehicle = "raize") {
    const ui = getTrackerUi(vehicle);
    ui.startBtn.disabled = isTracking;
    ui.stopBtn.disabled = !isTracking;
    ui.fsStartBtn.disabled = isTracking;
    ui.fsStopBtn.disabled = !isTracking;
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

  function setTrackerStatus(mode, vehicle = "raize") {
    const ui = getTrackerUi(vehicle);
    ui.statusPill.classList.remove("idle", "live", "resolving");
    ui.statusPill.classList.add(mode);
    ui.liveDot.classList.remove("idle", "live", "resolving");
    ui.liveDot.classList.add(mode);
    if (mode === "live") {
      ui.statusPill.textContent = "Live";
      ui.statusText.textContent = vehicle === "scooter" ? "Tracking ride" : "Tracking route";
    } else if (mode === "resolving") {
      ui.statusPill.textContent = "Saving";
      ui.statusText.textContent = vehicle === "scooter" ? "Saving ride..." : "Saving trip...";
    } else {
      ui.statusPill.textContent = "Idle";
      ui.statusText.textContent = "Ready to track";
    }
  }

  function getNativeBackgroundGpsPlugin() {
    if (
      window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === "function" &&
      window.Capacitor.isNativePlatform() &&
      window.Capacitor.Plugins &&
      window.Capacitor.Plugins.BackgroundGps
    ) {
      return window.Capacitor.Plugins.BackgroundGps;
    }
    return null;
  }

  async function stopNativeBackgroundGps(state) {
    if (!state) return;
    if (state.nativeListener && typeof state.nativeListener.remove === "function") {
      try {
        await state.nativeListener.remove();
      } catch {
        // Ignore listener removal errors
      }
      state.nativeListener = null;
    }
    const bgGps = getNativeBackgroundGpsPlugin();
    if (bgGps && state.usingNativeBgGps) {
      try {
        await bgGps.stop();
      } catch {
        // Ignore stop errors
      }
      state.usingNativeBgGps = false;
    }
  }

  function beginWatchPosition() {
    if (!trackingState) return;
    const bgGps = getNativeBackgroundGpsPlugin();
    if (bgGps) {
      const currentSession = trackingState;
      const isScooter = currentSession.vehicle === "scooter";
      const title = isScooter ? "PrismZ1 Ride Tracking Active" : "Toyota Raize GPS Tracking Active";
      const text = "Tracking route in background (screen off supported)";
      stopNativeBackgroundGps(currentSession)
        .then(() =>
          bgGps.addListener("location", (loc) => {
            if (!trackingState || trackingState !== currentSession) return;
            handlePosition({
              coords: {
                latitude: loc.latitude,
                longitude: loc.longitude,
                accuracy: typeof loc.accuracy === "number" ? loc.accuracy : 25,
                speed: typeof loc.speed === "number" ? loc.speed : null,
                speedAccuracy: typeof loc.speedAccuracy === "number" ? loc.speedAccuracy : null,
                heading: typeof loc.bearing === "number" ? loc.bearing : null,
              },
              provider: typeof loc.provider === "string" ? loc.provider : "gps",
              elapsedMs: typeof loc.elapsedMs === "number" ? loc.elapsedMs : null,
              timestamp: loc.timestamp || Date.now(),
            });
          })
        )
        .then((handle) => {
          if (!trackingState || trackingState !== currentSession) {
            if (handle && typeof handle.remove === "function") handle.remove();
            return null;
          }
          currentSession.nativeListener = handle;
          currentSession.usingNativeBgGps = true;
          return bgGps.start({ title, text });
        })
        .catch(() => {
          // Fallback to WebView geolocation if native start fails
          if (!trackingState || trackingState !== currentSession || !navigator.geolocation) return;
          currentSession.usingNativeBgGps = false;
          currentSession.watchId = navigator.geolocation.watchPosition(
            handlePosition,
            handleGeoError,
            { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 }
          );
        });
      return;
    }

    if (!navigator.geolocation) return;
    if (trackingState.watchId !== null) {
      navigator.geolocation.clearWatch(trackingState.watchId);
    }
    trackingState.watchId = navigator.geolocation.watchPosition(
      handlePosition,
      handleGeoError,
      {
        enableHighAccuracy: true,
        maximumAge: 2000,
        timeout: 15000,
      }
    );
  }

  function startTracking(vehicle = "raize") {
    if (!navigator.geolocation) {
      setTrackerNotice("Geolocation is not supported by this browser.", true, vehicle);
      return;
    }

    if (trackingState) {
      if (trackingState.vehicle === vehicle) return;
      const activeLabel = getTrackerUi(trackingState.vehicle).label;
      setTrackerNotice(`Stop the active ${activeLabel} tracker first.`, true, vehicle);
      showToast(`Stop active ${activeLabel} tracking first`);
      return;
    }

    setTrackerNotice("", false, vehicle);
    resetLiveMapVisuals(vehicle);

    const now = new Date();
    trackingState = {
      vehicle,
      startedAt: now.getTime(),
      startDate: formatDateInput(now),
      startTime: formatTimeInput(now),
      distanceKm: 0,
      currentSpeedKmh: 0,
      smoothedSpeedKmh: 0,
      maxSpeedKmh: 0,
      lastSpeedAt: now.getTime(),
      points: [],
      stops: [],
      dwellAnchor: null,
      kalman: createGpsKalmanFilter(),
      lastAcceptedFix: null,
      lastElapsedMs: null,
      consecutiveRejects: 0,
      pendingReanchorFix: null,
      watchId: null,
      timerId: null,
      wakeLock: null,
    };

    if (vehicle === "raize") {
      if (liveTripTitleInput && typeof parsed.liveTripTitle === "string") {
        liveTripTitleInput.value = parsed.liveTripTitle;
      }
      if (liveAvgKmlInput && typeof parsed.liveAvgKml === "string") {
        liveAvgKmlInput.value = parsed.liveAvgKml;
      }
      if (liveDistanceKmInput && typeof parsed.liveDistanceKm === "string") {
        liveDistanceKmInput.value = parsed.liveDistanceKm;
      }
    }

    setTrackingButtons(true, vehicle);
    setTrackerStatus("live", vehicle);
    updateTrackerMetrics();
    saveActiveTrackingState();

    trackingState.timerId = window.setInterval(updateTrackerMetrics, 1000);
    requestWakeLock().then((sentinel) => {
      if (trackingState) trackingState.wakeLock = sentinel;
    });

    beginWatchPosition();
  }

  function restoreActiveTrackingIfAny() {
    let parsed = null;
    try {
      const raw = localStorage.getItem(ACTIVE_TRACK_KEY);
      if (raw) parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }
    if (!parsed || !Array.isArray(parsed.points) || !parsed.startedAt) return;
    // Ignore stale unfinished session older than 12 hours
    if (Date.now() - parsed.startedAt > 12 * 3600000) {
      clearActiveTrackingState();
      return;
    }
    if (!navigator.geolocation) return;

    const vehicle = parsed.vehicle === "scooter" ? "scooter" : "raize";

    trackingState = {
      vehicle,
      startedAt: parsed.startedAt,
      startDate: parsed.startDate,
      startTime: parsed.startTime,
      distanceKm: Number(parsed.distanceKm) || 0,
      currentSpeedKmh: 0,
      smoothedSpeedKmh: 0,
      maxSpeedKmh: Number(parsed.maxSpeedKmh) || 0,
      lastSpeedAt: Date.now(),
      points: parsed.points,
      stops: Array.isArray(parsed.stops) ? parsed.stops : [],
      dwellAnchor: parsed.dwellAnchor || null,
      kalman: createGpsKalmanFilter(),
      lastAcceptedFix:
        parsed.points.length > 0
          ? {
              lat: parsed.points[parsed.points.length - 1].lat,
              lng: parsed.points[parsed.points.length - 1].lng,
              ts: parsed.points[parsed.points.length - 1].ts || Date.now(),
              speedMps: 0,
              accuracy: 15,
            }
          : null,
      lastElapsedMs: null,
      consecutiveRejects: 0,
      pendingReanchorFix: null,
      watchId: null,
      timerId: null,
      wakeLock: null,
    };

    if (vehicle === "raize") {
      if (liveTripTitleInput && typeof parsed.liveTripTitle === "string") {
        liveTripTitleInput.value = parsed.liveTripTitle;
      }
      if (liveAvgKmlInput && typeof parsed.liveAvgKml === "string") {
        liveAvgKmlInput.value = parsed.liveAvgKml;
      }
      if (liveDistanceKmInput && typeof parsed.liveDistanceKm === "string") {
        liveDistanceKmInput.value = parsed.liveDistanceKm;
      }
    }

    setTrackingButtons(true, vehicle);
    setTrackerStatus("live", vehicle);
    updateTrackerMetrics();

    if (trackingState.points.length > 0) {
      const last = trackingState.points[trackingState.points.length - 1];
      ensureLiveMap(last.lat, last.lng, vehicle);
      createOrUpdateLiveMarkers(trackingState.points, vehicle);
    }

    trackingState.timerId = window.setInterval(updateTrackerMetrics, 1000);
    requestWakeLock().then((sentinel) => {
      if (trackingState) trackingState.wakeLock = sentinel;
    });
    beginWatchPosition();
    setTrackerNotice(
      vehicle === "scooter"
        ? "Resumed your active PrismZ1 ride after page reload."
        : "Resumed your active trip after page reload.",
      false,
      vehicle
    );
  }

  function computeBearingDeg(a, b) {
    const lat1 = (a.lat * Math.PI) / 180;
    const lat2 = (b.lat * Math.PI) / 180;
    const dLng = ((b.lng - a.lng) * Math.PI) / 180;
    const y = Math.sin(dLng) * Math.cos(lat2);
    const x =
      Math.cos(lat1) * Math.sin(lat2) -
      Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
    return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  }

  function hasFalseDetourLoop(fromPt, toPt, routePoints) {
    if (!Array.isArray(routePoints) || routePoints.length < 3) return false;
    const refLatRad = ((fromPt.lat + toPt.lat) * 0.5 * Math.PI) / 180;
    const mPerDegLat = 111320;
    const mPerDegLng = 111320 * Math.cos(refLatRad);

    const dx = (toPt.lng - fromPt.lng) * mPerDegLng;
    const dy = (toPt.lat - fromPt.lat) * mPerDegLat;
    const straightM = Math.hypot(dx, dy);
    if (straightM < 30) return true;
    const ux = dx / straightM;
    const uy = dy / straightM;

    const maxAllowedPerpM = Math.max(75, straightM * 0.35);
    let reverseDistM = 0;

    for (let i = 1; i < routePoints.length; i += 1) {
      const p0 = routePoints[i - 1];
      const p1 = routePoints[i];
      const perpM = pointToSegmentMeters(p1, fromPt, toPt);
      if (perpM > maxAllowedPerpM) return true;

      const sx = (p1.lng - p0.lng) * mPerDegLng;
      const sy = (p1.lat - p0.lat) * mPerDegLat;
      const segM = Math.hypot(sx, sy);
      if (segM > 1) {
        const dot = (sx * ux + sy * uy) / segM;
        // Negative dot < -0.45 means segment is heading >117 deg backwards (U-turn reversal)
        if (dot < -0.45) {
          reverseDistM += segM;
          if (reverseDistM >= 25) return true;
        }
      }
    }
    return false;
  }

  async function fetchOsrmDrivingSegment(fromPt, toPt, headingDeg = null) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4500);
    try {
      const params = new URLSearchParams({
        overview: "full",
        geometries: "geojson",
        continue_straight: "true",
        radiuses: "25;25",
      });
      if (Number.isFinite(headingDeg)) {
        const rounded = Math.round(((headingDeg % 360) + 360) % 360);
        params.set("bearings", `${rounded},60;`);
      }
      const url = `https://router.project-osrm.org/route/v1/driving/${fromPt.lng},${fromPt.lat};${toPt.lng},${toPt.lat}?${params.toString()}`;
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return null;
      const data = await res.json();
      const route = data?.routes?.[0];
      const coords = route?.geometry?.coordinates;
      if (!Array.isArray(coords) || coords.length < 2) return null;
      const roadKm = Number(route.distance) / 1000;
      return {
        roadKm: Number.isFinite(roadKm) && roadKm > 0 ? roadKm : null,
        points: coords.map(([lng, lat]) => ({ lat, lng })),
      };
    } catch {
      return null;
    } finally {
      window.clearTimeout(timer);
    }
  }

  async function snapGapSegmentToRoad(fromPt, toPt, straightKm) {
    const snapshotStart = trackingState?.startedAt;
    const vehicle = trackingState?.vehicle || "raize";

    // Estimate travel heading before the gap so OSRM doesn't snap to the opposite lane or side street
    let headingDeg = null;
    if (trackingState && trackingState.points.length >= 2) {
      const fromIdx = trackingState.points.indexOf(fromPt);
      if (fromIdx > 0) {
        const prevPt = trackingState.points[fromIdx - 1];
        if (haversineKm(prevPt.lat, prevPt.lng, fromPt.lat, fromPt.lng) * 1000 >= 8) {
          headingDeg = computeBearingDeg(prevPt, fromPt);
        }
      }
    }
    if (!Number.isFinite(headingDeg)) {
      headingDeg = computeBearingDeg(fromPt, toPt);
    }

    const osrm = await fetchOsrmDrivingSegment(fromPt, toPt, headingDeg);
    if (!osrm || !trackingState || trackingState.startedAt !== snapshotStart) return;

    // Reject OSRM detours that invent a left-turn + U-turn loop or exceed 1.45x straight distance
    if (
      osrm.roadKm === null ||
      osrm.roadKm < straightKm * 0.9 ||
      osrm.roadKm > straightKm * 1.45 ||
      hasFalseDetourLoop(fromPt, toPt, osrm.points)
    ) {
      return;
    }

    const toIdx = trackingState.points.indexOf(toPt);
    if (toIdx <= 0) return;

    const dt = Math.max(1, toPt.ts - fromPt.ts);
    const snappedPts = osrm.points.slice(1, -1).map((pt, i, arr) => ({
      lat: pt.lat,
      lng: pt.lng,
      ts: Math.round(fromPt.ts + (dt * (i + 1)) / (arr.length + 1)),
    }));

    if (snappedPts.length > 0) {
      trackingState.points.splice(toIdx, 0, ...snappedPts);
    }
    trackingState.distanceKm += osrm.roadKm - straightKm;

    createOrUpdateLiveMarkers(trackingState.points, vehicle);
    updateTrackerMetrics();
    saveActiveTrackingState();
    setTrackerNotice("App-switch gap snapped to road automatically.", false, vehicle);
  }

  // Accuracy-weighted 2D Kalman filter (modeled after Android KalmanLatLong / KTW Speedometer)
  function createGpsKalmanFilter() {
    let lat = 0;
    let lng = 0;
    let variance = -1; // m^2; < 0 means uninitialized
    let ts = 0;

    return {
      reset() {
        variance = -1;
        ts = 0;
      },
      process(measLat, measLng, accuracyM, timestampMs, speedMps = 0) {
        const acc = Math.max(3, Number.isFinite(accuracyM) ? accuracyM : 15);
        const nowTs = Number.isFinite(timestampMs) ? timestampMs : Date.now();

        // Initialize or re-anchor after a long signal dropout (> 15s)
        if (variance < 0 || nowTs - ts > 15000) {
          lat = measLat;
          lng = measLng;
          variance = acc * acc;
          ts = nowTs;
          return { lat, lng, stdDevM: acc };
        }

        const dtSec = Math.max(0.1, (nowTs - ts) / 1000);
        // Adaptive process noise Q: tight when stopped/slow to kill drift, responsive when driving
        const qMps = Math.max(1.5, Math.min(18.0, Number.isFinite(speedMps) ? speedMps : 3.0));
        variance += dtSec * qMps * qMps;
        ts = nowTs;

        const gain = variance / (variance + acc * acc);
        lat += gain * (measLat - lat);
        lng += gain * (measLng - lng);
        variance = (1 - gain) * variance;

        return { lat, lng, stdDevM: Math.sqrt(Math.max(1, variance)) };
      },
    };
  }

  function pointToSegmentMeters(pt, a, b) {
    const refLatRad = ((a.lat + b.lat) * 0.5 * Math.PI) / 180;
    const mPerDegLat = 111320;
    const mPerDegLng = 111320 * Math.cos(refLatRad);

    const bx = (b.lng - a.lng) * mPerDegLng;
    const by = (b.lat - a.lat) * mPerDegLat;
    const px = (pt.lng - a.lng) * mPerDegLng;
    const py = (pt.lat - a.lat) * mPerDegLat;

    const lenSq = bx * bx + by * by;
    const t = lenSq > 0 ? Math.max(0, Math.min(1, (px * bx + py * by) / lenSq)) : 0;
    const projX = t * bx;
    const projY = t * by;
    return Math.hypot(px - projX, py - projY);
  }

  function isBoomerangSpike(a, b, c) {
    const dtAcMs = Math.max(0, (c.ts || 0) - (a.ts || 0));
    if (dtAcMs > 12000) return false; // Preserve genuine slow U-turns

    const refLatRad = (b.lat * Math.PI) / 180;
    const mPerDegLat = 111320;
    const mPerDegLng = 111320 * Math.cos(refLatRad);

    const bax = (a.lng - b.lng) * mPerDegLng;
    const bay = (a.lat - b.lat) * mPerDegLat;
    const bcx = (c.lng - b.lng) * mPerDegLng;
    const bcy = (c.lat - b.lat) * mPerDegLat;

    const abM = Math.hypot(bax, bay);
    const bcM = Math.hypot(bcx, bcy);
    if (abM < 12 || bcM < 12) return false;

    const acM = Math.hypot((c.lng - a.lng) * mPerDegLng, (c.lat - a.lat) * mPerDegLat);
    const detourRatio = (abM + bcM) / Math.max(1, acM);
    const cosAngle = (bax * bcx + bay * bcy) / (abM * bcM); // > 0.55 => interior angle < 56.6 deg
    const perpM = pointToSegmentMeters(b, a, c);

    return detourRatio > 1.65 && cosAngle > 0.55 && perpM >= 12;
  }

  function scrubTrailingSpike(state) {
    if (!state || state.points.length < 3) return false;
    let scrubbed = false;
    while (state.points.length >= 3) {
      const n = state.points.length;
      const a = state.points[n - 3];
      const b = state.points[n - 2];
      const c = state.points[n - 1];
      if (!isBoomerangSpike(a, b, c)) break;

      const oldDistKm = haversineKm(a.lat, a.lng, b.lat, b.lng) + haversineKm(b.lat, b.lng, c.lat, c.lng);
      const directDistKm = haversineKm(a.lat, a.lng, c.lat, c.lng);
      state.points.splice(n - 2, 1);
      state.distanceKm = Math.max(0, state.distanceKm - (oldDistKm - directDistKm));
      scrubbed = true;
    }
    return scrubbed;
  }

  function isMultiPointFalseDetour(points, startIdx, endIdx) {
    const a = points[startIdx];
    const c = points[endIdx];
    const dtMs = Math.max(0, (c.ts || 0) - (a.ts || 0));
    if (dtMs > 45000) return null; // Only scrub brief background drift loops (< 45s)

    let pathDistKm = 0;
    let maxPerpM = 0;
    for (let i = startIdx + 1; i <= endIdx; i += 1) {
      pathDistKm += haversineKm(points[i - 1].lat, points[i - 1].lng, points[i].lat, points[i].lng);
      if (i < endIdx) {
        const perpM = pointToSegmentMeters(points[i], a, c);
        if (perpM > maxPerpM) maxPerpM = perpM;
      }
    }

    const pathDistM = pathDistKm * 1000;
    if (pathDistM < 45 || pathDistM > 800 || maxPerpM < 18) return null;

    const directDistKm = haversineKm(a.lat, a.lng, c.lat, c.lng);
    const directDistM = directDistKm * 1000;
    const detourRatio = pathDistM / Math.max(1, directDistM);
    if (detourRatio < 1.85) return null;

    // Confirm this is a false side-road/U-turn excursion while staying on the main road:
    // Either it loops right back to the same spot quickly, OR the approach before `a` and `a->c` stay aligned forward.
    const isQuickSelfLoop = directDistM < 25 && pathDistM >= 55 && dtMs <= 25000;
    let isMainRoadContinuation = false;
    if (startIdx > 0 && directDistM >= 15) {
      const prev = points[startIdx - 1];
      const refLatRad = (a.lat * Math.PI) / 180;
      const mPerDegLat = 111320;
      const mPerDegLng = 111320 * Math.cos(refLatRad);
      const v1x = (a.lng - prev.lng) * mPerDegLng;
      const v1y = (a.lat - prev.lat) * mPerDegLat;
      const v2x = (c.lng - a.lng) * mPerDegLng;
      const v2y = (c.lat - a.lat) * mPerDegLat;
      const len1 = Math.hypot(v1x, v1y);
      const len2 = Math.hypot(v2x, v2y);
      if (len1 >= 8 && len2 >= 15) {
        const cosForward = (v1x * v2x + v1y * v2y) / (len1 * len2);
        // cosForward > 0.35 (~<70 deg): vehicle continued forward along the main road
        if (cosForward > 0.35) {
          isMainRoadContinuation = true;
        }
      }
    }

    if (!isQuickSelfLoop && !isMainRoadContinuation) return null;
    return { pathDistKm, directDistKm };
  }

  function scrubTrailingDetourLoop(state) {
    if (!state || state.points.length < 4) return false;
    let scrubbed = false;
    let found = true;
    while (found && state.points.length >= 4) {
      found = false;
      const endIdx = state.points.length - 1;
      const maxSpan = Math.min(7, endIdx);
      for (let span = 3; span <= maxSpan; span += 1) {
        const startIdx = endIdx - span;
        const match = isMultiPointFalseDetour(state.points, startIdx, endIdx);
        if (match) {
          state.points.splice(startIdx + 1, span - 1);
          state.distanceKm = Math.max(0, state.distanceKm - (match.pathDistKm - match.directDistKm));
          scrubbed = true;
          found = true;
          break;
        }
      }
    }
    return scrubbed;
  }

  function scrubRouteSpikes(points) {
    if (!Array.isArray(points) || points.length < 3) return points;
    const cleaned = points.slice();
    for (let pass = 0; pass < 3; pass += 1) {
      let removedAny = false;
      for (let i = 1; i < cleaned.length - 1; i += 1) {
        if (isBoomerangSpike(cleaned[i - 1], cleaned[i], cleaned[i + 1])) {
          cleaned.splice(i, 1);
          i -= 1;
          removedAny = true;
        }
      }
      for (let endIdx = 3; endIdx < cleaned.length; endIdx += 1) {
        const maxSpan = Math.min(7, endIdx);
        for (let span = 3; span <= maxSpan; span += 1) {
          const startIdx = endIdx - span;
          if (isMultiPointFalseDetour(cleaned, startIdx, endIdx)) {
            cleaned.splice(startIdx + 1, span - 1);
            endIdx = Math.max(2, startIdx + 2);
            removedAny = true;
            break;
          }
        }
      }
      if (!removedAny) break;
    }
    return cleaned;
  }

  function rdpSimplifyPoints(points, epsilonM) {
    if (points.length <= 2) return points;
    const keep = new Uint8Array(points.length);
    keep[0] = 1;
    keep[points.length - 1] = 1;

    const stack = [[0, points.length - 1]];
    while (stack.length > 0) {
      const [startIdx, endIdx] = stack.pop();
      let maxDist = 0;
      let splitIdx = -1;
      const a = points[startIdx];
      const b = points[endIdx];
      for (let i = startIdx + 1; i < endIdx; i += 1) {
        const d = pointToSegmentMeters(points[i], a, b);
        if (d > maxDist) {
          maxDist = d;
          splitIdx = i;
        }
      }
      if (maxDist > epsilonM && splitIdx !== -1) {
        keep[splitIdx] = 1;
        stack.push([startIdx, splitIdx], [splitIdx, endIdx]);
      }
    }

    const out = [];
    for (let i = 0; i < points.length; i += 1) {
      if (keep[i]) out.push(points[i]);
    }
    return out;
  }

  function handlePosition(position) {
    if (!trackingState) return;
    const vehicle = trackingState.vehicle || "raize";
    const mapState = trackerMaps[vehicle];
    const coords = position.coords || {};
    const rawLat = coords.latitude;
    const rawLng = coords.longitude;
    const accuracy = Number.isFinite(coords.accuracy) && coords.accuracy > 0 ? coords.accuracy : 25;
    const rawSpeedMps =
      typeof coords.speed === "number" && Number.isFinite(coords.speed) && coords.speed >= 0
        ? coords.speed
        : null;
    const speedAccMps =
      typeof coords.speedAccuracy === "number" && Number.isFinite(coords.speedAccuracy)
        ? coords.speedAccuracy
        : null;
    const provider = typeof position.provider === "string" ? position.provider : null;
    const elapsedMs = typeof position.elapsedMs === "number" ? position.elapsedMs : null;
    const ts = position.timestamp || Date.now();

    // Layer 1: Sanity, provider, monotonic timestamp & accuracy gates
    if (!Number.isFinite(rawLat) || !Number.isFinite(rawLng) || (rawLat === 0 && rawLng === 0)) {
      return;
    }
    if (provider && provider !== "gps" && provider !== "fused") {
      return;
    }
    if (elapsedMs !== null) {
      if (trackingState.lastElapsedMs !== null && elapsedMs <= trackingState.lastElapsedMs) {
        return;
      }
    }
    if (trackingState.lastAcceptedFix && ts <= trackingState.lastAcceptedFix.ts) {
      return;
    }

    const timeSinceLastMs = trackingState.lastAcceptedFix
      ? Math.max(0, ts - trackingState.lastAcceptedFix.ts)
      : 0;
    const maxAllowedAcc =
      trackingState.points.length === 0
        ? MAX_INITIAL_ACCURACY_M
        : timeSinceLastMs > 15000
        ? MAX_RELAXED_ACCURACY_M
        : MAX_ACCEPTABLE_ACCURACY_M;

    lastKnownLocation = { lat: rawLat, lng: rawLng, accuracy, ts };

    if (accuracy > maxAllowedAcc) {
      return;
    }

    // First fix initialization
    if (trackingState.points.length === 0) {
      if (!trackingState.kalman) trackingState.kalman = createGpsKalmanFilter();
      const filtered = trackingState.kalman.process(
        rawLat,
        rawLng,
        accuracy,
        ts,
        rawSpeedMps || 0
      );
      const initialSpeedKmh = rawSpeedMps !== null ? rawSpeedMps * 3.6 : 0;
      const cleanSpeedKmh = initialSpeedKmh < SPEED_DEADBAND_KMH ? 0 : initialSpeedKmh;
      trackingState.smoothedSpeedKmh = cleanSpeedKmh;
      trackingState.currentSpeedKmh = cleanSpeedKmh;
      trackingState.maxSpeedKmh = Math.max(trackingState.maxSpeedKmh, cleanSpeedKmh);
      trackingState.lastSpeedAt = Date.now();
      trackingState.lastElapsedMs = elapsedMs;
      trackingState.lastAcceptedFix = {
        lat: rawLat,
        lng: rawLng,
        ts,
        speedMps: rawSpeedMps || 0,
        accuracy,
      };
      trackingState.points.push({ lat: filtered.lat, lng: filtered.lng, ts });
      trackingState.dwellAnchor = { lat: filtered.lat, lng: filtered.lng, ts, recorded: false };
      ensureLiveMap(filtered.lat, filtered.lng, vehicle);
      createOrUpdateLiveMarkers(trackingState.points, vehicle, accuracy);
      updateTrackerMetrics();
      saveActiveTrackingState();
      return;
    }

    // Layer 2: Kinematic outlier & teleportation rejection
    const maxPlausibleSpeedKmh = vehicle === "scooter" ? 85 : 160;
    const prevFix = trackingState.lastAcceptedFix || {
      lat: trackingState.points[trackingState.points.length - 1].lat,
      lng: trackingState.points[trackingState.points.length - 1].lng,
      ts: trackingState.points[trackingState.points.length - 1].ts || ts,
      speedMps: (trackingState.currentSpeedKmh || 0) / 3.6,
      accuracy: 15,
    };
    const dtSec = Math.max(0.2, (ts - prevFix.ts) / 1000);
    const rawStepM = haversineKm(prevFix.lat, prevFix.lng, rawLat, rawLng) * 1000;
    const impliedSpeedMps = rawStepM / dtSec;
    const impliedSpeedKmh = impliedSpeedMps * 3.6;

    const hasReliableDoppler =
      rawSpeedMps !== null && (speedAccMps === null || speedAccMps <= 2.5);
    const isImpossibleSpeed = dtSec < 15 && impliedSpeedKmh > maxPlausibleSpeedKmh;
    const maxAccelSpeedMps =
      Math.max(prevFix.speedMps || 0, rawSpeedMps || 0) +
      MAX_PLAUSIBLE_ACCEL_MPS2 * dtSec +
      Math.max(6.0, (accuracy + (prevFix.accuracy || 10)) / Math.max(1, dtSec));
    const isImpossibleAccel = dtSec <= 5 && rawStepM > 22 && impliedSpeedMps > maxAccelSpeedMps;
    const isStationaryMultipathJump =
      hasReliableDoppler &&
      rawSpeedMps < 1.0 &&
      dtSec <= 4.5 &&
      rawStepM > Math.max(18, accuracy * 1.4);

    if (isImpossibleSpeed || isImpossibleAccel || isStationaryMultipathJump) {
      // Allow re-anchor only if 3 consecutive fixes agree on the new location (e.g. tunnel exit)
      const pending = trackingState.pendingReanchorFix;
      if (pending && haversineKm(pending.lat, pending.lng, rawLat, rawLng) * 1000 < 35) {
        trackingState.consecutiveRejects = (trackingState.consecutiveRejects || 0) + 1;
      } else {
        trackingState.consecutiveRejects = 1;
      }
      trackingState.pendingReanchorFix = { lat: rawLat, lng: rawLng, ts };

      if (trackingState.consecutiveRejects < 3) {
        return;
      }
      // Genuine location shift confirmed by 3 consecutive agreeing fixes -> reset Kalman
      if (trackingState.kalman) trackingState.kalman.reset();
    }

    trackingState.consecutiveRejects = 0;
    trackingState.pendingReanchorFix = null;
    if (elapsedMs !== null) trackingState.lastElapsedMs = elapsedMs;

    // Layer 3: Accuracy-weighted 2D Kalman filter
    if (!trackingState.kalman) trackingState.kalman = createGpsKalmanFilter();
    const filterSpeedHintMps = hasReliableDoppler
      ? rawSpeedMps
      : Math.min(impliedSpeedMps, maxPlausibleSpeedKmh / 3.6);
    const filtered = trackingState.kalman.process(
      rawLat,
      rawLng,
      accuracy,
      ts,
      filterSpeedHintMps
    );
    const lat = filtered.lat;
    const lng = filtered.lng;

    const lastPt = trackingState.points[trackingState.points.length - 1];
    const stepKm = haversineKm(lastPt.lat, lastPt.lng, lat, lng);
    const stepM = stepKm * 1000;
    const dtMs = Math.max(0, ts - (lastPt.ts || ts));

    // Layer 4: Smooth Doppler speedometer with stationary deadband (like KTW Speedometer)
    let measuredSpeedKmh = null;
    if (hasReliableDoppler) {
      measuredSpeedKmh = Math.min(maxPlausibleSpeedKmh, rawSpeedMps * 3.6);
    } else if (stepM >= Math.max(8, accuracy * 0.75) && dtMs >= 1000) {
      measuredSpeedKmh = Math.min(maxPlausibleSpeedKmh, stepKm / (dtMs / 3600000));
    }

    if (measuredSpeedKmh !== null) {
      if (measuredSpeedKmh < SPEED_DEADBAND_KMH) {
        trackingState.smoothedSpeedKmh = 0;
        trackingState.currentSpeedKmh = 0;
      } else {
        const prevSmoothed = Number.isFinite(trackingState.smoothedSpeedKmh)
          ? trackingState.smoothedSpeedKmh
          : measuredSpeedKmh;
        const nextSmoothed =
          prevSmoothed === 0
            ? measuredSpeedKmh
            : prevSmoothed + SPEED_EMA_ALPHA * (measuredSpeedKmh - prevSmoothed);
        trackingState.smoothedSpeedKmh = nextSmoothed;
        trackingState.currentSpeedKmh = nextSmoothed < SPEED_DEADBAND_KMH ? 0 : nextSmoothed;
        if (accuracy <= MAX_ACCEPTABLE_ACCURACY_M) {
          trackingState.maxSpeedKmh = Math.max(
            trackingState.maxSpeedKmh,
            trackingState.currentSpeedKmh
          );
        }
      }
      trackingState.lastSpeedAt = Date.now();
    }

    trackingState.lastAcceptedFix = {
      lat: rawLat,
      lng: rawLng,
      ts,
      speedMps: (trackingState.currentSpeedKmh || 0) / 3.6,
      accuracy,
    };

    // Layer 5: Stationary drift deadband + adaptive step threshold + real-time V-spike scrubber
    const isMoving =
      (hasReliableDoppler && rawSpeedMps >= 0.7) ||
      stepM >= Math.max(14, accuracy * 1.15);
    const adaptiveMinStepM = isMoving
      ? Math.max(MIN_STEP_KM * 1000, Math.min(12, accuracy * 0.6))
      : Math.max(18, accuracy * 1.4);

    if (stepM >= adaptiveMinStepM) {
      const newPt = { lat, lng, ts };
      trackingState.distanceKm += stepKm;
      trackingState.points.push(newPt);

      // Immediately scrub any 1-point boomerang spike or multi-point false detour loop and refund fake distance
      scrubTrailingSpike(trackingState);
      scrubTrailingDetourLoop(trackingState);

      createOrUpdateLiveMarkers(trackingState.points, vehicle, accuracy);

      if (mapState.map && mapState.autoFollow) {
        mapState.map.panTo([lat, lng], { animate: true });
      }

      // If there was a background app-switch gap, snap that straight jump onto actual roads
      if (stepKm >= GAP_SNAP_MIN_KM && dtMs >= GAP_SNAP_MIN_MS) {
        snapGapSegmentToRoad(lastPt, newPt, stepKm);
      }

      saveActiveTrackingState();
    } else {
      // Keep live blue dot & accuracy ring fresh even when stopped at a red light
      updateCurrentLocationVisuals(lat, lng, accuracy, vehicle);
    }

    const anchor = trackingState.dwellAnchor;
    if (anchor) {
      const distFromAnchor = haversineKm(anchor.lat, anchor.lng, lat, lng);
      if (distFromAnchor > STOP_RADIUS_KM) {
        trackingState.dwellAnchor = { lat, lng, ts, recorded: false, stopIndex: null };
      } else {
        const dwellMs = ts - anchor.ts;
        if (!anchor.recorded && dwellMs > STOP_DWELL_MS && Math.round(dwellMs / 60000) > 10) {
          anchor.recorded = true;
          anchor.stopIndex = trackingState.stops.length;
          trackingState.stops.push({
            lat: anchor.lat,
            lng: anchor.lng,
            ts: anchor.ts,
            endedTs: ts,
            durationMs: dwellMs,
          });
          saveActiveTrackingState();
        } else if (anchor.recorded && anchor.stopIndex !== null && trackingState.stops[anchor.stopIndex]) {
          trackingState.stops[anchor.stopIndex].endedTs = ts;
          trackingState.stops[anchor.stopIndex].durationMs = dwellMs;
          saveActiveTrackingState();
        }
      }
    }

    updateTrackerMetrics();
  }

  function handleGeoError(err) {
    const vehicle = trackingState?.vehicle || "raize";
    if (err.code === 1) {
      setTrackerNotice(
        "Location permission was denied. Allow location access (and serve over HTTPS on mobile) to track your route.",
        true,
        vehicle
      );
    } else if (err.code === 2) {
      setTrackerNotice("GPS signal unavailable right now. Waiting for a location fix...", true, vehicle);
    } else {
      setTrackerNotice("Location request timed out. Still listening for GPS...", true, vehicle);
    }
  }

  function downsamplePoints(points) {
    if (!Array.isArray(points) || points.length <= 2) return points;
    const scrubbed = scrubRouteSpikes(points);
    // Use Ramer-Douglas-Peucker to preserve road curves cleanly while removing micro-jitter
    let epsilonM = 2.0;
    let simplified = rdpSimplifyPoints(scrubbed, epsilonM);
    while (simplified.length > MAX_STORED_POINTS && epsilonM < 25) {
      epsilonM *= 1.5;
      simplified = rdpSimplifyPoints(scrubbed, epsilonM);
    }
    return simplified;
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

  function formatStopDuration(ms) {
    const totalMinutes = Math.max(1, Math.round(ms / 60000));
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    if (hours === 0) {
      return `${mins} ${mins === 1 ? "min" : "mins"}`;
    }
    const hrPart = `${hours} ${hours === 1 ? "hour" : "hours"}`;
    if (mins === 0) return hrPart;
    const minPart = `${mins} ${mins === 1 ? "min" : "mins"}`;
    return `${hrPart} and ${minPart}`;
  }

  async function buildPlacesList(points, stops) {
    if (points.length === 0) return [];
    const candidates = [];
    const first = points[0];
    const last = points[points.length - 1];

    candidates.push({ type: "start", lat: first.lat, lng: first.lng, ts: first.ts });
    for (const stop of stops) {
      if (stop.durationMs && Math.round(stop.durationMs / 60000) <= 10) continue;
      candidates.push({
        type: "stop",
        lat: stop.lat,
        lng: stop.lng,
        ts: stop.ts,
        endedTs: stop.endedTs,
        durationMs: stop.durationMs,
      });
    }
    if (points.length > 1) {
      candidates.push({ type: "end", lat: last.lat, lng: last.lng, ts: last.ts });
    }

    const places = [];
    for (let i = 0; i < candidates.length; i += 1) {
      const item = candidates[i];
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
        endedTs: item.endedTs,
        durationMs: item.durationMs,
      });
    }
    return places;
  }

  async function stopTracking(vehicle = "raize") {
    if (!trackingState || trackingState.vehicle !== vehicle) return;
    const ui = getTrackerUi(vehicle);
    const finished = trackingState;
    trackingState = null;

    if (finished.watchId !== null) {
      navigator.geolocation.clearWatch(finished.watchId);
    }
    await stopNativeBackgroundGps(finished);
    if (finished.timerId !== null) {
      window.clearInterval(finished.timerId);
    }
    await releaseWakeLock(finished.wakeLock);
    clearActiveTrackingState();

    ui.stopBtn.disabled = true;
    ui.fsStopBtn.disabled = true;

    if (finished.points.length === 0) {
      setTrackingButtons(false, vehicle);
      setTrackerStatus("idle", vehicle);
      setTrackerNotice("Stopped before a GPS position was captured.", true, vehicle);
      return;
    }

    setTrackerStatus("resolving", vehicle);
    setTrackerNotice(
      vehicle === "scooter"
        ? "Resolving place names and saving ride to Scooter History..."
        : "Resolving place names and saving route to Drive History...",
      false,
      vehicle
    );

    // Finalize any active dwell stop up to the moment Stop was pressed
    const stopNowTs = Date.now();
    if (finished.dwellAnchor) {
      const dwellMs = stopNowTs - finished.dwellAnchor.ts;
      if (
        !finished.dwellAnchor.recorded &&
        dwellMs > STOP_DWELL_MS &&
        Math.round(dwellMs / 60000) > 10
      ) {
        finished.dwellAnchor.recorded = true;
        finished.stops.push({
          lat: finished.dwellAnchor.lat,
          lng: finished.dwellAnchor.lng,
          ts: finished.dwellAnchor.ts,
          endedTs: stopNowTs,
          durationMs: dwellMs,
        });
      } else if (
        finished.dwellAnchor.recorded &&
        finished.dwellAnchor.stopIndex !== null &&
        finished.stops[finished.dwellAnchor.stopIndex]
      ) {
        finished.stops[finished.dwellAnchor.stopIndex].endedTs = stopNowTs;
        finished.stops[finished.dwellAnchor.stopIndex].durationMs = dwellMs;
      }
    }

    const places = await buildPlacesList(finished.points, finished.stops);
    const storedPoints = downsamplePoints(finished.points).map((p) => [
      Number(p.lat.toFixed(6)),
      Number(p.lng.toFixed(6)),
    ]);

    const durationMs = Math.max(1000, Date.now() - finished.startedAt);
    const distanceKm = Number(Math.max(finished.distanceKm, 0.01).toFixed(2));
    const avgSpeedKmh = Number((finished.distanceKm / (durationMs / 3600000)).toFixed(1));
    const maxSpeedKmh = Number((finished.maxSpeedKmh || 0).toFixed(1));

    if (vehicle === "scooter") {
      const mode = SCOOTER_MODES[scooterRideModeSelect.value]
        ? scooterRideModeSelect.value
        : scooterMode;
      const rateVal = Number.parseFloat(scooterRideKwhRateInput.value);
      const kwhRate = Number.isFinite(rateVal) && rateVal > 0 ? rateVal : scooterKwhRate;
      const rawBatt = scooterRideBattUsedInput.value.trim();
      const manualBatt = rawBatt === "" ? null : Number.parseFloat(rawBatt);
      const rideCalc = computeScooterRideCosts(distanceKm, mode, kwhRate, manualBatt);

      const rideRecord = {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        date: finished.startDate,
        time: finished.startTime,
        distanceKm,
        distanceSource: "app_gps",
        mode,
        kwhRate,
        batteryUsedPct: rideCalc.batteryUsedPct,
        batteryIsActual: rideCalc.batteryIsActual,
        elecCost: rideCalc.elecCost,
        costPerKm: rideCalc.costPerKm,
        avgSpeedKmh,
        maxSpeedKmh,
        note: scooterRideNoteInput.value.trim(),
        route: {
          points: storedPoints,
          places,
          durationMs,
          gpsDistanceKm: distanceKm,
        },
      };

      scooterRides.push(rideRecord);
      saveScooterRides();
      renderScooterRidesAll();
      cloudUpsertScooterRide(rideRecord);

      setTrackingButtons(false, "scooter");
      setTrackerStatus("idle", "scooter");
      setTrackerNotice(
        `Saved using App GPS distance (${distanceKm.toFixed(2)} km) — scooter dashboard odometer ignored.`,
        false,
        "scooter"
      );
      showToast(`PrismZ1 ride saved (${distanceKm.toFixed(2)} km App GPS)`);
      return;
    }

    const liveTitle = liveTripTitleInput ? liveTripTitleInput.value.trim() : "";
    const liveAvgKmlRaw = liveAvgKmlInput ? liveAvgKmlInput.value.trim() : "";
    const liveDistRaw = liveDistanceKmInput ? liveDistanceKmInput.value.trim() : "";

    const avgKmlVal =
      liveAvgKmlRaw !== ""
        ? Number.parseFloat(liveAvgKmlRaw)
        : Number.parseFloat(avgKmlInput.value);
    const parsedLiveDist = liveDistRaw !== "" ? Number.parseFloat(liveDistRaw) : NaN;
    const finalDistanceKm =
      Number.isFinite(parsedLiveDist) && parsedLiveDist > 0
        ? Number(parsedLiveDist.toFixed(2))
        : distanceKm;
    const finalNote = liveTitle || noteInput.value.trim();

    const rawPrice = priceInput.value.trim();
    const fuelPrice = rawPrice === "" ? 0 : Number.parseFloat(rawPrice);
    const rawRate = Number.parseFloat(maintRateInput.value);
    const maintRate = Number.isFinite(rawRate) && rawRate >= 0 ? rawRate : 0;

    const costs = computeOperatingCosts(finalDistanceKm, avgKmlVal, fuelPrice, maintRate);

    const tripRecord = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      date: finished.startDate,
      time: finished.startTime,
      avgKml: costs.litersUsed !== null ? avgKmlVal : null,
      distanceKm: finalDistanceKm,
      litersUsed: costs.litersUsed,
      fuelPrice: Number.isFinite(fuelPrice) && fuelPrice > 0 ? fuelPrice : 0,
      cost: costs.gasCost,
      gasPerKm: costs.gasPerKm,
      maintRate: costs.maintRate,
      maintCost: costs.maintCost,
      totalCost: costs.totalCost,
      allInPerKm: costs.allInPerKm,
      avgSpeedKmh,
      maxSpeedKmh,
      note: finalNote,
      route: {
        points: storedPoints,
        places,
        durationMs,
        gpsDistanceKm: distanceKm,
      },
    };

    const existingMatch = findMatchingDuplicateTrip(trips, tripRecord);
    if (existingMatch) {
      const { merged } = mergeDuplicateTripPair(tripRecord, existingMatch);
      trips = trips.map((item) => (item.id === existingMatch.id ? merged : item));
      saveTrips();
      renderAll();
      cloudUpsertTrip(merged);
    } else {
      trips.push(tripRecord);
      saveTrips();
      renderAll();
      cloudUpsertTrip(tripRecord);
    }

    if (liveTripTitleInput) liveTripTitleInput.value = "";
    if (liveAvgKmlInput) liveAvgKmlInput.value = "";
    if (liveDistanceKmInput) liveDistanceKmInput.value = "";

    setTrackingButtons(false, "raize");
    setTrackerStatus("idle", "raize");
    const msg =
      costs.litersUsed !== null
        ? "GPS route and operating costs saved to History!"
        : "GPS route saved to History! Tap 'Add km/L' anytime.";
    setTrackerNotice(msg, false, "raize");
    showToast("GPS route saved to History");
  }

  function renderStats() {
    const totals = trips.reduce(
      (acc, trip) => {
        acc.distance += trip.distanceKm;
        if (trip.litersUsed !== null && Number.isFinite(trip.litersUsed)) {
          acc.fuelDistance += trip.distanceKm;
          acc.liters += trip.litersUsed;
        }
        if (trip.cost !== null && Number.isFinite(trip.cost)) {
          acc.gasCost += trip.cost;
          acc.pricedDistance += trip.distanceKm;
        }
        const tripMaint =
          trip.maintCost !== undefined && trip.maintCost !== null && Number.isFinite(trip.maintCost)
            ? trip.maintCost
            : 0;
        acc.maintCost += tripMaint;
        return acc;
      },
      { distance: 0, fuelDistance: 0, liters: 0, gasCost: 0, pricedDistance: 0, maintCost: 0 }
    );

    const overallAvg = totals.liters > 0 ? totals.fuelDistance / totals.liters : 0;
    const avgGasPerKm = totals.pricedDistance > 0 ? totals.gasCost / totals.pricedDistance : 0;
    const trueOperatingTotal = totals.gasCost + totals.maintCost;
    const allInPerKm = totals.distance > 0 ? trueOperatingTotal / totals.distance : 0;

    statDistanceEl.textContent = `${formatNumber(totals.distance, 2)} km`;
    statCountEl.textContent = `${trips.length} trip${trips.length === 1 ? "" : "s"} logged`;
    tabHistoryCountEl.textContent = String(trips.length);

    statLitersEl.textContent = `${formatNumber(totals.liters, 2)} L`;
    statAvgEl.textContent = `${formatNumber(overallAvg, 1)} km/L overall`;
    statGasCostEl.textContent = formatPeso(totals.gasCost);
    statGasKmEl.textContent = `${formatPeso(avgGasPerKm)} / km`;
    statMaintCostEl.textContent = formatPeso(totals.maintCost);
    statTotalCostEl.textContent = formatPeso(trueOperatingTotal);
    statAllInKmEl.textContent = `All-in: ${formatPeso(allInPerKm)} / km`;

    const totalScooterEst = computeScooterTripEstimate(totals.distance);
    if (totalScooterEst && totals.distance > 0) {
      const refCost = totals.gasCost > 0 ? totals.gasCost : trueOperatingTotal;
      const saved = refCost - totalScooterEst.cost;
      statScooterCompareEl.textContent =
        saved > 0
          ? `If PrismZ1 (${totalScooterEst.modeLabel}): ${formatPeso(totalScooterEst.cost)} · save ${formatPeso(saved)}`
          : `If PrismZ1 (${totalScooterEst.modeLabel}): ${formatPeso(totalScooterEst.cost)}`;
    } else {
      statScooterCompareEl.textContent = "If Scooter: ₱0.00";
    }

    updateSplitBar(totals.gasCost, totals.maintCost, statGasBarEl, statMaintBarEl);
  }

  function formatPlacesSummary(places) {
    if (!Array.isArray(places) || places.length === 0) return "";
    if (places.length === 1) return places[0].name;
    const first = places[0].name;
    const last = places[places.length - 1].name;
    const stopPlaces = places.filter((p) => p.type === "stop");
    if (stopPlaces.length === 1 && stopPlaces[0].durationMs) {
      return `${first} -> (Stopped ${formatStopDuration(stopPlaces[0].durationMs)}) -> ${last}`;
    }
    if (stopPlaces.length > 0) {
      return `${first} -> (${stopPlaces.length} stop${stopPlaces.length > 1 ? "s" : ""}) -> ${last}`;
    }
    return `${first} -> ${last}`;
  }

  function getFilteredTrips() {
    const sorted = sortTripsNewestFirst(trips);
    if (activeFilter === "gps") {
      return sorted.filter((t) => Boolean(t.route?.points?.length));
    }
    if (activeFilter === "pending") {
      return sorted.filter((t) => t.avgKml === null);
    }
    return sorted;
  }

  function getEfficiencyClass(avgKml) {
    if (avgKml === null || !Number.isFinite(avgKml)) return "pending";
    if (avgKml >= 14) return "good";
    if (avgKml >= 10) return "mid";
    return "low";
  }

  function parseTimeToMinutes(timeStr) {
    if (!timeStr || typeof timeStr !== "string") return NaN;
    const [h, m] = timeStr.split(":").map(Number);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return NaN;
    return h * 60 + m;
  }

  function hasTripGpsRoute(trip) {
    return Boolean(trip?.route && Array.isArray(trip.route.points) && trip.route.points.length > 0);
  }

  function areTripsLikelyDuplicate(a, b) {
    if (!a || !b || a.date !== b.date) return false;
    const minA = parseTimeToMinutes(a.time);
    const minB = parseTimeToMinutes(b.time);
    if (!Number.isFinite(minA) || !Number.isFinite(minB)) return false;
    if (Math.abs(minA - minB) > 2) return false;

    const aHasRoute = hasTripGpsRoute(a);
    const bHasRoute = hasTripGpsRoute(b);
    const maxDist = Math.max(Number(a.distanceKm) || 0, Number(b.distanceKm) || 0, 1);
    const distDiff = Math.abs((Number(a.distanceKm) || 0) - (Number(b.distanceKm) || 0));
    const closeDistance = distDiff <= Math.max(1.5, maxDist * 0.25);

    if (aHasRoute !== bHasRoute && closeDistance) return true;
    if (a.time === b.time && closeDistance && (a.avgKml === null || b.avgKml === null)) return true;
    return false;
  }

  function findMatchingDuplicateTrip(list, candidate, excludeId = null) {
    return list.find((item) => item.id !== excludeId && areTripsLikelyDuplicate(item, candidate)) || null;
  }

  function mergeDuplicateTripPair(a, b) {
    const aHasRoute = hasTripGpsRoute(a);
    const bHasRoute = hasTripGpsRoute(b);
    const primary = aHasRoute && !bHasRoute ? a : bHasRoute && !aHasRoute ? b : a;
    const secondary = primary === a ? b : a;

    const distanceKm =
      primary.distanceKm > 0 ? primary.distanceKm : secondary.distanceKm;
    const avgKml =
      primary.avgKml !== null && Number.isFinite(primary.avgKml)
        ? primary.avgKml
        : secondary.avgKml !== null && Number.isFinite(secondary.avgKml)
        ? secondary.avgKml
        : null;
    const fuelPrice =
      primary.fuelPrice > 0 ? primary.fuelPrice : secondary.fuelPrice > 0 ? secondary.fuelPrice : 0;
    const maintRate =
      primary.maintRate !== undefined && primary.maintRate !== null
        ? primary.maintRate
        : secondary.maintRate ?? 0;
    const note =
      (primary.note && primary.note.trim()) || (secondary.note && secondary.note.trim()) || "";
    const costs = computeOperatingCosts(distanceKm, avgKml, fuelPrice, maintRate);

    const merged = {
      ...secondary,
      ...primary,
      id: primary.id,
      date: primary.date,
      time: primary.time,
      avgKml: costs.litersUsed !== null ? avgKml : null,
      distanceKm,
      litersUsed: costs.litersUsed,
      fuelPrice,
      cost: costs.gasCost,
      gasPerKm: costs.gasPerKm,
      maintRate: costs.maintRate,
      maintCost: costs.maintCost,
      totalCost: costs.totalCost,
      allInPerKm: costs.allInPerKm,
      avgSpeedKmh: primary.avgSpeedKmh ?? secondary.avgSpeedKmh ?? null,
      maxSpeedKmh: primary.maxSpeedKmh ?? secondary.maxSpeedKmh ?? null,
      note,
      route: primary.route || secondary.route || undefined,
    };

    return { merged, removedId: secondary.id };
  }

  function dedupeTripsList(list) {
    const result = [];
    const removedIds = [];
    const updatedRecords = [];

    for (const trip of list) {
      const matchIdx = result.findIndex((existing) => areTripsLikelyDuplicate(existing, trip));
      if (matchIdx === -1) {
        result.push(trip);
      } else {
        const { merged, removedId } = mergeDuplicateTripPair(result[matchIdx], trip);
        result[matchIdx] = merged;
        removedIds.push(removedId);
        updatedRecords.push(merged);
      }
    }

    return { trips: result, removedIds, updatedRecords };
  }

  function getTripDisplayTitle(trip, hasRoute, fallbackLabel = "Manual Drive") {
    const cleanNote = (trip.note || "").trim();
    if (cleanNote) return cleanNote;
    if (hasRoute && trip.route?.places?.length >= 2) {
      const first = trip.route.places[0].name;
      const last = trip.route.places[trip.route.places.length - 1].name;
      if (first && last) return `${first} → ${last}`;
    }
    if (hasRoute && trip.route?.places?.length === 1 && trip.route.places[0].name) {
      return trip.route.places[0].name;
    }
    return hasRoute ? "GPS Drive" : fallbackLabel;
  }

  function renderHistory() {
    const hasAnyTrips = trips.length > 0;
    const filtered = getFilteredTrips();
    const hasFilteredTrips = filtered.length > 0;

    exportCsvBtn.disabled = !hasAnyTrips;
    clearAllBtn.disabled = !hasAnyTrips;

    if (!hasAnyTrips) {
      emptyStateEl.querySelector("p").textContent = "No drives logged yet.";
      emptyStateEl.querySelector("span").textContent =
        "Use the live GPS tracker or enter your drive details to record your first Raize trip.";
    } else if (!hasFilteredTrips) {
      emptyStateEl.querySelector("p").textContent = "No matching drives.";
      emptyStateEl.querySelector("span").textContent =
        "Try switching the filter back to All.";
    }

    emptyStateEl.hidden = hasFilteredTrips;
    tableWrapEl.hidden = !hasFilteredTrips;

    tripTbody.replaceChildren();
    if (!hasFilteredTrips) return;

    // Group trips by date so each day has one clean organized section
    const dateGroups = new Map();
    for (const trip of filtered) {
      const key = trip.date || "Unknown";
      if (!dateGroups.has(key)) dateGroups.set(key, []);
      dateGroups.get(key).push(trip);
    }

    for (const [dateKey, dayTrips] of dateGroups.entries()) {
      const dayDist = dayTrips.reduce((sum, t) => sum + (Number(t.distanceKm) || 0), 0);
      const dayCost = dayTrips.reduce((sum, t) => {
        if (t.totalCost !== null && t.totalCost !== undefined && Number.isFinite(t.totalCost)) {
          return sum + t.totalCost;
        }
        if (t.cost !== null && Number.isFinite(t.cost)) {
          return sum + t.cost + (Number(t.maintCost) || 0);
        }
        return sum;
      }, 0);

      const groupTr = document.createElement("tr");
      groupTr.className = "history-date-group-row";
      const groupTd = document.createElement("td");
      groupTd.colSpan = 9;
      const groupBar = document.createElement("div");
      groupBar.className = "history-date-group-bar";

      const groupTitle = document.createElement("span");
      groupTitle.className = "history-date-group-title";
      groupTitle.textContent = formatDisplayDate(dateKey);

      const groupMeta = document.createElement("span");
      groupMeta.className = "history-date-group-meta";
      const countLabel = `${dayTrips.length} trip${dayTrips.length === 1 ? "" : "s"}`;
      const costLabel = dayCost > 0 ? ` · ${formatPeso(dayCost)}` : "";
      groupMeta.textContent = `${countLabel} · ${formatNumber(dayDist, 2)} km${costLabel}`;

      groupBar.append(groupTitle, groupMeta);
      groupTd.append(groupBar);
      groupTr.append(groupTd);
      tripTbody.append(groupTr);

      let tripCardIndex = 0;
      for (const trip of dayTrips) {
        const tr = document.createElement("tr");
        tr.className = tripCardIndex % 2 === 0 ? "trip-row-even" : "trip-row-odd";
        tripCardIndex += 1;
        const hasRoute = hasTripGpsRoute(trip);
        const maintCost =
          trip.maintCost !== undefined && trip.maintCost !== null && Number.isFinite(trip.maintCost)
            ? trip.maintCost
            : null;
        const maintRate =
          trip.maintRate !== undefined && trip.maintRate !== null && Number.isFinite(trip.maintRate)
            ? trip.maintRate
            : null;

        // Title on top, Date & Time underneath, then GPS badge & places
        const tdDate = document.createElement("td");
        const titleText = getTripDisplayTitle(trip, hasRoute, "Manual Drive");
        const titleSpan = document.createElement("span");
        titleSpan.className = "trip-title-main";
        titleSpan.textContent = titleText;

        const dateTimeSpan = document.createElement("span");
        dateTimeSpan.className = "trip-datetime-sub";
        dateTimeSpan.textContent = `${formatDisplayDate(trip.date)} • ${formatDisplayTime(trip.time)}`;

        tdDate.append(titleSpan, dateTimeSpan);

        if (hasRoute) {
          const tagRow = document.createElement("div");
          tagRow.className = "tag-row";
          const gpsBadge = document.createElement("span");
          gpsBadge.className = "gps-tag";
          gpsBadge.textContent = "App GPS";
          tagRow.append(gpsBadge);
          tdDate.append(tagRow);
        }

        if (hasRoute && trip.route.places?.length) {
          const placesSummary = formatPlacesSummary(trip.route.places);
          if (placesSummary && placesSummary !== titleText) {
            const placesSpan = document.createElement("span");
            placesSpan.className = "places-preview";
            placesSpan.textContent = placesSummary;
            tdDate.append(placesSpan);
          }
        }

        // Avg km/L
        const tdAvg = document.createElement("td");
        tdAvg.dataset.label = "Efficiency";
        const effBadge = document.createElement("span");
        effBadge.className = `eff-badge ${getEfficiencyClass(trip.avgKml)}`;
        effBadge.textContent =
          trip.avgKml !== null ? `${formatNumber(trip.avgKml, 1)} km/L` : "Pending";
        tdAvg.append(effBadge);

        // Distance
        const tdDist = document.createElement("td");
        tdDist.dataset.label = "Distance";
        const distMain = document.createElement("span");
        distMain.className = "cell-main";
        distMain.textContent = `${formatNumber(trip.distanceKm, 2)} km`;
        tdDist.append(distMain);
        if (trip.avgSpeedKmh !== undefined && trip.avgSpeedKmh !== null) {
          const spdSub = document.createElement("span");
          spdSub.className = "cell-sub";
          spdSub.textContent = `Avg ${formatNumber(trip.avgSpeedKmh, 1)} km/h`;
          tdDist.append(spdSub);
        }

        // Fuel Used
        const tdFuel = document.createElement("td");
        tdFuel.dataset.label = "Fuel";
        tdFuel.textContent =
          trip.litersUsed !== null ? `${formatNumber(trip.litersUsed, 3)} L` : "—";

        // Gas Cost
        const tdGasCost = document.createElement("td");
        tdGasCost.dataset.label = "Gas Cost";
        if (trip.cost !== null && Number.isFinite(trip.cost)) {
          const main = document.createElement("span");
          main.className = "cell-main";
          main.textContent = formatPeso(trip.cost);
          const gasKm =
            trip.gasPerKm ?? (trip.distanceKm > 0 ? trip.cost / trip.distanceKm : 0);
          const sub = document.createElement("span");
          sub.className = "cell-sub";
          sub.textContent = `${formatPeso(gasKm)}/km`;
          tdGasCost.append(main, sub);
        } else {
          tdGasCost.textContent = "—";
        }

        // Maintenance
        const tdMaint = document.createElement("td");
        tdMaint.dataset.label = "Maintenance";
        if (maintCost !== null) {
          const main = document.createElement("span");
          main.className = "cell-main";
          main.textContent = formatPeso(maintCost);
          const sub = document.createElement("span");
          sub.className = "cell-sub";
          sub.textContent = maintRate !== null ? `${formatPeso(maintRate)}/km` : "";
          tdMaint.append(main, sub);
        } else {
          tdMaint.textContent = "—";
        }

        // Total Operating Cost
        const tdTotal = document.createElement("td");
        tdTotal.dataset.label = "True Total";
        if (trip.cost !== null && Number.isFinite(trip.cost)) {
          const total = trip.totalCost ?? trip.cost + (maintCost ?? 0);
          const allIn =
            trip.allInPerKm ?? (trip.distanceKm > 0 ? total / trip.distanceKm : 0);
          const main = document.createElement("span");
          main.className = "cell-main";
          main.textContent = formatPeso(total);
          const sub = document.createElement("span");
          sub.className = "cell-sub";
          sub.textContent = `${formatPeso(allIn)}/km`;
          tdTotal.append(main, sub);
        } else {
          tdTotal.textContent = "—";
        }

        // Comparison if driven with PrismZ1 Electric Scooter
        const tdScooter = document.createElement("td");
        tdScooter.dataset.label = "If Scooter";
        const scooterEst = computeScooterTripEstimate(trip.distanceKm);
        if (scooterEst) {
          const sMain = document.createElement("span");
          sMain.className = "scooter-cell-main";
          sMain.textContent = formatPeso(scooterEst.cost);
          const sSub = document.createElement("span");
          sSub.className = "scooter-cell-sub";
          if (trip.cost !== null && Number.isFinite(trip.cost)) {
            const saved = trip.cost - scooterEst.cost;
            sSub.textContent =
              saved >= 0
                ? `Save ${formatPeso(saved)}`
                : `${scooterEst.battPctUsed.toFixed(0)}% batt`;
          } else {
            sSub.textContent = `~${scooterEst.battPctUsed.toFixed(0)}% batt`;
          }
          tdScooter.append(sMain, sSub);
        } else {
          tdScooter.textContent = "—";
        }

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

        tr.append(tdDate, tdAvg, tdDist, tdFuel, tdGasCost, tdMaint, tdTotal, tdScooter, tdActions);
        tripTbody.append(tr);
      }
    }
  }

  function renderAll() {
    renderStats();
    renderHistory();
  }

  function openRouteModal(trip, { isScooter = false } = {}) {
    routeModalEl.hidden = false;
    routeModalCard.classList.remove("fullscreen");
    modalExpandBtn.textContent = "Maximize";
    const modalTripTitle = getTripDisplayTitle(trip, true, isScooter ? "PrismZ1 Ride" : "GPS Drive");
    modalTitleEl.textContent = `${isScooter ? "PrismZ1 • " : ""}${modalTripTitle}`;
    const modeOrAvgText = isScooter
      ? (SCOOTER_MODES[trip.mode]?.label || "Speed 1")
      : trip.avgKml !== null
      ? `${formatNumber(trip.avgKml, 1)} km/L`
      : "km/L pending";
    const durText = trip.route?.durationMs ? ` • ${formatDuration(trip.route.durationMs)}` : "";
    const spdText =
      trip.avgSpeedKmh !== undefined && trip.avgSpeedKmh !== null
        ? ` • Avg ${formatNumber(trip.avgSpeedKmh, 1)} km/h`
        : "";
    modalSubtitleEl.textContent = `${formatDisplayDate(trip.date)} • ${formatDisplayTime(trip.time)} • ${formatNumber(trip.distanceKm, 2)} km • ${modeOrAvgText}${durText}${spdText}`;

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
        const stopDurText =
          place.type === "stop" && place.durationMs
            ? formatStopDuration(place.durationMs)
            : "";
        badge.textContent =
          place.type === "start"
            ? "Start"
            : place.type === "end"
            ? "End"
            : stopDurText
            ? `Stop · ${stopDurText}`
            : "Stop";

        const nameSpan = document.createElement("span");
        nameSpan.textContent = stopDurText
          ? `${place.name} (stopped ${stopDurText})`
          : place.name;

        left.append(badge, nameSpan);

        const timeSpan = document.createElement("span");
        timeSpan.className = "place-time";
        if (place.ts && place.endedTs && place.type === "stop") {
          const startClock = new Date(place.ts).toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit",
          });
          const endClock = new Date(place.endedTs).toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit",
          });
          timeSpan.textContent = `${startClock} – ${endClock}`;
        } else {
          timeSpan.textContent = place.ts
            ? new Date(place.ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
            : "";
        }

        li.append(left, timeSpan);
        modalPlacesListEl.append(li);
      }
    }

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

    historyMap = createLeafletMap("history-map", isScooter ? "scooter" : "raize");
    const latLngs = trip.route.points.map(([lat, lng]) => [lat, lng]);
    window.L.polyline(latLngs, {
      color: isScooter ? "#14532d" : "#0f4c81",
      weight: 8,
      opacity: 0.72,
      lineJoin: "round",
      lineCap: "round",
    }).addTo(historyMap);
    const polyline = window.L.polyline(latLngs, {
      color: isScooter ? "#16a34a" : "#1a73e8",
      weight: 4.5,
      opacity: 0.98,
      lineJoin: "round",
      lineCap: "round",
    }).addTo(historyMap);

    for (const place of places) {
      const color =
        place.type === "start" ? "#22c55e" : place.type === "end" ? "#e11d48" : "#38bdf8";
      const stopDurText =
        place.type === "stop" && place.durationMs ? formatStopDuration(place.durationMs) : "";
      const label =
        place.type === "start"
          ? "Start"
          : place.type === "end"
          ? "End"
          : stopDurText
          ? `Stop (${stopDurText})`
          : "Stop";
      window.L.circleMarker([place.lat, place.lng], {
        radius: 7,
        color: "#ffffff",
        weight: 2,
        fillColor: color,
        fillOpacity: 1,
      })
        .bindPopup(`<strong>${escapeHtml(label)}</strong><br>${escapeHtml(place.name)}`)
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
    routeModalCard.classList.remove("fullscreen");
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

  function resetFormToNew({ keepDefaults = true } = {}) {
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
    if (!keepDefaults) {
      priceInput.value = "";
      maintRateInput.value = computeMaintWearRate(maintItems).toFixed(2);
    }
    updatePreview();
  }

  function setManualDriveExpanded(expanded) {
    if (!manualDriveBody || !manualDriveToggleBtn) return;
    const isOpen = Boolean(expanded);
    manualDriveBody.hidden = !isOpen;
    manualDriveToggleBtn.setAttribute("aria-expanded", String(isOpen));
    if (manualDriveCard) manualDriveCard.classList.toggle("expanded", isOpen);
    if (manualDriveTogglePill) {
      manualDriveTogglePill.textContent = isOpen ? "Hide Form ▴" : "Log Manually ▾";
    }
  }

  if (manualDriveToggleBtn && manualDriveBody) {
    manualDriveToggleBtn.addEventListener("click", () => {
      setManualDriveExpanded(manualDriveBody.hidden);
    });
  }

  [liveTripTitleInput, liveAvgKmlInput, liveDistanceKmInput].forEach((inputEl) => {
    if (!inputEl) return;
    inputEl.addEventListener("input", () => {
      if (trackingState && trackingState.vehicle === "raize") {
        saveActiveTrackingState();
      }
    });
  });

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
    maintRateInput.value =
      trip.maintRate !== undefined && trip.maintRate !== null
        ? Number(trip.maintRate).toFixed(2)
        : computeMaintWearRate(maintItems).toFixed(2);
    noteInput.value = trip.note || "";

    submitBtn.textContent = "Update Trip";
    resetBtn.textContent = "Cancel Edit";
    clearError();
    updatePreview();
    setManualDriveExpanded(true);
    setActiveTab("track");
    avgKmlInput.focus();
  }

  function deleteTrip(id) {
    trips = trips.filter((item) => item.id !== id);
    if (editingId === id) {
      resetFormToNew();
    }
    saveTrips();
    renderAll();
    cloudDeleteTrip(id);
    showToast("Trip deleted");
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
      "Avg Speed (km/h)",
      "Max Speed (km/h)",
      "Fuel Used (L)",
      "Gas Price / L",
      "Gas Cost",
      "Gas Cost / km",
      "Maintenance Rate / km",
      "Maintenance Cost",
      "True Operating Cost",
      "All-In Cost / km",
      "If PrismZ1 Scooter",
      "Places Visited",
      "Note",
    ];

    const rows = sortTripsNewestFirst(trips).map((t) => {
      const maintCost = t.maintCost ?? 0;
      const maintRate = t.maintRate ?? 0;
      const gasPerKm =
        t.gasPerKm ?? (t.cost !== null && t.distanceKm > 0 ? t.cost / t.distanceKm : null);
      const totalCost = t.totalCost ?? (t.cost !== null ? t.cost + maintCost : null);
      const allIn =
        t.allInPerKm ?? (totalCost !== null && t.distanceKm > 0 ? totalCost / t.distanceKm : null);
      const scooterEst = computeScooterTripEstimate(t.distanceKm);
      return [
        t.date,
        t.time,
        t.avgKml !== null ? t.avgKml.toFixed(2) : "",
        t.distanceKm.toFixed(2),
        t.avgSpeedKmh !== undefined && t.avgSpeedKmh !== null ? t.avgSpeedKmh.toFixed(1) : "",
        t.maxSpeedKmh !== undefined && t.maxSpeedKmh !== null ? t.maxSpeedKmh.toFixed(1) : "",
        t.litersUsed !== null ? t.litersUsed.toFixed(3) : "",
        t.fuelPrice > 0 ? t.fuelPrice.toFixed(2) : "",
        t.cost !== null ? t.cost.toFixed(2) : "",
        gasPerKm !== null ? gasPerKm.toFixed(2) : "",
        maintRate.toFixed(2),
        maintCost.toFixed(2),
        totalCost !== null ? totalCost.toFixed(2) : "",
        allIn !== null ? allIn.toFixed(2) : "",
        scooterEst ? scooterEst.cost.toFixed(2) : "",
        t.route?.places?.length
          ? t.route.places
              .map((p) =>
                p.type === "stop" && p.durationMs
                  ? `${p.name} (Stopped ${formatStopDuration(p.durationMs)})`
                  : p.name
              )
              .join(" -> ")
          : "",
        t.note || "",
      ];
    });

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
    const rawRate = maintRateInput.value.trim();
    const maintRate = rawRate === "" ? 0 : Number.parseFloat(rawRate);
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
      showError("Gas price must be 0 or greater.");
      priceInput.focus();
      return;
    }

    if (!Number.isFinite(maintRate) || maintRate < 0) {
      showError("Maintenance rate must be 0 or greater.");
      maintRateInput.focus();
      return;
    }

    const wasEditing = Boolean(editingId);
    const existingTrip = wasEditing ? trips.find((item) => item.id === editingId) : null;
    const costs = computeOperatingCosts(distanceKm, avgKml, fuelPrice, maintRate);
    const tripRecord = {
      id: editingId || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
      date,
      time,
      avgKml,
      distanceKm,
      litersUsed: costs.litersUsed,
      fuelPrice,
      cost: costs.gasCost,
      gasPerKm: costs.gasPerKm,
      maintRate: costs.maintRate,
      maintCost: costs.maintCost,
      totalCost: costs.totalCost,
      allInPerKm: costs.allInPerKm,
      avgSpeedKmh: existingTrip?.avgSpeedKmh ?? null,
      maxSpeedKmh: existingTrip?.maxSpeedKmh ?? null,
      note,
      route: attachedRoute || undefined,
    };

    let savedRecord = tripRecord;
    let mergedIntoExisting = false;

    if (wasEditing) {
      trips = trips.map((item) => (item.id === editingId ? tripRecord : item));
    } else {
      const existingMatch = findMatchingDuplicateTrip(trips, tripRecord);
      if (existingMatch) {
        const mergedRoute = attachedRoute || existingMatch.route || undefined;
        const mergedDist =
          hasTripGpsRoute(existingMatch) && existingMatch.distanceKm > 0
            ? existingMatch.distanceKm
            : distanceKm;
        const mergedCosts = computeOperatingCosts(mergedDist, avgKml, fuelPrice, maintRate);
        savedRecord = {
          ...existingMatch,
          date,
          time,
          avgKml,
          distanceKm: mergedDist,
          litersUsed: mergedCosts.litersUsed,
          fuelPrice,
          cost: mergedCosts.gasCost,
          gasPerKm: mergedCosts.gasPerKm,
          maintRate: mergedCosts.maintRate,
          maintCost: mergedCosts.maintCost,
          totalCost: mergedCosts.totalCost,
          allInPerKm: mergedCosts.allInPerKm,
          avgSpeedKmh: existingMatch.avgSpeedKmh ?? null,
          maxSpeedKmh: existingMatch.maxSpeedKmh ?? null,
          note: note || existingMatch.note || "",
          route: mergedRoute,
        };
        trips = trips.map((item) => (item.id === existingMatch.id ? savedRecord : item));
        mergedIntoExisting = true;
      } else {
        trips.push(tripRecord);
      }
    }

    try {
      if (rawPrice !== "") localStorage.setItem(LAST_PRICE_KEY, rawPrice);
      localStorage.setItem(LAST_MAINT_RATE_KEY, maintRate.toFixed(2));
    } catch {
      // Ignore storage write failures
    }

    saveTrips();
    renderAll();
    cloudUpsertTrip(savedRecord);
    scheduleSettingsSync();
    resetFormToNew({ keepDefaults: true });
    showToast(
      wasEditing
        ? "Trip updated"
        : mergedIntoExisting
        ? "Merged into existing GPS trip"
        : "Trip saved to History"
    );
  });

  [avgKmlInput, distanceInput, priceInput, maintRateInput].forEach((inputEl) => {
    inputEl.addEventListener("input", () => {
      clearError();
      if (inputEl === maintRateInput) {
        try {
          const val = Number.parseFloat(maintRateInput.value);
          if (Number.isFinite(val) && val >= 0) {
            localStorage.setItem(LAST_MAINT_RATE_KEY, val.toFixed(2));
          }
        } catch {
          // Ignore storage write failures
        }
        scheduleSettingsSync();
      }
      updatePreview();
    });
  });

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      setActiveTab(btn.dataset.tab);
    });
  });

  headerWearBtn.addEventListener("click", () => {
    if (window.matchMedia("(max-width: 1020px)").matches) {
      setActiveTab("maint");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      const isCollapsed = maintBodyEl.classList.contains("collapsed");
      setMaintExpanded(isCollapsed);
      if (isCollapsed) {
        maintSectionEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
  });

  maintToggleBtn.addEventListener("click", () => {
    const isCollapsed = maintBodyEl.classList.contains("collapsed");
    setMaintExpanded(isCollapsed);
  });

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeFilter = btn.dataset.filter;
      filterButtons.forEach((b) => b.classList.toggle("active", b === btn));
      renderHistory();
    });
  });

  maintVehicleButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextVehicle = btn.dataset.maintVehicle === "veloz" ? "veloz" : "raize";
      activeMaintVehicle = nextVehicle;
      try {
        localStorage.setItem(ACTIVE_MAINT_VEHICLE_KEY, activeMaintVehicle);
      } catch {
        // Ignore storage write failures
      }
      renderMaintTable();
      if (maintBodyEl.classList.contains("collapsed") && !window.matchMedia("(max-width: 1020px)").matches) {
        setMaintExpanded(true);
      }
    });
  });

  if (applyMaintRateBtn) {
    applyMaintRateBtn.addEventListener("click", () => {
      const rate = computeMaintWearRate(getActiveMaintItems());
      maintRateInput.value = rate.toFixed(2);
      try {
        localStorage.setItem(LAST_MAINT_RATE_KEY, maintRateInput.value);
      } catch {
        // Ignore storage write failures
      }
      syncHeaderWearRate();
      updatePreview();
      scheduleSettingsSync();
      showToast(`Applied ${getMaintVehicleName()} wear rate (${formatPeso(rate)}/km)`);
    });
  }

  resetMaintBtn.addEventListener("click", () => {
    if (activeMaintVehicle === "veloz") {
      velozMaintItems = DEFAULT_VELOZ_MAINT_ITEMS.map((item) => ({ ...item }));
      renderMaintTable();
      syncWearRateFromTable();
      const rate = computeMaintWearRate(velozMaintItems);
      showToast(`Toyota Veloz defaults restored (${formatPeso(rate)}/km)`);
    } else {
      maintItems = DEFAULT_MAINT_ITEMS.map((item) => ({ ...item }));
      renderMaintTable();
      syncWearRateFromTable();
      const rate = computeMaintWearRate(maintItems);
      showToast(`Toyota Raize defaults restored (${formatPeso(rate)}/km)`);
    }
  });

  function toggleLiveMapFullscreen(forceState, vehicle = "raize") {
    const ui = getTrackerUi(vehicle);
    const mapState = trackerMaps[vehicle];
    const next =
      typeof forceState === "boolean"
        ? forceState
        : !ui.shell.classList.contains("fullscreen");
    ui.shell.classList.toggle("fullscreen", next);
    const anyOpen =
      liveMapShell.classList.contains("fullscreen") ||
      scooterLiveMapShell.classList.contains("fullscreen");
    document.body.classList.toggle("map-fullscreen-open", anyOpen);
    ui.expandBtn.setAttribute(
      "aria-label",
      next ? "Minimize map view" : "Maximize map view"
    );
    if (!mapState.map && !next) return;
    if (!mapState.map && next && typeof window.L !== "undefined") {
      ensureLiveMap(14.5995, 120.9842, vehicle);
    }
    setTimeout(() => mapState.map && mapState.map.invalidateSize(), 80);
  }

  function handleRecenterMap(vehicle = "raize") {
    const ui = getTrackerUi(vehicle);
    const mapState = trackerMaps[vehicle];
    mapState.autoFollow = true;
    ui.recenterBtn.classList.add("active");
    if (mapState.map && trackingState?.vehicle === vehicle && trackingState.points?.length) {
      const last = trackingState.points[trackingState.points.length - 1];
      mapState.map.setView([last.lat, last.lng], Math.max(mapState.map.getZoom(), 16), {
        animate: true,
      });
      return;
    }
    if (lastKnownLocation) {
      ensureLiveMap(lastKnownLocation.lat, lastKnownLocation.lng, vehicle, 16);
      updateCurrentLocationVisuals(
        lastKnownLocation.lat,
        lastKnownLocation.lng,
        lastKnownLocation.accuracy,
        vehicle
      );
    }
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          applyIdleLocationUpdate(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
          ensureLiveMap(pos.coords.latitude, pos.coords.longitude, vehicle, 16);
          updateCurrentLocationVisuals(
            pos.coords.latitude,
            pos.coords.longitude,
            pos.coords.accuracy,
            vehicle
          );
        },
        () => {},
        { enableHighAccuracy: true, timeout: 8000 }
      );
    }
  }

  startTrackBtn.addEventListener("click", () => startTracking("raize"));
  stopTrackBtn.addEventListener("click", () => stopTracking("raize"));
  fsStartBtn.addEventListener("click", () => startTracking("raize"));
  fsStopBtn.addEventListener("click", () => stopTracking("raize"));
  fsMinimizeBtn.addEventListener("click", () => toggleLiveMapFullscreen(false, "raize"));
  mapExpandBtn.addEventListener("click", () => toggleLiveMapFullscreen(undefined, "raize"));
  mapTrafficSetupBtn.addEventListener("click", openTrafficModal);
  mapTrafficFab.addEventListener("click", toggleTrafficOverlay);
  mapThemeBtn.addEventListener("click", () => {
    applyMapTheme(mapTheme === "dark" ? "light" : "dark");
    showToast(mapTheme === "dark" ? "Night map enabled" : "Day map enabled");
  });
  mapRecenterBtn.addEventListener("click", () => handleRecenterMap("raize"));

  scooterStartTrackBtn.addEventListener("click", () => startTracking("scooter"));
  scooterStopTrackBtn.addEventListener("click", () => stopTracking("scooter"));
  scooterFsStartBtn.addEventListener("click", () => startTracking("scooter"));
  scooterFsStopBtn.addEventListener("click", () => stopTracking("scooter"));
  scooterFsMinimizeBtn.addEventListener("click", () => toggleLiveMapFullscreen(false, "scooter"));
  scooterMapExpandBtn.addEventListener("click", () => toggleLiveMapFullscreen(undefined, "scooter"));
  scooterMapTrafficSetupBtn.addEventListener("click", openTrafficModal);
  scooterMapTrafficFab.addEventListener("click", toggleTrafficOverlay);
  scooterMapThemeBtn.addEventListener("click", () => {
    applyMapTheme(mapTheme === "dark" ? "light" : "dark");
    showToast(mapTheme === "dark" ? "Night map enabled" : "Day map enabled");
  });
  scooterMapRecenterBtn.addEventListener("click", () => handleRecenterMap("scooter"));

  modalExpandBtn.addEventListener("click", () => {
    const next = !routeModalCard.classList.contains("fullscreen");
    routeModalCard.classList.toggle("fullscreen", next);
    modalExpandBtn.textContent = next ? "Restore" : "Maximize";
    setTimeout(() => historyMap && historyMap.invalidateSize(), 80);
  });
  modalThemeBtn.addEventListener("click", () => {
    applyMapTheme(mapTheme === "dark" ? "light" : "dark");
  });

  clearAttachedBtn.addEventListener("click", () => {
    attachedRoute = null;
    updateAttachedBanner();
  });

  setNowBtn.addEventListener("click", setCurrentDateTime);
  resetBtn.addEventListener("click", () => resetFormToNew({ keepDefaults: true }));
  exportCsvBtn.addEventListener("click", exportToCsv);

  clearAllBtn.addEventListener("click", () => {
    if (trips.length === 0) return;
    if (window.confirm("Clear all saved Toyota Raize trips?")) {
      trips = [];
      saveTrips();
      resetFormToNew({ keepDefaults: true });
      renderAll();
      cloudClearAllTrips();
      showToast("All trips cleared");
    }
  });

  closeTrafficModalBtn.addEventListener("click", closeTrafficModal);
  trafficModalEl.addEventListener("click", (event) => {
    if (event.target === trafficModalEl) closeTrafficModal();
  });

  trafficKeyForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const key = tomtomKeyInput.value.trim();
    if (!key) {
      showToast("Paste your free TomTom API key first");
      tomtomKeyInput.focus();
      return;
    }
    tomtomApiKey = key;
    trafficEnabled = true;
    try {
      localStorage.setItem(TOMTOM_KEY_STORAGE, tomtomApiKey);
      localStorage.setItem(TRAFFIC_ENABLED_STORAGE, "true");
    } catch {
      // Ignore storage errors
    }
    refreshAllTrafficLayers();
    closeTrafficModal();
    showToast("Live traffic enabled!");
  });

  trafficDisableBtn.addEventListener("click", () => {
    trafficEnabled = false;
    try {
      localStorage.setItem(TRAFFIC_ENABLED_STORAGE, "false");
    } catch {
      // Ignore storage errors
    }
    refreshAllTrafficLayers();
    closeTrafficModal();
    showToast("Live traffic turned off");
  });

  trafficClearKeyBtn.addEventListener("click", () => {
    tomtomApiKey = "";
    trafficEnabled = false;
    tomtomKeyInput.value = "";
    try {
      localStorage.removeItem(TOMTOM_KEY_STORAGE);
      localStorage.setItem(TRAFFIC_ENABLED_STORAGE, "false");
    } catch {
      // Ignore storage errors
    }
    refreshAllTrafficLayers();
    closeTrafficModal();
    showToast("TomTom API key cleared");
  });

  closeModalBtn.addEventListener("click", closeRouteModal);
  routeModalEl.addEventListener("click", (event) => {
    if (event.target === routeModalEl) closeRouteModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (liveMapShell.classList.contains("fullscreen")) {
        toggleLiveMapFullscreen(false, "raize");
        return;
      }
      if (scooterLiveMapShell.classList.contains("fullscreen")) {
        toggleLiveMapFullscreen(false, "scooter");
        return;
      }
      if (!routeModalEl.hidden) {
        closeRouteModal();
        return;
      }
      if (!syncModalEl.hidden) {
        closeSyncModal();
        return;
      }
      if (!trafficModalEl.hidden) {
        closeTrafficModal();
      }
    }
  });

  // --- Supabase Cloud Sync ---
  function setSyncIndicator(state, label) {
    headerSyncDotEl.classList.remove("offline", "online", "syncing");
    headerSyncDotEl.classList.add(state);
    headerSyncLabelEl.textContent = label;
  }

  function setAuthMessage(message, type = "info") {
    if (!message) {
      authMessageEl.hidden = true;
      authMessageEl.textContent = "";
      authMessageEl.classList.remove("error", "success");
      return;
    }
    authMessageEl.textContent = message;
    authMessageEl.classList.remove("error", "success");
    if (type === "error" || type === "success") {
      authMessageEl.classList.add(type);
    }
    authMessageEl.hidden = false;
  }

  function setPasswordVisible(visible) {
    authPasswordInput.type = visible ? "text" : "password";
    eyeOpenIcon.hidden = visible;
    eyeClosedIcon.hidden = !visible;
    togglePasswordBtn.setAttribute("aria-pressed", String(visible));
    togglePasswordBtn.setAttribute("aria-label", visible ? "Hide password" : "Show password");
  }

  function openSyncModal() {
    setAuthMessage("");
    setPasswordVisible(false);
    syncModalEl.hidden = false;
    if (!currentUser) {
      authEmailInput.focus();
    }
  }

  function closeSyncModal() {
    setPasswordVisible(false);
    syncModalEl.hidden = true;
  }

  function updateSyncModalUi() {
    const signedIn = Boolean(currentUser);
    authForm.hidden = signedIn;
    syncAccountPanel.hidden = !signedIn;
    if (signedIn) {
      syncUserEmailEl.textContent = currentUser.email || currentUser.id;
      setSyncIndicator("online", "Cloud Sync: On");
    } else {
      setSyncIndicator("offline", "Cloud Sync: Off");
    }
  }

  function tripToDbRow(trip, userId) {
    return {
      user_id: userId,
      client_id: String(trip.id),
      trip_date: trip.date,
      trip_time: trip.time,
      avg_kml: trip.avgKml !== null && Number.isFinite(trip.avgKml) ? trip.avgKml : null,
      distance_km: trip.distanceKm,
      liters_used:
        trip.litersUsed !== null && Number.isFinite(trip.litersUsed) ? trip.litersUsed : null,
      fuel_price: Number.isFinite(trip.fuelPrice) ? trip.fuelPrice : 0,
      gas_cost: trip.cost !== null && Number.isFinite(trip.cost) ? trip.cost : null,
      gas_per_km: trip.gasPerKm !== null && Number.isFinite(trip.gasPerKm) ? trip.gasPerKm : null,
      maint_rate: Number.isFinite(trip.maintRate) ? trip.maintRate : 1.6,
      maint_cost: Number.isFinite(trip.maintCost) ? trip.maintCost : 0,
      total_cost: trip.totalCost !== null && Number.isFinite(trip.totalCost) ? trip.totalCost : null,
      all_in_per_km:
        trip.allInPerKm !== null && Number.isFinite(trip.allInPerKm) ? trip.allInPerKm : null,
      avg_speed_kmh:
        trip.avgSpeedKmh !== undefined && trip.avgSpeedKmh !== null && Number.isFinite(trip.avgSpeedKmh)
          ? trip.avgSpeedKmh
          : null,
      max_speed_kmh:
        trip.maxSpeedKmh !== undefined && trip.maxSpeedKmh !== null && Number.isFinite(trip.maxSpeedKmh)
          ? trip.maxSpeedKmh
          : null,
      note: trip.note || "",
      route: trip.route || null,
      updated_at: new Date().toISOString(),
    };
  }

  function dbRowToTrip(row) {
    return {
      id: row.client_id,
      date: String(row.trip_date).slice(0, 10),
      time: String(row.trip_time).slice(0, 5),
      avgKml: row.avg_kml !== null ? Number(row.avg_kml) : null,
      distanceKm: Number(row.distance_km),
      litersUsed: row.liters_used !== null ? Number(row.liters_used) : null,
      fuelPrice: Number(row.fuel_price || 0),
      cost: row.gas_cost !== null ? Number(row.gas_cost) : null,
      gasPerKm: row.gas_per_km !== null ? Number(row.gas_per_km) : null,
      maintRate: Number(row.maint_rate ?? 1.6),
      maintCost: Number(row.maint_cost ?? 0),
      totalCost: row.total_cost !== null ? Number(row.total_cost) : null,
      allInPerKm: row.all_in_per_km !== null ? Number(row.all_in_per_km) : null,
      avgSpeedKmh: row.avg_speed_kmh !== null && row.avg_speed_kmh !== undefined ? Number(row.avg_speed_kmh) : null,
      maxSpeedKmh: row.max_speed_kmh !== null && row.max_speed_kmh !== undefined ? Number(row.max_speed_kmh) : null,
      note: row.note || "",
      route: row.route || undefined,
    };
  }

  async function cloudUpsertTrip(trip) {
    if (!supabaseClient || !currentUser) return;
    setSyncIndicator("syncing", "Syncing...");
    const { error } = await supabaseClient
      .from("raize_trips")
      .upsert(tripToDbRow(trip, currentUser.id), { onConflict: "user_id,client_id" });
    if (error) {
      setSyncIndicator("offline", "Sync Error");
      showToast("Saved locally (cloud sync failed)");
      return;
    }
    lastSyncAt = Date.now();
    syncLastUpdatedEl.textContent = `Last synced at ${new Date().toLocaleTimeString()}`;
    setSyncIndicator("online", "Cloud Sync: On");
  }

  async function cloudDeleteTrip(clientId) {
    if (!supabaseClient || !currentUser) return;
    setSyncIndicator("syncing", "Syncing...");
    const { error } = await supabaseClient
      .from("raize_trips")
      .delete()
      .eq("user_id", currentUser.id)
      .eq("client_id", String(clientId));
    if (error) {
      setSyncIndicator("offline", "Sync Error");
      return;
    }
    lastSyncAt = Date.now();
    syncLastUpdatedEl.textContent = `Last synced at ${new Date().toLocaleTimeString()}`;
    setSyncIndicator("online", "Cloud Sync: On");
  }

  function scooterRideToDbRow(ride, userId) {
    const routePayload = {
      ...(ride.route || {}),
      vehicle: "scooter",
      scooterMeta: {
        mode: ride.mode || "1",
        batteryUsedPct: Number.isFinite(ride.batteryUsedPct) ? ride.batteryUsedPct : 0,
        batteryIsActual: Boolean(ride.batteryIsActual),
        kwhRate: Number.isFinite(ride.kwhRate) ? ride.kwhRate : scooterKwhRate,
      },
    };
    return {
      user_id: userId,
      client_id: `scooter:${ride.id}`,
      trip_date: ride.date,
      trip_time: ride.time,
      avg_kml: null,
      distance_km: ride.distanceKm,
      liters_used: null,
      fuel_price: Number.isFinite(ride.kwhRate) ? ride.kwhRate : scooterKwhRate,
      gas_cost: Number.isFinite(ride.elecCost) ? ride.elecCost : 0,
      gas_per_km: Number.isFinite(ride.costPerKm) ? ride.costPerKm : 0,
      maint_rate: 0,
      maint_cost: 0,
      total_cost: Number.isFinite(ride.elecCost) ? ride.elecCost : 0,
      all_in_per_km: Number.isFinite(ride.costPerKm) ? ride.costPerKm : 0,
      avg_speed_kmh:
        ride.avgSpeedKmh !== undefined && ride.avgSpeedKmh !== null && Number.isFinite(ride.avgSpeedKmh)
          ? ride.avgSpeedKmh
          : null,
      max_speed_kmh:
        ride.maxSpeedKmh !== undefined && ride.maxSpeedKmh !== null && Number.isFinite(ride.maxSpeedKmh)
          ? ride.maxSpeedKmh
          : null,
      note: ride.note || "",
      route: routePayload,
      updated_at: new Date().toISOString(),
    };
  }

  function dbRowToScooterRide(row) {
    const meta = row.route?.scooterMeta || {};
    const mode = meta.mode && SCOOTER_MODES[meta.mode] ? meta.mode : "1";
    const distanceKm = Number(row.distance_km) || 0;
    const kwhRate =
      Number.isFinite(Number(meta.kwhRate)) && Number(meta.kwhRate) > 0
        ? Number(meta.kwhRate)
        : Number(row.fuel_price) > 0
        ? Number(row.fuel_price)
        : scooterKwhRate;
    const manualBatt =
      meta.batteryIsActual && Number.isFinite(Number(meta.batteryUsedPct))
        ? Number(meta.batteryUsedPct)
        : null;
    const calc = computeScooterRideCosts(distanceKm, mode, kwhRate, manualBatt);
    const hasPoints = Array.isArray(row.route?.points) && row.route.points.length > 0;
    return {
      id: String(row.client_id).replace(/^scooter:/, ""),
      date: String(row.trip_date).slice(0, 10),
      time: String(row.trip_time).slice(0, 5),
      distanceKm,
      mode,
      kwhRate,
      batteryUsedPct:
        Number.isFinite(Number(meta.batteryUsedPct)) && Number(meta.batteryUsedPct) > 0
          ? Number(meta.batteryUsedPct)
          : calc.batteryUsedPct,
      batteryIsActual: Boolean(meta.batteryIsActual),
      elecCost:
        row.gas_cost !== null && Number.isFinite(Number(row.gas_cost))
          ? Number(row.gas_cost)
          : calc.elecCost,
      costPerKm:
        row.gas_per_km !== null && Number.isFinite(Number(row.gas_per_km))
          ? Number(row.gas_per_km)
          : calc.costPerKm,
      avgSpeedKmh:
        row.avg_speed_kmh !== null && row.avg_speed_kmh !== undefined
          ? Number(row.avg_speed_kmh)
          : null,
      maxSpeedKmh:
        row.max_speed_kmh !== null && row.max_speed_kmh !== undefined
          ? Number(row.max_speed_kmh)
          : null,
      note: row.note || "",
      route: hasPoints
        ? {
            points: row.route.points,
            places: Array.isArray(row.route.places) ? row.route.places : [],
            durationMs: row.route.durationMs,
          }
        : undefined,
    };
  }

  async function cloudUpsertScooterRide(ride) {
    if (!supabaseClient || !currentUser) return;
    setSyncIndicator("syncing", "Syncing...");
    const { error } = await supabaseClient
      .from("raize_trips")
      .upsert(scooterRideToDbRow(ride, currentUser.id), { onConflict: "user_id,client_id" });
    if (error) {
      setSyncIndicator("offline", "Sync Error");
      showToast("Saved locally (cloud sync failed)");
      return;
    }
    lastSyncAt = Date.now();
    syncLastUpdatedEl.textContent = `Last synced at ${new Date().toLocaleTimeString()}`;
    setSyncIndicator("online", "Cloud Sync: On");
  }

  async function cloudDeleteScooterRide(rideId) {
    if (!supabaseClient || !currentUser) return;
    setSyncIndicator("syncing", "Syncing...");
    const { error } = await supabaseClient
      .from("raize_trips")
      .delete()
      .eq("user_id", currentUser.id)
      .eq("client_id", `scooter:${rideId}`);
    if (error) {
      setSyncIndicator("offline", "Sync Error");
      return;
    }
    lastSyncAt = Date.now();
    syncLastUpdatedEl.textContent = `Last synced at ${new Date().toLocaleTimeString()}`;
    setSyncIndicator("online", "Cloud Sync: On");
  }

  async function cloudClearAllScooterRides() {
    if (!supabaseClient || !currentUser) return;
    setSyncIndicator("syncing", "Syncing...");
    const { error } = await supabaseClient
      .from("raize_trips")
      .delete()
      .eq("user_id", currentUser.id)
      .like("client_id", "scooter:%");
    if (error) {
      setSyncIndicator("offline", "Sync Error");
      return;
    }
    lastSyncAt = Date.now();
    syncLastUpdatedEl.textContent = `Last synced at ${new Date().toLocaleTimeString()}`;
    setSyncIndicator("online", "Cloud Sync: On");
  }

  async function cloudClearAllTrips() {
    if (!supabaseClient || !currentUser) return;
    setSyncIndicator("syncing", "Syncing...");
    const { error } = await supabaseClient
      .from("raize_trips")
      .delete()
      .eq("user_id", currentUser.id)
      .not("client_id", "like", "scooter:%");
    if (error) {
      setSyncIndicator("offline", "Sync Error");
      return;
    }
    lastSyncAt = Date.now();
    syncLastUpdatedEl.textContent = `Last synced at ${new Date().toLocaleTimeString()}`;
    setSyncIndicator("online", "Cloud Sync: On");
  }

  async function pushSettingsToCloud() {
    if (!supabaseClient || !currentUser) return;
    const rateVal = Number.parseFloat(maintRateInput.value);
    const priceVal = Number.parseFloat(priceInput.value);
    const payload = {
      user_id: currentUser.id,
      last_fuel_price: Number.isFinite(priceVal) && priceVal >= 0 ? priceVal : null,
      maint_rate: Number.isFinite(rateVal) && rateVal >= 0 ? rateVal : 1.6,
      maint_items: maintItems,
      veloz_maint_items: velozMaintItems,
      kwh_rate: scooterKwhRate,
      scooter_mode: scooterMode,
      updated_at: new Date().toISOString(),
    };
    await supabaseClient.from("raize_settings").upsert(payload, { onConflict: "user_id" });
  }

  function scheduleSettingsSync() {
    if (!supabaseClient || !currentUser) return;
    if (settingsSyncTimer) window.clearTimeout(settingsSyncTimer);
    settingsSyncTimer = window.setTimeout(pushSettingsToCloud, 600);
  }

  async function syncFromCloud({ pushLocal = true, notify = false } = {}) {
    if (!supabaseClient || !currentUser || isSyncing) return;
    isSyncing = true;
    setSyncIndicator("syncing", "Syncing...");

    try {
      const { data: remoteRows, error: fetchErr } = await supabaseClient
        .from("raize_trips")
        .select("*")
        .eq("user_id", currentUser.id)
        .order("trip_date", { ascending: false })
        .order("trip_time", { ascending: false });

      if (fetchErr) throw fetchErr;

      const remoteList = Array.isArray(remoteRows) ? remoteRows : [];
      const remoteRaizeRows = remoteList.filter(
        (r) => !String(r.client_id).startsWith("scooter:") && r.route?.vehicle !== "scooter"
      );
      const remoteScooterRows = remoteList.filter(
        (r) => String(r.client_id).startsWith("scooter:") || r.route?.vehicle === "scooter"
      );
      const remoteRaizeIds = new Set(remoteRaizeRows.map((r) => String(r.client_id)));
      const remoteScooterIds = new Set(
        remoteScooterRows.map((r) => String(r.client_id).replace(/^scooter:/, ""))
      );

      // Upload any local-only Raize trips created before signing in
      let mergedTrips = remoteRaizeRows.map(dbRowToTrip);
      if (pushLocal && trips.length > 0) {
        const localOnly = trips.filter((t) => !remoteRaizeIds.has(String(t.id)));
        if (localOnly.length > 0) {
          const rowsToInsert = localOnly.map((t) => tripToDbRow(t, currentUser.id));
          const { error: upsertErr } = await supabaseClient
            .from("raize_trips")
            .upsert(rowsToInsert, { onConflict: "user_id,client_id" });
          if (!upsertErr) {
            mergedTrips = [...mergedTrips, ...localOnly];
          }
        }
      }

      // Upload any local-only Scooter rides created before signing in
      let mergedScooterRides = remoteScooterRows.map(dbRowToScooterRide);
      if (pushLocal && scooterRides.length > 0) {
        const localOnlyRides = scooterRides.filter((r) => !remoteScooterIds.has(String(r.id)));
        if (localOnlyRides.length > 0) {
          const rowsToInsert = localOnlyRides.map((r) => scooterRideToDbRow(r, currentUser.id));
          const { error: upsertErr } = await supabaseClient
            .from("raize_trips")
            .upsert(rowsToInsert, { onConflict: "user_id,client_id" });
          if (!upsertErr) {
            mergedScooterRides = [...mergedScooterRides, ...localOnlyRides];
          }
        }
      }

      const deduped = dedupeTripsList(mergedTrips);
      trips = deduped.trips;
      scooterRides = mergedScooterRides;
      saveTrips();
      saveScooterRides();
      renderAll();
      renderScooterRidesAll();

      if (deduped.removedIds.length > 0) {
        for (const rec of deduped.updatedRecords) {
          cloudUpsertTrip(rec);
        }
        for (const dupId of deduped.removedIds) {
          cloudDeleteTrip(dupId);
        }
      }

      // Sync settings
      const { data: remoteSettings, error: settingsErr } = await supabaseClient
        .from("raize_settings")
        .select("*")
        .eq("user_id", currentUser.id)
        .maybeSingle();

      if (!settingsErr && remoteSettings) {
        if (Array.isArray(remoteSettings.maint_items) && remoteSettings.maint_items.length === DEFAULT_MAINT_ITEMS.length) {
          maintItems = remoteSettings.maint_items.map((item, idx) => ({
            ...DEFAULT_MAINT_ITEMS[idx],
            intervalKm: Number(item.intervalKm) > 0 ? Number(item.intervalKm) : DEFAULT_MAINT_ITEMS[idx].intervalKm,
            cost: Number(item.cost) >= 0 ? Number(item.cost) : DEFAULT_MAINT_ITEMS[idx].cost,
          }));
          saveMaintItems();
        }
        if (Array.isArray(remoteSettings.veloz_maint_items) && remoteSettings.veloz_maint_items.length === DEFAULT_VELOZ_MAINT_ITEMS.length) {
          velozMaintItems = remoteSettings.veloz_maint_items.map((item, idx) => ({
            ...DEFAULT_VELOZ_MAINT_ITEMS[idx],
            intervalKm: Number(item.intervalKm) > 0 ? Number(item.intervalKm) : DEFAULT_VELOZ_MAINT_ITEMS[idx].intervalKm,
            cost: Number(item.cost) >= 0 ? Number(item.cost) : DEFAULT_VELOZ_MAINT_ITEMS[idx].cost,
          }));
          saveMaintItems();
        }
        renderMaintTable();
        if (remoteSettings.maint_rate !== null && Number.isFinite(Number(remoteSettings.maint_rate))) {
          maintRateInput.value = Number(remoteSettings.maint_rate).toFixed(2);
          localStorage.setItem(LAST_MAINT_RATE_KEY, maintRateInput.value);
        }
        if (remoteSettings.last_fuel_price !== null && Number.isFinite(Number(remoteSettings.last_fuel_price))) {
          priceInput.value = String(remoteSettings.last_fuel_price);
          localStorage.setItem(LAST_PRICE_KEY, priceInput.value);
        }
        if (remoteSettings.kwh_rate !== null && Number.isFinite(Number(remoteSettings.kwh_rate)) && Number(remoteSettings.kwh_rate) > 0) {
          scooterKwhRate = Number(remoteSettings.kwh_rate);
          scooterKwhRateInput.value = scooterKwhRate.toFixed(2);
          localStorage.setItem(SCOOTER_KWH_KEY, String(scooterKwhRate));
        }
        if (remoteSettings.scooter_mode && SCOOTER_MODES[remoteSettings.scooter_mode]) {
          scooterMode = remoteSettings.scooter_mode;
          localStorage.setItem(SCOOTER_MODE_KEY, scooterMode);
        }
        renderScooterUi();
        renderAll();
        updatePreview();
      } else if (!settingsErr && !remoteSettings) {
        await pushSettingsToCloud();
      }

      lastSyncAt = Date.now();
      syncLastUpdatedEl.textContent = `Last synced at ${new Date().toLocaleTimeString()}`;
      setSyncIndicator("online", "Cloud Sync: On");
      if (notify) showToast("Synced with Supabase");
    } catch {
      setSyncIndicator("offline", "Sync Error");
      if (notify) showToast("Could not reach Supabase right now");
    } finally {
      isSyncing = false;
    }
  }

  function initCloudSync() {
    if (!supabaseClient) {
      setSyncIndicator("offline", "Cloud Sync: Offline");
      return;
    }

    supabaseClient.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user || null;
      const changedUser = nextUser?.id !== currentUser?.id;
      currentUser = nextUser;
      updateSyncModalUi();
      if (currentUser && changedUser) {
        syncFromCloud({ pushLocal: true });
      }
    });

    supabaseClient.auth.getSession().then(({ data }) => {
      const nextUser = data?.session?.user || null;
      const changedUser = nextUser?.id !== currentUser?.id;
      currentUser = nextUser;
      updateSyncModalUi();
      if (currentUser && changedUser) {
        syncFromCloud({ pushLocal: true });
      }
    });
  }

  headerSyncBtn.addEventListener("click", openSyncModal);
  closeSyncModalBtn.addEventListener("click", closeSyncModal);
  togglePasswordBtn.addEventListener("click", () => {
    const isHidden = authPasswordInput.type === "password";
    setPasswordVisible(isHidden);
    authPasswordInput.focus();
  });
  syncModalEl.addEventListener("click", (event) => {
    if (event.target === syncModalEl) closeSyncModal();
  });

  authForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!supabaseClient) {
      setAuthMessage("Supabase client unavailable offline.", "error");
      return;
    }
    const email = authEmailInput.value.trim();
    const password = authPasswordInput.value;
    if (!email || !password) {
      setAuthMessage("Please enter your email and password.", "error");
      return;
    }

    authSigninBtn.disabled = true;
    authSignupBtn.disabled = true;
    setAuthMessage("Signing in...");

    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });

    authSigninBtn.disabled = false;
    authSignupBtn.disabled = false;

    if (error) {
      setAuthMessage(error.message, "error");
      return;
    }

    currentUser = data.user;
    updateSyncModalUi();
    closeSyncModal();
    await syncFromCloud({ pushLocal: true, notify: true });
  });

  authSignupBtn.addEventListener("click", async () => {
    if (!supabaseClient) {
      setAuthMessage("Supabase client unavailable offline.", "error");
      return;
    }
    const email = authEmailInput.value.trim();
    const password = authPasswordInput.value;
    if (!email || password.length < 6) {
      setAuthMessage("Enter a valid email and a password of at least 6 characters.", "error");
      return;
    }

    authSigninBtn.disabled = true;
    authSignupBtn.disabled = true;
    setAuthMessage("Creating account...");

    const signUpOptions =
      window.location.protocol === "http:" || window.location.protocol === "https:"
        ? { emailRedirectTo: `${window.location.origin}${window.location.pathname}` }
        : undefined;
    const { data, error } = await supabaseClient.auth.signUp({
      email,
      password,
      options: signUpOptions,
    });

    authSigninBtn.disabled = false;
    authSignupBtn.disabled = false;

    if (error) {
      setAuthMessage(error.message, "error");
      return;
    }

    if (data.session) {
      currentUser = data.user;
      updateSyncModalUi();
      closeSyncModal();
      await syncFromCloud({ pushLocal: true, notify: true });
    } else {
      setAuthMessage(
        "Account created! Check your email inbox to confirm your address, then sign in.",
        "success"
      );
    }
  });

  syncNowBtn.addEventListener("click", () => syncFromCloud({ pushLocal: true, notify: true }));

  authSignoutBtn.addEventListener("click", async () => {
    if (!supabaseClient) return;
    await supabaseClient.auth.signOut();
    currentUser = null;
    updateSyncModalUi();
    setAuthMessage("Signed out. Local trips remain cached on this device.", "info");
    showToast("Signed out of Cloud Sync");
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      if (trackingState && navigator.geolocation && !trackingState.usingNativeBgGps) {
        // Grab an immediate fix upon returning from another app (web/browser only; native APK already streams pure GNSS)
        navigator.geolocation.getCurrentPosition(handlePosition, () => {}, {
          enableHighAccuracy: true,
          maximumAge: 0,
          timeout: 10000,
        });
      }
      if (trackingState) {
        requestWakeLock().then((sentinel) => {
          if (trackingState && !trackingState.wakeLock) {
            trackingState.wakeLock = sentinel;
          } else {
            releaseWakeLock(sentinel);
          }
        });
      }
      if (currentUser && Date.now() - lastSyncAt > 15000) {
        syncFromCloud({ pushLocal: false });
      }
    }
  });

  // --- PrismZ1 Electric Scooter Ride Logging, Stats & History ---
  function setScooterCurrentDateTime() {
    const now = new Date();
    scooterRideDateInput.value = formatDateInput(now);
    scooterRideTimeInput.value = formatTimeInput(now);
  }

  function showScooterFormError(message) {
    scooterFormErrorEl.textContent = message;
    scooterFormErrorEl.hidden = false;
  }

  function clearScooterFormError() {
    scooterFormErrorEl.textContent = "";
    scooterFormErrorEl.hidden = true;
  }

  function setScooterDistanceLock(locked) {
    scooterRideDistanceInput.readOnly = Boolean(locked);
    if (scooterDistSourceBadgeEl) scooterDistSourceBadgeEl.hidden = !locked;
    if (scooterDistLockHintEl) scooterDistLockHintEl.hidden = !locked;
  }

  function updateScooterAttachedBanner() {
    if (!scooterAttachedRoute) {
      scooterAttachedBannerEl.hidden = true;
      scooterAttachedSummaryEl.textContent = "";
      setScooterDistanceLock(false);
      return;
    }
    const placeCount = scooterAttachedRoute.places?.length || 0;
    const pointCount = scooterAttachedRoute.points?.length || 0;
    const gpsDist = Number(scooterAttachedRoute.gpsDistanceKm);
    const distPart = Number.isFinite(gpsDist) && gpsDist > 0 ? `${gpsDist.toFixed(2)} km App GPS · ` : "";
    scooterAttachedSummaryEl.textContent = `${distPart}${pointCount} GPS points, ${placeCount} places`;
    scooterAttachedBannerEl.hidden = false;
    setScooterDistanceLock(true);
  }

  function computeScooterRideCosts(
    distanceKm,
    mode = scooterMode,
    rate = scooterKwhRate,
    manualBattPct = null
  ) {
    const modeInfo = SCOOTER_MODES[mode] || SCOOTER_MODES["1"];
    const safeRate = Number.isFinite(rate) && rate > 0 ? rate : SCOOTER_DEFAULT_KWH_RATE;
    const fullRangeKm = 100 * modeInfo.kmPerPct;
    const fullChargeCost = SCOOTER_DEFAULT_FULL_COST * (safeRate / SCOOTER_DEFAULT_KWH_RATE);
    const hasManualBatt =
      manualBattPct !== null && Number.isFinite(manualBattPct) && manualBattPct > 0 && manualBattPct <= 100;
    const batteryUsedPct = hasManualBatt ? manualBattPct : distanceKm / modeInfo.kmPerPct;
    const elecCost = hasManualBatt
      ? (manualBattPct / 100) * fullChargeCost
      : (distanceKm / fullRangeKm) * fullChargeCost;
    const costPerKm = distanceKm > 0 ? elecCost / distanceKm : 0;
    const clampedPct = Math.min(100, Math.max(0, batteryUsedPct));
    const chargeMinutes = interpolateScooterMinutes(100 - clampedPct);

    return {
      modeLabel: modeInfo.label,
      batteryUsedPct,
      batteryIsActual: hasManualBatt,
      elecCost,
      costPerKm,
      chargeMinutes,
    };
  }

  function getRaizeReferenceCost(distanceKm) {
    if (!(distanceKm > 0)) return null;
    const gasPrice = Number.parseFloat(priceInput.value) || 62.5;
    const kml = Number.parseFloat(compareRaizeKmlInput.value) || 9.5;
    const maintRate = Number.parseFloat(maintRateInput.value);
    const safeMaint = Number.isFinite(maintRate) && maintRate >= 0 ? maintRate : 1.6;
    return computeOperatingCosts(distanceKm, kml, gasPrice, safeMaint);
  }

  function updateScooterRidePreview() {
    const dist = Number.parseFloat(scooterRideDistanceInput.value);
    const mode = SCOOTER_MODES[scooterRideModeSelect.value]
      ? scooterRideModeSelect.value
      : scooterMode;
    const modeInfo = SCOOTER_MODES[mode] || SCOOTER_MODES["1"];
    const rate = Number.parseFloat(scooterRideKwhRateInput.value) || scooterKwhRate;
    const rawBatt = scooterRideBattUsedInput.value.trim();
    const manualBatt = rawBatt === "" ? null : Number.parseFloat(rawBatt);

    scooterPreviewModeSubEl.textContent = modeInfo.label;

    if (!Number.isFinite(dist) || dist <= 0) {
      scooterPreviewBattEl.textContent = "-- %";
      scooterPreviewBattSubEl.textContent = "Estimated";
      scooterPreviewCostEl.textContent = "--";
      scooterPreviewCostKmEl.textContent = "-- / km";
      scooterPreviewRaizeEl.textContent = "--";
      scooterPreviewSavedEl.textContent = "Enter distance";
      scooterPreviewChargeTimeEl.textContent = "--";
      return;
    }

    const calc = computeScooterRideCosts(dist, mode, rate, manualBatt);
    scooterPreviewBattEl.textContent = `${calc.batteryUsedPct.toFixed(1)}%`;
    scooterPreviewBattSubEl.textContent = calc.batteryIsActual ? "Actual logged" : "Estimated";
    scooterPreviewCostEl.textContent = formatPeso(calc.elecCost);
    scooterPreviewCostKmEl.textContent = `${formatPeso(calc.costPerKm)} / km`;
    scooterPreviewChargeTimeEl.textContent = formatScooterDurationCompact(calc.chargeMinutes);

    const raizeRef = getRaizeReferenceCost(dist);
    if (raizeRef && raizeRef.totalCost !== null) {
      scooterPreviewRaizeEl.textContent = formatPeso(raizeRef.totalCost);
      const saved = raizeRef.totalCost - calc.elecCost;
      scooterPreviewSavedEl.textContent =
        saved >= 0 ? `Save ${formatPeso(saved)}` : "Gas + Maint.";
    } else {
      scooterPreviewRaizeEl.textContent = "--";
      scooterPreviewSavedEl.textContent = "Raize ref.";
    }
  }

  function resetScooterRideForm({ keepDefaults = true } = {}) {
    scooterEditingId = null;
    scooterAttachedRoute = null;
    updateScooterAttachedBanner();
    scooterSubmitBtn.textContent = "Save Ride";
    scooterResetBtn.textContent = "Clear";
    clearScooterFormError();
    setScooterCurrentDateTime();
    scooterRideDistanceInput.value = "";
    scooterRideBattUsedInput.value = "";
    scooterRideNoteInput.value = "";
    if (!keepDefaults) {
      scooterRideModeSelect.value = scooterMode;
      scooterRideKwhRateInput.value = scooterKwhRate.toFixed(2);
    }
    updateScooterRidePreview();
  }

  function renderScooterStats() {
    const totals = scooterRides.reduce(
      (acc, ride) => {
        acc.distance += ride.distanceKm || 0;
        acc.elecCost += Number.isFinite(ride.elecCost) ? ride.elecCost : 0;
        acc.battPct += Number.isFinite(ride.batteryUsedPct) ? ride.batteryUsedPct : 0;
        return acc;
      },
      { distance: 0, elecCost: 0, battPct: 0 }
    );

    const avgCostPerKm = totals.distance > 0 ? totals.elecCost / totals.distance : 0;
    const fullCharges = totals.battPct / 100;
    const raizeRef = getRaizeReferenceCost(totals.distance);
    const raizeTotal = raizeRef?.totalCost ?? 0;
    const saved = Math.max(0, raizeTotal - totals.elecCost);

    scooterStatDistanceEl.textContent = `${formatNumber(totals.distance, 2)} km`;
    scooterStatCountEl.textContent = `${scooterRides.length} ride${scooterRides.length === 1 ? "" : "s"} logged`;
    scooterStatCostEl.textContent = formatPeso(totals.elecCost);
    scooterStatCostKmEl.textContent = `${formatPeso(avgCostPerKm)} / km`;
    scooterStatBattEl.textContent = `${Math.round(totals.battPct)}%`;
    scooterStatChargesEl.textContent = `${formatNumber(fullCharges, 1)} full charge${fullCharges === 1 ? "" : "s"}`;
    scooterStatSavedEl.textContent = formatPeso(saved);
    scooterStatRaizeRefEl.textContent = `Raize est: ${formatPeso(raizeTotal)}`;
  }

  function getFilteredScooterRides() {
    const sorted = sortTripsNewestFirst(scooterRides);
    if (scooterActiveFilter === "gps") {
      return sorted.filter((r) => Boolean(r.route?.points?.length));
    }
    return sorted;
  }

  function renderScooterRideHistory() {
    const hasAny = scooterRides.length > 0;
    const filtered = getFilteredScooterRides();
    const hasFiltered = filtered.length > 0;

    scooterExportCsvBtn.disabled = !hasAny;
    scooterClearAllBtn.disabled = !hasAny;

    if (!hasAny) {
      scooterEmptyStateEl.querySelector("p").textContent = "No scooter rides logged yet.";
      scooterEmptyStateEl.querySelector("span").textContent =
        "Use the Live Ride Map or enter your ride details to record your first PrismZ1 trip.";
    } else if (!hasFiltered) {
      scooterEmptyStateEl.querySelector("p").textContent = "No matching rides.";
      scooterEmptyStateEl.querySelector("span").textContent =
        "Try switching the filter back to All.";
    }

    scooterEmptyStateEl.hidden = hasFiltered;
    scooterTableWrapEl.hidden = !hasFiltered;

    scooterRideTbody.replaceChildren();
    if (!hasFiltered) return;

    const rideDateGroups = new Map();
    for (const ride of filtered) {
      const key = ride.date || "Unknown";
      if (!rideDateGroups.has(key)) rideDateGroups.set(key, []);
      rideDateGroups.get(key).push(ride);
    }

    for (const [dateKey, dayRides] of rideDateGroups.entries()) {
      const dayDist = dayRides.reduce((sum, r) => sum + (Number(r.distanceKm) || 0), 0);
      const dayCost = dayRides.reduce((sum, r) => sum + (Number(r.elecCost) || 0), 0);

      const groupTr = document.createElement("tr");
      groupTr.className = "history-date-group-row";
      const groupTd = document.createElement("td");
      groupTd.colSpan = 7;
      const groupBar = document.createElement("div");
      groupBar.className = "history-date-group-bar";

      const groupTitle = document.createElement("span");
      groupTitle.className = "history-date-group-title";
      groupTitle.textContent = formatDisplayDate(dateKey);

      const groupMeta = document.createElement("span");
      groupMeta.className = "history-date-group-meta";
      groupMeta.textContent = `${dayRides.length} ride${dayRides.length === 1 ? "" : "s"} · ${formatNumber(dayDist, 2)} km · ${formatPeso(dayCost)}`;

      groupBar.append(groupTitle, groupMeta);
      groupTd.append(groupBar);
      groupTr.append(groupTd);
      scooterRideTbody.append(groupTr);

      let rideCardIndex = 0;
      for (const ride of dayRides) {
        const tr = document.createElement("tr");
        tr.className = rideCardIndex % 2 === 0 ? "trip-row-even" : "trip-row-odd";
        rideCardIndex += 1;
        const hasRoute = hasTripGpsRoute(ride);

        // Title on top, Date & Time underneath, then GPS badge & places
        const tdDate = document.createElement("td");
        const titleText = getTripDisplayTitle(ride, hasRoute, "Scooter Ride");
        const titleSpan = document.createElement("span");
        titleSpan.className = "trip-title-main";
        titleSpan.textContent = titleText;

        const dateTimeSpan = document.createElement("span");
        dateTimeSpan.className = "trip-datetime-sub";
        dateTimeSpan.textContent = `${formatDisplayDate(ride.date)} • ${formatDisplayTime(ride.time)}`;

        tdDate.append(titleSpan, dateTimeSpan);

        if (hasRoute) {
          const tagRow = document.createElement("div");
          tagRow.className = "tag-row";
          const gpsBadge = document.createElement("span");
          gpsBadge.className = "gps-tag";
          gpsBadge.textContent = "App GPS";
          tagRow.append(gpsBadge);
          tdDate.append(tagRow);
        }

        if (hasRoute && ride.route.places?.length) {
          const placesSummary = formatPlacesSummary(ride.route.places);
          if (placesSummary && placesSummary !== titleText) {
            const placesSpan = document.createElement("span");
            placesSpan.className = "places-preview";
            placesSpan.textContent = placesSummary;
            tdDate.append(placesSpan);
          }
        }

        // Speed Mode
        const tdMode = document.createElement("td");
        tdMode.dataset.label = "Mode";
        const modeBadge = document.createElement("span");
        modeBadge.className = "scooter-mode-badge";
        modeBadge.textContent = SCOOTER_MODES[ride.mode]?.label || "Speed 1";
        tdMode.append(modeBadge);

        // Distance & Avg Speed
        const tdDist = document.createElement("td");
        tdDist.dataset.label = "Distance";
        const distMain = document.createElement("span");
        distMain.className = "cell-main";
        distMain.textContent = `${formatNumber(ride.distanceKm, 2)} km`;
        tdDist.append(distMain);
        if (ride.avgSpeedKmh !== undefined && ride.avgSpeedKmh !== null) {
          const spdSub = document.createElement("span");
          spdSub.className = "cell-sub";
          spdSub.textContent = `Avg ${formatNumber(ride.avgSpeedKmh, 1)} km/h`;
          tdDist.append(spdSub);
        }

        // Battery Used
        const tdBatt = document.createElement("td");
        tdBatt.dataset.label = "Battery";
        const battMain = document.createElement("span");
        battMain.className = "cell-main";
        battMain.textContent = ride.batteryIsActual
          ? `${formatNumber(ride.batteryUsedPct, 0)}%`
          : `~${formatNumber(ride.batteryUsedPct, 1)}%`;
        const battSub = document.createElement("span");
        battSub.className = "cell-sub";
        battSub.textContent = ride.batteryIsActual ? "Actual" : "Estimated";
        tdBatt.append(battMain, battSub);

        // Electricity Cost
        const tdCost = document.createElement("td");
        tdCost.dataset.label = "Elec. Cost";
        const costMain = document.createElement("span");
        costMain.className = "scooter-cell-main";
        costMain.textContent = formatPeso(ride.elecCost);
        const costSub = document.createElement("span");
        costSub.className = "scooter-cell-sub";
        costSub.textContent = `${formatPeso(ride.costPerKm)}/km`;
        tdCost.append(costMain, costSub);

        // Savings vs Raize
        const tdVsRaize = document.createElement("td");
        tdVsRaize.dataset.label = "vs. Raize";
        const raizeRef = getRaizeReferenceCost(ride.distanceKm);
        if (raizeRef && raizeRef.totalCost !== null) {
          const saved = raizeRef.totalCost - ride.elecCost;
          const rMain = document.createElement("span");
          rMain.className = "cell-main";
          rMain.textContent = saved >= 0 ? `Save ${formatPeso(saved)}` : formatPeso(raizeRef.totalCost);
          const rSub = document.createElement("span");
          rSub.className = "cell-sub";
          rSub.textContent = `Raize ${formatPeso(raizeRef.totalCost)}`;
          tdVsRaize.append(rMain, rSub);
        } else {
          tdVsRaize.textContent = "—";
        }

        // Actions
        const tdActions = document.createElement("td");
        const actionsWrap = document.createElement("div");
        actionsWrap.className = "row-actions";

        if (hasRoute) {
          const mapBtn = document.createElement("button");
          mapBtn.type = "button";
          mapBtn.className = "btn-icon map-btn";
          mapBtn.textContent = "View Map";
          mapBtn.addEventListener("click", () => openRouteModal(ride, { isScooter: true }));
          actionsWrap.append(mapBtn);
        }

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "btn-icon";
        editBtn.textContent = "Edit";
        editBtn.addEventListener("click", () => startEditScooterRide(ride.id));

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "btn-icon delete";
        deleteBtn.textContent = "Delete";
        deleteBtn.addEventListener("click", () => deleteScooterRide(ride.id));

        actionsWrap.append(editBtn, deleteBtn);
        tdActions.append(actionsWrap);

        tr.append(tdDate, tdMode, tdDist, tdBatt, tdCost, tdVsRaize, tdActions);
        scooterRideTbody.append(tr);
      }
    }
  }

  function renderScooterRidesAll() {
    renderScooterStats();
    renderScooterRideHistory();
  }

  function startEditScooterRide(id) {
    const ride = scooterRides.find((item) => item.id === id);
    if (!ride) return;

    scooterEditingId = ride.id;
    scooterAttachedRoute = ride.route || null;
    updateScooterAttachedBanner();

    scooterRideDateInput.value = ride.date;
    scooterRideTimeInput.value = ride.time;
    const gpsLockedDist = Number(ride.route?.gpsDistanceKm);
    const hasGpsRoute = Boolean(ride.route?.points?.length);
    scooterRideDistanceInput.value = String(
      hasGpsRoute && Number.isFinite(gpsLockedDist) && gpsLockedDist > 0
        ? gpsLockedDist
        : ride.distanceKm
    );
    setScooterDistanceLock(hasGpsRoute);
    scooterRideModeSelect.value = SCOOTER_MODES[ride.mode] ? ride.mode : scooterMode;
    scooterRideBattUsedInput.value = ride.batteryIsActual ? String(ride.batteryUsedPct) : "";
    scooterRideKwhRateInput.value = Number(ride.kwhRate || scooterKwhRate).toFixed(2);
    scooterRideNoteInput.value = ride.note || "";

    scooterSubmitBtn.textContent = "Update Ride";
    scooterResetBtn.textContent = "Cancel Edit";
    clearScooterFormError();
    updateScooterRidePreview();
    setActiveTab("scooter");
    scooterRideForm.scrollIntoView({ behavior: "smooth", block: "nearest" });
    scooterRideDistanceInput.focus();
  }

  function deleteScooterRide(id) {
    scooterRides = scooterRides.filter((item) => item.id !== id);
    if (scooterEditingId === id) {
      resetScooterRideForm();
    }
    saveScooterRides();
    renderScooterRidesAll();
    cloudDeleteScooterRide(id);
    showToast("Scooter ride deleted");
  }

  function exportScooterRidesToCsv() {
    if (scooterRides.length === 0) return;

    const headers = [
      "Date",
      "Time",
      "Speed Mode",
      "Distance (km)",
      "Avg Speed (km/h)",
      "Max Speed (km/h)",
      "Battery Used (%)",
      "Battery Type",
      "Rate (PHP/kWh)",
      "Electricity Cost",
      "Cost / km",
      "Raize Est. Cost",
      "Saved vs Raize",
      "Places Visited",
      "Note",
    ];

    const rows = sortTripsNewestFirst(scooterRides).map((r) => {
      const raizeRef = getRaizeReferenceCost(r.distanceKm);
      const raizeCost = raizeRef?.totalCost ?? null;
      const saved = raizeCost !== null ? raizeCost - r.elecCost : null;
      return [
        r.date,
        r.time,
        SCOOTER_MODES[r.mode]?.label || "Speed 1",
        r.distanceKm.toFixed(2),
        r.avgSpeedKmh !== undefined && r.avgSpeedKmh !== null ? r.avgSpeedKmh.toFixed(1) : "",
        r.maxSpeedKmh !== undefined && r.maxSpeedKmh !== null ? r.maxSpeedKmh.toFixed(1) : "",
        r.batteryUsedPct.toFixed(1),
        r.batteryIsActual ? "Actual" : "Estimated",
        Number(r.kwhRate || scooterKwhRate).toFixed(2),
        r.elecCost.toFixed(2),
        r.costPerKm.toFixed(2),
        raizeCost !== null ? raizeCost.toFixed(2) : "",
        saved !== null ? saved.toFixed(2) : "",
        r.route?.places?.length
          ? r.route.places
              .map((p) =>
                p.type === "stop" && p.durationMs
                  ? `${p.name} (Stopped ${formatStopDuration(p.durationMs)})`
                  : p.name
              )
              .join(" -> ")
          : "",
        r.note || "",
      ];
    });

    const csvContent = [headers, ...rows]
      .map((row) => row.map(escapeCsvCell).join(","))
      .join("\r\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `prismz1-scooter-rides-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  scooterRideForm.addEventListener("submit", (event) => {
    event.preventDefault();
    clearScooterFormError();

    const date = scooterRideDateInput.value.trim();
    const time = scooterRideTimeInput.value.trim();
    const distanceKm = Number.parseFloat(scooterRideDistanceInput.value);
    const mode = SCOOTER_MODES[scooterRideModeSelect.value]
      ? scooterRideModeSelect.value
      : scooterMode;
    const rawBatt = scooterRideBattUsedInput.value.trim();
    const manualBatt = rawBatt === "" ? null : Number.parseFloat(rawBatt);
    const kwhRate = Number.parseFloat(scooterRideKwhRateInput.value);
    const note = scooterRideNoteInput.value.trim();

    if (!date || !time) {
      showScooterFormError("Please enter both the date and time of your ride.");
      return;
    }

    if (!Number.isFinite(distanceKm) || distanceKm <= 0) {
      showScooterFormError("Please enter a valid distance rode greater than 0.");
      scooterRideDistanceInput.focus();
      return;
    }

    if (manualBatt !== null && (!Number.isFinite(manualBatt) || manualBatt < 0 || manualBatt > 100)) {
      showScooterFormError("Battery used must be between 0 and 100%.");
      scooterRideBattUsedInput.focus();
      return;
    }

    if (!Number.isFinite(kwhRate) || kwhRate <= 0) {
      showScooterFormError("Please enter a valid electricity rate (₱/kWh) greater than 0.");
      scooterRideKwhRateInput.focus();
      return;
    }

    const wasEditing = Boolean(scooterEditingId);
    const existingRide = wasEditing
      ? scooterRides.find((item) => item.id === scooterEditingId)
      : null;
    const calc = computeScooterRideCosts(distanceKm, mode, kwhRate, manualBatt);

    const rideRecord = {
      id: scooterEditingId || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
      date,
      time,
      distanceKm,
      mode,
      kwhRate,
      batteryUsedPct: calc.batteryUsedPct,
      batteryIsActual: calc.batteryIsActual,
      elecCost: calc.elecCost,
      costPerKm: calc.costPerKm,
      avgSpeedKmh: existingRide?.avgSpeedKmh ?? null,
      maxSpeedKmh: existingRide?.maxSpeedKmh ?? null,
      note,
      route: scooterAttachedRoute || undefined,
    };

    if (wasEditing) {
      scooterRides = scooterRides.map((item) => (item.id === scooterEditingId ? rideRecord : item));
    } else {
      scooterRides.push(rideRecord);
    }

    saveScooterRides();
    renderScooterRidesAll();
    cloudUpsertScooterRide(rideRecord);
    resetScooterRideForm({ keepDefaults: true });
    showToast(wasEditing ? "Scooter ride updated" : "Ride saved to Scooter History");
  });

  [
    scooterRideDistanceInput,
    scooterRideModeSelect,
    scooterRideBattUsedInput,
    scooterRideKwhRateInput,
  ].forEach((el) => {
    el.addEventListener("input", () => {
      clearScooterFormError();
      updateScooterRidePreview();
    });
    el.addEventListener("change", () => {
      clearScooterFormError();
      updateScooterRidePreview();
    });
  });

  scooterSetNowBtn.addEventListener("click", setScooterCurrentDateTime);
  scooterResetBtn.addEventListener("click", () => resetScooterRideForm({ keepDefaults: true }));
  scooterClearAttachedBtn.addEventListener("click", () => {
    scooterAttachedRoute = null;
    updateScooterAttachedBanner();
  });
  if (scooterDistUnlockBtn) {
    scooterDistUnlockBtn.addEventListener("click", () => {
      setScooterDistanceLock(false);
      scooterRideDistanceInput.focus();
      showToast("Distance unlocked — app GPS is still recommended over scooter odometer");
    });
  }

  scooterFilterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      scooterActiveFilter = btn.dataset.scooterFilter;
      scooterFilterButtons.forEach((b) => b.classList.toggle("active", b === btn));
      renderScooterRideHistory();
    });
  });

  scooterExportCsvBtn.addEventListener("click", exportScooterRidesToCsv);
  scooterClearAllBtn.addEventListener("click", () => {
    if (scooterRides.length === 0) return;
    if (window.confirm("Clear all saved PrismZ1 Scooter rides?")) {
      scooterRides = [];
      saveScooterRides();
      resetScooterRideForm({ keepDefaults: true });
      renderScooterRidesAll();
      cloudClearAllScooterRides();
      showToast("All scooter rides cleared");
    }
  });

  // --- PrismZ1 Electric Scooter UI & Logic ---
  function renderScooterModeUi() {
    const modeInfo = SCOOTER_MODES[scooterMode] || SCOOTER_MODES["1"];
    scooterActiveModePill.textContent = modeInfo.label;
    scooterRangeLabelEl.textContent = `Remaining Range (${modeInfo.label})`;
    compareModeNameEl.textContent = modeInfo.label;
    if (!scooterEditingId) {
      scooterRideModeSelect.value = scooterMode;
    }
    scooterModeButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.mode === scooterMode);
    });
    updateScooterRemainingRange();
    updateScooterRidePreview();
  }

  function updateScooterRemainingRange() {
    const raw = scooterBatteryInput.value.trim();
    const pct = Number.parseFloat(raw);
    const modeInfo = SCOOTER_MODES[scooterMode] || SCOOTER_MODES["1"];
    if (raw !== "" && Number.isFinite(pct) && pct >= 0 && pct <= 100) {
      scooterRemainingRangeEl.textContent = `${(pct * modeInfo.kmPerPct).toFixed(2)} km`;
    } else {
      scooterRemainingRangeEl.textContent = "-- km";
    }
  }

  function renderScooterRateTable() {
    const fullChargeCost = SCOOTER_DEFAULT_FULL_COST * (scooterKwhRate / SCOOTER_DEFAULT_KWH_RATE);
    scooterFullChargeCostEl.textContent = formatPeso(fullChargeCost);
    scooterChargeRateLabelEl.textContent = `@ ${formatPeso(scooterKwhRate)}/kWh`;

    scooterRateTbody.replaceChildren();
    for (const modeKey of SCOOTER_MODE_ORDER) {
      const info = SCOOTER_MODES[modeKey];
      const fullRange = 100 * info.kmPerPct;
      const costPerKm = fullChargeCost / fullRange;
      const isActive = scooterMode === modeKey;

      const tr = document.createElement("tr");

      const tdName = document.createElement("td");
      tdName.textContent = info.label;

      const tdKmPct = document.createElement("td");
      tdKmPct.textContent = `${info.kmPerPct.toFixed(3)} km`;

      const tdRange = document.createElement("td");
      tdRange.textContent = `${fullRange.toFixed(1)} km`;

      const tdCost = document.createElement("td");
      tdCost.textContent = `${formatPeso(costPerKm)}/km`;

      const tdPick = document.createElement("td");
      const pickBtn = document.createElement("button");
      pickBtn.type = "button";
      pickBtn.className = `mode-select-chip ${isActive ? "active" : ""}`;
      pickBtn.textContent = isActive ? "Selected" : "Use";
      pickBtn.addEventListener("click", () => setScooterMode(modeKey));
      tdPick.append(pickBtn);

      tr.append(tdName, tdKmPct, tdRange, tdCost, tdPick);
      scooterRateTbody.append(tr);
    }
  }

  function renderScooterHistory() {
    scooterCheckHistoryEl.replaceChildren();
    if (!scooterHistory.length) {
      const p = document.createElement("p");
      p.className = "card-sub";
      p.textContent = "No battery checks yet.";
      scooterCheckHistoryEl.append(p);
      return;
    }
    for (const item of scooterHistory) {
      const card = document.createElement("div");
      card.className = "scooter-check-item";

      const meta = document.createElement("div");
      meta.className = "scooter-check-meta";
      meta.textContent = `${item.timestamp} - ${item.pct}%`;

      const dur = document.createElement("div");
      dur.className = "scooter-check-dur";
      dur.textContent = item.durationLabel;

      const fin = document.createElement("div");
      fin.className = "scooter-check-meta";
      fin.textContent = `(${item.finishLabel})`;

      card.append(meta, dur, fin);
      scooterCheckHistoryEl.append(card);
    }
  }

  function updateScooterTripSimulator() {
    const dist = Number.parseFloat(compareDistanceInput.value);
    const kml = Number.parseFloat(compareRaizeKmlInput.value);
    const gasPrice = Number.parseFloat(priceInput.value) || 62.5;
    const maintRate = Number.parseFloat(maintRateInput.value) || 1.6;

    const scooterEst = computeScooterTripEstimate(dist);
    if (!scooterEst) {
      compareScooterCostEl.textContent = "--";
      compareScooterBattEl.textContent = "Uses --% battery";
      compareRaizeCostEl.textContent = "--";
      compareRaizeSavingsEl.textContent = "Enter distance to compare";
      return;
    }

    compareScooterCostEl.textContent = formatPeso(scooterEst.cost);
    compareScooterBattEl.textContent = `Uses ${scooterEst.battPctUsed.toFixed(1)}% battery (${formatPeso(scooterEst.costPerKm)}/km)`;

    if (Number.isFinite(kml) && kml > 0) {
      const raizeCosts = computeOperatingCosts(dist, kml, gasPrice, maintRate);
      compareRaizeCostEl.textContent = formatPeso(raizeCosts.totalCost);
      const savedTotal = raizeCosts.totalCost - scooterEst.cost;
      const savedGas = raizeCosts.gasCost - scooterEst.cost;
      compareRaizeSavingsEl.textContent =
        savedTotal >= 0
          ? `Scooter saves ${formatPeso(savedTotal)} total (${formatPeso(savedGas)} vs gas @ ${formatPeso(gasPrice)}/L)`
          : `Gas ${formatPeso(raizeCosts.gasCost)} + Maint ${formatPeso(raizeCosts.maintCost)}`;
    } else {
      compareRaizeCostEl.textContent = "--";
      compareRaizeSavingsEl.textContent = "Enter Raize km/L to compare";
    }
  }

  function renderScooterUi() {
    renderScooterModeUi();
    renderScooterRateTable();
    renderScooterHistory();
    updateScooterTripSimulator();
  }

  function setScooterMode(nextMode) {
    if (!SCOOTER_MODES[nextMode]) return;
    scooterMode = nextMode;
    try {
      localStorage.setItem(SCOOTER_MODE_KEY, scooterMode);
    } catch {
      // Ignore storage failures
    }
    scheduleSettingsSync();
    renderScooterUi();
    renderAll();
    updatePreview();
  }

  function calculateScooterCharge() {
    const rawPct = scooterBatteryInput.value.trim();
    const pct = Number.parseFloat(rawPct);
    if (rawPct === "" || !Number.isFinite(pct) || pct < 0 || pct > 100) {
      showToast("Enter a battery percentage between 0 and 100");
      scooterBatteryInput.focus();
      return;
    }

    const rate = Number.parseFloat(scooterKwhRateInput.value);
    if (!Number.isFinite(rate) || rate <= 0) {
      showToast("Enter a valid electricity rate (₱/kWh)");
      scooterKwhRateInput.focus();
      return;
    }

    const baseMin = interpolateScooterMinutes(pct);
    const totalMin = baseMin + SCOOTER_BUFFER_MINUTES;
    const chargeCost = Math.round(computeScooterChargeCost(pct, rate) * 100) / 100;
    const now = new Date();
    const finish = new Date(now.getTime() + totalMin * 60000);
    const finishStr = formatClock12(finish);

    scooterChargeTimeEl.textContent = formatScooterDurationSpaced(totalMin);
    scooterFinishAtEl.textContent = `Finishes at ${finishStr}`;
    scooterChargeCostEl.textContent = formatPeso(chargeCost);
    scooterChargeRateLabelEl.textContent = `@ ${formatPeso(rate)}/kWh`;
    updateScooterRemainingRange();

    scooterHistory = [
      {
        id: Date.now(),
        pct,
        timestamp: formatClock12(now),
        durationLabel: formatScooterDurationCompact(totalMin),
        finishLabel: finishStr,
      },
      ...scooterHistory,
    ].slice(0, 4);

    try {
      localStorage.setItem(SCOOTER_HISTORY_KEY, JSON.stringify(scooterHistory));
    } catch {
      // Ignore storage failures
    }
    renderScooterHistory();
  }

  scooterModeButtons.forEach((btn) => {
    btn.addEventListener("click", () => setScooterMode(btn.dataset.mode));
  });

  scooterBatteryInput.addEventListener("input", updateScooterRemainingRange);
  scooterBatteryInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      calculateScooterCharge();
    }
  });

  scooterKwhRateInput.addEventListener("input", () => {
    const val = Number.parseFloat(scooterKwhRateInput.value);
    if (Number.isFinite(val) && val > 0) {
      scooterKwhRate = val;
      if (!scooterEditingId) {
        scooterRideKwhRateInput.value = scooterKwhRate.toFixed(2);
      }
      try {
        localStorage.setItem(SCOOTER_KWH_KEY, String(scooterKwhRate));
      } catch {
        // Ignore storage failures
      }
      scheduleSettingsSync();
      renderScooterRateTable();
      updateScooterTripSimulator();
      updateScooterRidePreview();
      renderAll();
      updatePreview();
    }
  });

  scooterCalcBtn.addEventListener("click", calculateScooterCharge);
  scooterClearBtn.addEventListener("click", () => {
    scooterBatteryInput.value = "";
    scooterChargeTimeEl.textContent = "-- H -- M";
    scooterFinishAtEl.textContent = "Finishes at --:-- --";
    scooterChargeCostEl.textContent = "--";
    updateScooterRemainingRange();
  });

  [compareDistanceInput, compareRaizeKmlInput].forEach((inputEl) => {
    inputEl.addEventListener("input", updateScooterTripSimulator);
  });

  useLatestRaizeBtn.addEventListener("click", () => {
    if (!trips.length) {
      showToast("No Raize trips logged yet");
      return;
    }
    const latest = sortTripsNewestFirst(trips)[0];
    compareDistanceInput.value = String(latest.distanceKm);
    if (latest.avgKml !== null && Number.isFinite(latest.avgKml)) {
      compareRaizeKmlInput.value = String(latest.avgKml);
    }
    updateScooterTripSimulator();
  });

  // --- Point A to Point B Open-Source Directions (Car, Motorcycle, Bus/Commute, Walk) ---
  const directionsState = {
    raize: {
      open: false,
      mode: "car",
      origin: null,
      destination: null,
      pickingField: null,
      route: null,
      layers: { casing: null, line: null, extraLines: [], originMarker: null, destMarker: null },
    },
    scooter: {
      open: false,
      mode: "motorcycle",
      origin: null,
      destination: null,
      pickingField: null,
      route: null,
      layers: { casing: null, line: null, extraLines: [], originMarker: null, destMarker: null },
    },
  };

  function getDirectionsUi(vehicle = "raize") {
    const p = vehicle === "scooter" ? "scooter" : "raize";
    return {
      panel: document.getElementById(`${p}-directions-panel`),
      toggleBtn: vehicle === "scooter" ? scooterMapDirectionsBtn : mapDirectionsBtn,
      toggleFab: vehicle === "scooter" ? scooterMapDirectionsFab : mapDirectionsFab,
      closeBtn: document.getElementById(`${p}-dir-close-btn`),
      modeBtns: document.querySelectorAll(`.dir-mode-btn[data-dir-vehicle="${p}"]`),
      originInput: document.getElementById(`${p}-dir-origin`),
      destInput: document.getElementById(`${p}-dir-dest`),
      originSuggestions: document.getElementById(`${p}-dir-origin-suggestions`),
      destSuggestions: document.getElementById(`${p}-dir-dest-suggestions`),
      myLocBtn: document.getElementById(`${p}-dir-my-loc-btn`),
      pickABtn: document.getElementById(`${p}-dir-pick-a-btn`),
      pickBBtn: document.getElementById(`${p}-dir-pick-b-btn`),
      swapBtn: document.getElementById(`${p}-dir-swap-btn`),
      goBtn: document.getElementById(`${p}-dir-go-btn`),
      clearBtn: document.getElementById(`${p}-dir-clear-btn`),
      statusEl: document.getElementById(`${p}-dir-status`),
      resultCard: document.getElementById(`${p}-dir-result`),
      summaryEl: document.getElementById(`${p}-dir-summary`),
      metaEl: document.getElementById(`${p}-dir-meta`),
      stepsBtn: document.getElementById(`${p}-dir-steps-btn`),
      useDistBtn: document.getElementById(`${p}-dir-use-dist-btn`),
      sakayLink: document.getElementById(`${p}-dir-sakay-link`),
      wazeLink: document.getElementById(`${p}-dir-waze-link`),
      stepsList: document.getElementById(`${p}-dir-steps-list`),
      pickBanner: vehicle === "scooter" ? scooterPickBannerEl : raizePickBannerEl,
    };
  }

  function setDirectionsPickMode(vehicle, field) {
    const state = directionsState[vehicle];
    const ui = getDirectionsUi(vehicle);
    state.pickingField = state.pickingField === field ? null : field;
    if (ui.pickABtn) ui.pickABtn.classList.toggle("picking", state.pickingField === "origin");
    if (ui.pickBBtn) ui.pickBBtn.classList.toggle("picking", state.pickingField === "destination");
    if (ui.pickBanner) {
      if (state.pickingField === "origin") {
        ui.pickBanner.textContent = "Tap anywhere on the map to set Point A (Start)";
        ui.pickBanner.hidden = false;
      } else if (state.pickingField === "destination") {
        ui.pickBanner.textContent = "Tap anywhere on the map to set Point B (Destination)";
        ui.pickBanner.hidden = false;
      } else {
        ui.pickBanner.hidden = true;
      }
    }
    if (state.pickingField && !trackerMaps[vehicle].map) {
      initIdleMap(vehicle);
    }
  }

  function toggleDirectionsPanel(vehicle = "raize", forceOpen) {
    const state = directionsState[vehicle];
    const ui = getDirectionsUi(vehicle);
    if (!ui.panel) return;
    state.open = typeof forceOpen === "boolean" ? forceOpen : !state.open;
    ui.panel.hidden = !state.open;
    if (ui.toggleFab) ui.toggleFab.classList.toggle("active", state.open);
    if (ui.toggleBtn) ui.toggleBtn.textContent = state.open ? "Hide Dir." : "Directions";
    if (!state.open) {
      setDirectionsPickMode(vehicle, null);
    } else {
      if (!trackerMaps[vehicle].map) {
        initIdleMap(vehicle);
      }
      // Pre-fill Point A with current GPS location if available and empty
      if (!state.origin && lastKnownLocation) {
        setDirectionPoint(vehicle, "origin", {
          lat: lastKnownLocation.lat,
          lng: lastKnownLocation.lng,
          label: "My Current Location",
        });
      }
    }
    setTimeout(() => trackerMaps[vehicle].map && trackerMaps[vehicle].map.invalidateSize(), 80);
  }

  function createDirectionPinIcon(letter) {
    return window.L.divIcon({
      className: "",
      html: `<div class="dir-map-pin ${letter === "A" ? "pin-a" : "pin-b"}">${letter}</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });
  }

  function syncDirectionMarkers(vehicle) {
    const state = directionsState[vehicle];
    const mapState = trackerMaps[vehicle];
    if (!mapState.map || typeof window.L === "undefined") return;

    if (state.origin) {
      if (!state.layers.originMarker) {
        const m = window.L.marker([state.origin.lat, state.origin.lng], {
          icon: createDirectionPinIcon("A"),
          draggable: true,
        })
          .bindPopup("Point A (Start) — drag to adjust")
          .addTo(mapState.map);
        m.on("dragend", async () => {
          const pos = m.getLatLng();
          const name = await reverseGeocode(pos.lat, pos.lng);
          setDirectionPoint(vehicle, "origin", { lat: pos.lat, lng: pos.lng, label: name }, false);
          if (state.destination) calculateDirections(vehicle);
        });
        state.layers.originMarker = m;
      } else {
        state.layers.originMarker.setLatLng([state.origin.lat, state.origin.lng]);
      }
    } else if (state.layers.originMarker) {
      state.layers.originMarker.remove();
      state.layers.originMarker = null;
    }

    if (state.destination) {
      if (!state.layers.destMarker) {
        const m = window.L.marker([state.destination.lat, state.destination.lng], {
          icon: createDirectionPinIcon("B"),
          draggable: true,
        })
          .bindPopup("Point B (Destination) — drag to adjust")
          .addTo(mapState.map);
        m.on("dragend", async () => {
          const pos = m.getLatLng();
          const name = await reverseGeocode(pos.lat, pos.lng);
          setDirectionPoint(vehicle, "destination", { lat: pos.lat, lng: pos.lng, label: name }, false);
          if (state.origin) calculateDirections(vehicle);
        });
        state.layers.destMarker = m;
      } else {
        state.layers.destMarker.setLatLng([state.destination.lat, state.destination.lng]);
      }
    } else if (state.layers.destMarker) {
      state.layers.destMarker.remove();
      state.layers.destMarker = null;
    }
  }

  function setDirectionPoint(vehicle, field, point, autoPan = true) {
    const state = directionsState[vehicle];
    const ui = getDirectionsUi(vehicle);
    if (!trackerMaps[vehicle].map) initIdleMap(vehicle);

    if (field === "origin") {
      state.origin = point;
      if (ui.originInput) ui.originInput.value = point ? point.label : "";
      if (ui.originSuggestions) ui.originSuggestions.hidden = true;
    } else {
      state.destination = point;
      if (ui.destInput) ui.destInput.value = point ? point.label : "";
      if (ui.destSuggestions) ui.destSuggestions.hidden = true;
    }

    syncDirectionMarkers(vehicle);
    if (autoPan && point && trackerMaps[vehicle].map) {
      trackerMaps[vehicle].map.panTo([point.lat, point.lng], { animate: true });
    }
  }

  async function handleDirectionsMapClick(vehicle, latlng) {
    const state = directionsState[vehicle];
    if (!state.pickingField) return;
    const field = state.pickingField;
    setDirectionsPickMode(vehicle, null);

    const tempLabel = `${latlng.lat.toFixed(5)}, ${latlng.lng.toFixed(5)}`;
    setDirectionPoint(vehicle, field, { lat: latlng.lat, lng: latlng.lng, label: tempLabel }, false);

    const resolved = await reverseGeocode(latlng.lat, latlng.lng);
    if (field === "origin" && state.origin) {
      state.origin.label = resolved;
      const ui = getDirectionsUi(vehicle);
      if (ui.originInput) ui.originInput.value = resolved;
    } else if (field === "destination" && state.destination) {
      state.destination.label = resolved;
      const ui = getDirectionsUi(vehicle);
      if (ui.destInput) ui.destInput.value = resolved;
    }

    if (state.origin && state.destination) {
      calculateDirections(vehicle);
    }
  }

  function clearDirectionRouteLines(vehicle) {
    const state = directionsState[vehicle];
    if (state.layers.casing) {
      state.layers.casing.remove();
      state.layers.casing = null;
    }
    if (state.layers.line) {
      state.layers.line.remove();
      state.layers.line = null;
    }
    state.layers.extraLines.forEach((l) => l.remove());
    state.layers.extraLines = [];
  }

  function clearDirections(vehicle) {
    const state = directionsState[vehicle];
    const ui = getDirectionsUi(vehicle);
    state.origin = null;
    state.destination = null;
    state.route = null;
    setDirectionsPickMode(vehicle, null);
    clearDirectionRouteLines(vehicle);
    syncDirectionMarkers(vehicle);
    if (ui.originInput) ui.originInput.value = "";
    if (ui.destInput) ui.destInput.value = "";
    if (ui.originSuggestions) ui.originSuggestions.hidden = true;
    if (ui.destSuggestions) ui.destSuggestions.hidden = true;
    if (ui.resultCard) ui.resultCard.hidden = true;
    if (ui.stepsList) {
      ui.stepsList.hidden = true;
      ui.stepsList.replaceChildren();
    }
    if (ui.statusEl) ui.statusEl.textContent = "Search or tap Pin to pick A & B on map";
  }

  async function searchPlacesOpenSource(query) {
    const trimmed = query.trim();
    if (trimmed.length < 2) return [];
    const biasLat = lastKnownLocation ? lastKnownLocation.lat : 14.5995;
    const biasLng = lastKnownLocation ? lastKnownLocation.lng : 120.9842;

    // 1) Try Photon (fast OSM search, CORS-friendly, no API key)
    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 4500);
      const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(
        trimmed
      )}&limit=5&lat=${biasLat.toFixed(4)}&lon=${biasLng.toFixed(4)}`;
      const res = await fetch(url, { signal: controller.signal });
      window.clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        const feats = Array.isArray(data?.features) ? data.features : [];
        if (feats.length > 0) {
          return feats.map((f) => {
            const p = f.properties || {};
            const [lng, lat] = f.geometry?.coordinates || [0, 0];
            const main = p.name || p.street || p.city || trimmed;
            const subParts = [p.street !== main ? p.street : null, p.city || p.county, p.state, p.country]
              .filter(Boolean);
            return {
              lat,
              lng,
              main,
              sub: subParts.join(", "),
              label: subParts.length ? `${main}, ${subParts.slice(0, 2).join(", ")}` : main,
            };
          });
        }
      }
    } catch {
      // Fall through to Nominatim
    }

    // 2) Fallback: OpenStreetMap Nominatim
    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 5000);
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
        trimmed
      )}&limit=5&countrycodes=ph`;
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      window.clearTimeout(timer);
      if (!res.ok) return [];
      const rows = await res.json();
      if (!Array.isArray(rows)) return [];
      return rows.map((r) => {
        const parts = String(r.display_name || "").split(",").map((s) => s.trim());
        const main = parts[0] || trimmed;
        const sub = parts.slice(1, 4).join(", ");
        return {
          lat: Number.parseFloat(r.lat),
          lng: Number.parseFloat(r.lon),
          main,
          sub,
          label: sub ? `${main}, ${sub}` : main,
        };
      });
    } catch {
      return [];
    }
  }

  async function fetchOsrmRoute(origin, dest, profile = "car") {
    const coordStr = `${origin.lng},${origin.lat};${dest.lng},${dest.lat}`;
    const endpoints =
      profile === "walk"
        ? [
            `https://routing.openstreetmap.de/routed-foot/route/v1/foot/${coordStr}?overview=full&geometries=geojson&steps=true`,
            `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson&steps=true`,
          ]
        : [
            `https://routing.openstreetmap.de/routed-car/route/v1/driving/${coordStr}?overview=full&geometries=geojson&steps=true`,
            `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson&steps=true`,
          ];

    for (let i = 0; i < endpoints.length; i += 1) {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 6500);
      try {
        const res = await fetch(endpoints[i], { signal: controller.signal });
        window.clearTimeout(timer);
        if (!res.ok) continue;
        const data = await res.json();
        const route = data?.routes?.[0];
        const coords = route?.geometry?.coordinates;
        if (!Array.isArray(coords) || coords.length < 2) continue;
        return {
          distanceKm: Number(route.distance) / 1000,
          durationSec: Number(route.duration),
          latLngs: coords.map(([lng, lat]) => [lat, lng]),
          legs: Array.isArray(route.legs) ? route.legs : [],
          usedCarFallbackForWalk: profile === "walk" && i === 1,
        };
      } catch {
        window.clearTimeout(timer);
      }
    }
    return null;
  }

  async function findNearestTransitStop(lat, lng) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3800);
    try {
      const query = `[out:json][timeout:4];(node["highway"="bus_stop"](around:650,${lat},${lng});node["public_transport"~"platform|stop_position|station"](around:650,${lat},${lng});node["railway"~"station|halt"](around:850,${lat},${lng}););out body 6;`;
      const res = await fetch("https://overpass-api.de/api/interpreter", {
        method: "POST",
        body: `data=${encodeURIComponent(query)}`,
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        signal: controller.signal,
      });
      window.clearTimeout(timer);
      if (!res.ok) return null;
      const data = await res.json();
      const els = Array.isArray(data?.elements) ? data.elements : [];
      if (!els.length) return null;
      let best = null;
      let bestDist = Infinity;
      for (const el of els) {
        if (!Number.isFinite(el.lat) || !Number.isFinite(el.lon)) continue;
        const d = haversineKm(lat, lng, el.lat, el.lon);
        const name = el.tags?.name || el.tags?.ref || (el.tags?.railway ? "Train Station" : "Bus / Jeepney Stop");
        if (d < bestDist) {
          bestDist = d;
          best = {
            lat: el.lat,
            lng: el.lon,
            name,
            distKm: d,
            isRail: Boolean(el.tags?.railway),
          };
        }
      }
      return best;
    } catch {
      window.clearTimeout(timer);
      return null;
    }
  }

  function formatEtaMinutes(minutes) {
    const mins = Math.max(1, Math.round(minutes));
    if (mins < 60) return `${mins} min`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m === 0 ? `${h} hr` : `${h} hr ${m} min`;
  }

  function buildOsrmStepInstructions(legs) {
    const items = [];
    for (const leg of legs) {
      const steps = Array.isArray(leg.steps) ? leg.steps : [];
      for (const step of steps) {
        const m = step.maneuver || {};
        const road = step.name || step.ref || "unnamed road";
        const distM = Math.round(Number(step.distance) || 0);
        const distLabel = distM >= 1000 ? `${(distM / 1000).toFixed(2)} km` : `${distM} m`;
        let action = "Continue";
        if (m.type === "depart") action = `Start on ${road}`;
        else if (m.type === "arrive") action = "Arrive at destination";
        else if (m.type === "turn" || m.type === "end of road" || m.type === "fork") {
          const mod = m.modifier ? `${m.modifier} ` : "";
          action = `Turn ${mod}onto ${road}`;
        } else if (m.type === "roundabout" || m.type === "rotary") {
          action = `Take roundabout exit onto ${road}`;
        } else if (m.type === "merge" || m.type === "on ramp" || m.type === "off ramp") {
          action = `Take ${m.type} onto ${road}`;
        } else {
          action = `Continue on ${road}`;
        }
        items.push({ action, detail: distM > 0 ? distLabel : "" });
      }
    }
    return items;
  }

  function estimatePhCommuteFares(distanceKm) {
    const jeepTrad = 13 + Math.max(0, distanceKm - 4) * 1.8;
    const jeepMod = 15 + Math.max(0, distanceKm - 4) * 2.2;
    const busAircon = 15 + Math.max(0, distanceKm - 5) * 2.65;
    return {
      jeepMin: Math.round(jeepTrad),
      jeepMax: Math.round(jeepMod),
      busEst: Math.round(busAircon),
    };
  }

  async function calculateDirections(vehicle = "raize") {
    const state = directionsState[vehicle];
    const ui = getDirectionsUi(vehicle);
    if (!ui.panel) return;

    // If user typed text without clicking a suggestion, geocode it automatically
    if (!state.origin && ui.originInput?.value.trim()) {
      const hits = await searchPlacesOpenSource(ui.originInput.value);
      if (hits[0]) setDirectionPoint(vehicle, "origin", hits[0], false);
    }
    if (!state.destination && ui.destInput?.value.trim()) {
      const hits = await searchPlacesOpenSource(ui.destInput.value);
      if (hits[0]) setDirectionPoint(vehicle, "destination", hits[0], false);
    }

    if (!state.origin || !state.destination) {
      if (ui.statusEl) ui.statusEl.textContent = "Please set both Point A and Point B first.";
      showToast("Set both Point A and Point B");
      return;
    }

    if (!trackerMaps[vehicle].map) initIdleMap(vehicle);
    const map = trackerMaps[vehicle].map;
    if (ui.statusEl) ui.statusEl.textContent = "Calculating open-source route...";
    if (ui.goBtn) ui.goBtn.disabled = true;

    const mode = state.mode;
    const osrmProfile = mode === "walk" ? "walk" : "car";
    const route = await fetchOsrmRoute(state.origin, state.destination, osrmProfile);

    if (ui.goBtn) ui.goBtn.disabled = false;
    if (!route) {
      if (ui.statusEl) ui.statusEl.textContent = "Could not fetch route right now. Try again.";
      showToast("Route service unavailable — please try again");
      return;
    }

    clearDirectionRouteLines(vehicle);
    const modeColors = {
      car: { line: "#2563eb", casing: "#1e3a8a" },
      motorcycle: { line: "#16a34a", casing: "#14532d" },
      commute: { line: "#7c3aed", casing: "#4c1d95" },
      walk: { line: "#0ea5e9", casing: "#0369a1" },
    };
    const palette = modeColors[mode] || modeColors.car;

    state.layers.casing = window.L.polyline(route.latLngs, {
      pane: "routePane",
      color: palette.casing,
      weight: mode === "walk" ? 6 : 8,
      opacity: 0.72,
      lineJoin: "round",
      lineCap: "round",
    }).addTo(map);

    state.layers.line = window.L.polyline(route.latLngs, {
      pane: "routePane",
      color: palette.line,
      weight: mode === "walk" ? 3.5 : 4.8,
      opacity: 0.96,
      dashArray: mode === "walk" ? "7 7" : null,
      lineJoin: "round",
      lineCap: "round",
    }).addTo(map);

    syncDirectionMarkers(vehicle);
    const bounds = window.L.latLngBounds(route.latLngs);
    map.fitBounds(bounds, { padding: [46, 46] });

    const distKm = route.distanceKm;
    let etaMin = route.durationSec / 60;
    let metaText = "";
    let stepItems = buildOsrmStepInstructions(route.legs);

    if (mode === "car") {
      // PH urban traffic buffer (~1.15x raw OSRM free-flow)
      etaMin = Math.max(1, etaMin * 1.15);
      const raizeEst = getRaizeReferenceCost(distKm);
      metaText =
        raizeEst && raizeEst.totalCost !== null
          ? `Car route · Est. Raize cost: ${formatPeso(raizeEst.totalCost)} (Gas + Maint)`
          : "Car route (OpenStreetMap OSRM)";
    } else if (mode === "motorcycle") {
      etaMin = Math.max(1, etaMin * 0.85);
      const scEst = computeScooterTripEstimate(distKm);
      metaText = scEst
        ? `Motorcycle / E-Scooter · PrismZ1 (${scEst.modeLabel}): ~${scEst.battPctUsed.toFixed(1)}% batt (${formatPeso(scEst.cost)})`
        : "Motorcycle / Scooter route";
    } else if (mode === "walk") {
      if (route.usedCarFallbackForWalk) {
        etaMin = (distKm / 4.8) * 60;
      }
      const stepsEst = Math.round(distKm * 1310);
      metaText = `Walk · ~${stepsEst.toLocaleString()} steps`;
    } else if (mode === "commute") {
      // Query nearby public transit stops (bus/jeepney/MRT/LRT) in parallel
      const [boardStop, alightStop] = await Promise.all([
        findNearestTransitStop(state.origin.lat, state.origin.lng),
        findNearestTransitStop(state.destination.lat, state.destination.lng),
      ]);
      const fares = estimatePhCommuteFares(distKm);
      const walkAccessKm = (boardStop?.distKm || 0.25) + (alightStop?.distKm || 0.25);
      const rideKm = Math.max(0.3, distKm - walkAccessKm);
      etaMin = (walkAccessKm / 4.5) * 60 + 6 + (rideKm / 15.5) * 60;

      const majorRoads = [];
      for (const leg of route.legs) {
        for (const s of leg.steps || []) {
          if (s.name && s.distance >= 350 && !majorRoads.includes(s.name)) {
            majorRoads.push(s.name);
          }
        }
      }
      const corridorText = majorRoads.slice(0, 3).join(" → ") || "main transit road";
      metaText = `Jeepney ~₱${fares.jeepMin}–₱${fares.jeepMax} · Bus ~₱${fares.busEst} · via ${corridorText}`;

      const boardLabel = boardStop
        ? `${boardStop.name} (~${Math.round(boardStop.distKm * 1000)} m walk)`
        : "nearest main road jeepney / bus stop";
      const alightLabel = alightStop
        ? `${alightStop.name} (~${Math.round(alightStop.distKm * 1000)} m to destination)`
        : "stop nearest to destination";

      stepItems = [
        { action: `Walk to ${boardLabel}`, detail: "Access leg" },
        {
          action: `Board Bus / Jeepney / UV along ${corridorText}`,
          detail: `~${rideKm.toFixed(1)} km · Jeep ₱${fares.jeepMin}–₱${fares.jeepMax} / Bus ₱${fares.busEst}`,
        },
        { action: `Alight at ${alightLabel}`, detail: "Egress leg" },
        { action: "Tip: Tap Sakay.ph for exact PH jeepney/bus route numbers & transfers", detail: "" },
      ];

      // Draw dashed access/egress lines to nearest transit stops if found
      if (boardStop) {
        const w1 = window.L.polyline(
          [
            [state.origin.lat, state.origin.lng],
            [boardStop.lat, boardStop.lng],
          ],
          { pane: "routePane", color: "#0ea5e9", weight: 3, dashArray: "5 6", opacity: 0.9 }
        ).addTo(map);
        state.layers.extraLines.push(w1);
      }
      if (alightStop) {
        const w2 = window.L.polyline(
          [
            [alightStop.lat, alightStop.lng],
            [state.destination.lat, state.destination.lng],
          ],
          { pane: "routePane", color: "#0ea5e9", weight: 3, dashArray: "5 6", opacity: 0.9 }
        ).addTo(map);
        state.layers.extraLines.push(w2);
      }
    }

    state.route = { distanceKm: distKm, etaMin, mode, stepItems };

    if (ui.summaryEl) {
      ui.summaryEl.textContent = `${distKm.toFixed(2)} km · ${formatEtaMinutes(etaMin)}`;
    }
    if (ui.metaEl) ui.metaEl.textContent = metaText;
    if (ui.resultCard) ui.resultCard.hidden = false;
    if (ui.statusEl) ui.statusEl.textContent = "Drag A or B pins on the map to adjust route";

    if (ui.stepsList) {
      ui.stepsList.replaceChildren();
      for (const st of stepItems) {
        const li = document.createElement("li");
        const strong = document.createElement("strong");
        strong.textContent = st.action;
        li.append(strong);
        if (st.detail) {
          li.append(document.createTextNode(` — ${st.detail}`));
        }
        ui.stepsList.append(li);
      }
      ui.stepsList.hidden = mode !== "commute";
    }

    if (ui.sakayLink) {
      if (mode === "commute") {
        ui.sakayLink.href = `https://sakay.ph/app/trip?from=${state.origin.lat.toFixed(
          6
        )},${state.origin.lng.toFixed(6)}&to=${state.destination.lat.toFixed(
          6
        )},${state.destination.lng.toFixed(6)}`;
        ui.sakayLink.hidden = false;
      } else {
        ui.sakayLink.hidden = true;
      }
    }

    if (ui.wazeLink) {
      if (mode === "car" || mode === "motorcycle") {
        ui.wazeLink.href = `https://waze.com/ul?ll=${state.destination.lat.toFixed(
          6
        )},${state.destination.lng.toFixed(6)}&navigate=yes`;
        ui.wazeLink.hidden = false;
      } else {
        ui.wazeLink.hidden = true;
      }
    }
  }

  function bindDirectionsAutocomplete(vehicle, field, inputEl, suggestionsEl) {
    if (!inputEl || !suggestionsEl) return;
    let debounceId = null;

    inputEl.addEventListener("input", () => {
      const state = directionsState[vehicle];
      if (field === "origin") state.origin = null;
      else state.destination = null;

      if (debounceId) window.clearTimeout(debounceId);
      const val = inputEl.value.trim();
      if (val.length < 2) {
        suggestionsEl.hidden = true;
        suggestionsEl.replaceChildren();
        return;
      }
      debounceId = window.setTimeout(async () => {
        const results = await searchPlacesOpenSource(val);
        suggestionsEl.replaceChildren();
        if (!results.length) {
          suggestionsEl.hidden = true;
          return;
        }
        for (const item of results) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "dir-suggestion-item";
          const mainSpan = document.createElement("span");
          mainSpan.textContent = item.main;
          btn.append(mainSpan);
          if (item.sub) {
            const subSpan = document.createElement("span");
            subSpan.className = "dir-suggestion-sub";
            subSpan.textContent = item.sub;
            btn.append(subSpan);
          }
          btn.addEventListener("click", () => {
            setDirectionPoint(vehicle, field, item, true);
            if (directionsState[vehicle].origin && directionsState[vehicle].destination) {
              calculateDirections(vehicle);
            }
          });
          suggestionsEl.append(btn);
        }
        suggestionsEl.hidden = false;
      }, 320);
    });

    inputEl.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        suggestionsEl.hidden = true;
        calculateDirections(vehicle);
      }
    });
  }

  function initDirectionsUi() {
    ["raize", "scooter"].forEach((vehicle) => {
      const ui = getDirectionsUi(vehicle);
      if (!ui.panel) return;

      if (ui.toggleBtn) ui.toggleBtn.addEventListener("click", () => toggleDirectionsPanel(vehicle));
      if (ui.toggleFab) ui.toggleFab.addEventListener("click", () => toggleDirectionsPanel(vehicle));
      if (ui.closeBtn) ui.closeBtn.addEventListener("click", () => toggleDirectionsPanel(vehicle, false));

      ui.modeBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const mode = btn.dataset.dirMode;
          directionsState[vehicle].mode = mode;
          ui.modeBtns.forEach((b) => b.classList.toggle("active", b === btn));
          if (directionsState[vehicle].origin && directionsState[vehicle].destination) {
            calculateDirections(vehicle);
          }
        });
      });

      bindDirectionsAutocomplete(vehicle, "origin", ui.originInput, ui.originSuggestions);
      bindDirectionsAutocomplete(vehicle, "destination", ui.destInput, ui.destSuggestions);

      if (ui.myLocBtn) {
        ui.myLocBtn.addEventListener("click", () => {
          if (lastKnownLocation) {
            setDirectionPoint(vehicle, "origin", {
              lat: lastKnownLocation.lat,
              lng: lastKnownLocation.lng,
              label: "My Current Location",
            });
            if (directionsState[vehicle].destination) calculateDirections(vehicle);
            return;
          }
          if (!navigator.geolocation) {
            showToast("Geolocation is not supported on this device");
            return;
          }
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              applyIdleLocationUpdate(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
              setDirectionPoint(vehicle, "origin", {
                lat: pos.coords.latitude,
                lng: pos.coords.longitude,
                label: "My Current Location",
              });
              if (directionsState[vehicle].destination) calculateDirections(vehicle);
            },
            () => showToast("Allow location access to use My Location"),
            { enableHighAccuracy: true, timeout: 8000 }
          );
        });
      }

      if (ui.pickABtn) {
        ui.pickABtn.addEventListener("click", () => setDirectionsPickMode(vehicle, "origin"));
      }
      if (ui.pickBBtn) {
        ui.pickBBtn.addEventListener("click", () => setDirectionsPickMode(vehicle, "destination"));
      }

      if (ui.swapBtn) {
        ui.swapBtn.addEventListener("click", () => {
          const st = directionsState[vehicle];
          const prevA = st.origin;
          const prevB = st.destination;
          setDirectionPoint(vehicle, "origin", prevB, false);
          setDirectionPoint(vehicle, "destination", prevA, false);
          if (st.origin && st.destination) calculateDirections(vehicle);
        });
      }

      if (ui.goBtn) {
        ui.goBtn.addEventListener("click", () => calculateDirections(vehicle));
      }

      if (ui.clearBtn) {
        ui.clearBtn.addEventListener("click", () => clearDirections(vehicle));
      }

      if (ui.stepsBtn && ui.stepsList) {
        ui.stepsBtn.addEventListener("click", () => {
          ui.stepsList.hidden = !ui.stepsList.hidden;
        });
      }

      if (ui.useDistBtn) {
        ui.useDistBtn.addEventListener("click", () => {
          const r = directionsState[vehicle].route;
          if (!r || !(r.distanceKm > 0)) return;
          const distStr = r.distanceKm.toFixed(2);
          if (vehicle === "scooter") {
            if (!scooterRideDistanceInput.readOnly) {
              scooterRideDistanceInput.value = distStr;
              updateScooterRidePreview();
            }
            compareDistanceInput.value = distStr;
            updateScooterTripSimulator();
            showToast(`Applied ${distStr} km to PrismZ1 estimator`);
          } else {
            distanceInput.value = distStr;
            updatePreview();
            setManualDriveExpanded(true);
            showToast(`Applied ${distStr} km to Log a Drive`);
          }
        });
      }
    });

    document.addEventListener("click", (event) => {
      ["raize", "scooter"].forEach((vehicle) => {
        const ui = getDirectionsUi(vehicle);
        if (ui.originSuggestions && !ui.originSuggestions.contains(event.target) && event.target !== ui.originInput) {
          ui.originSuggestions.hidden = true;
        }
        if (ui.destSuggestions && !ui.destSuggestions.contains(event.target) && event.target !== ui.destInput) {
          ui.destSuggestions.hidden = true;
        }
      });
    });
  }

  // Initialize
  const initialDedupe = dedupeTripsList(trips);
  if (initialDedupe.removedIds.length > 0) {
    trips = initialDedupe.trips;
    saveTrips();
  }
  applyMapTheme(mapTheme);
  syncTrafficUi();
  setCurrentDateTime();
  setScooterCurrentDateTime();
  renderMaintTable();
  loadSavedInputs();
  renderScooterUi();
  updateScooterRidePreview();
  renderScooterRidesAll();
  updatePreview();
  renderAll();
  initIdleMap("raize");
  startIdleLocationWatch();
  initDirectionsUi();
  restoreActiveTrackingIfAny();
  initCloudSync();
})();
