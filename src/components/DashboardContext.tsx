import React, { createContext, useContext, useState, useCallback } from "react";
import { Stop } from "../types";
import { optimizeRoute, createRoute, OptimizerSettings, DEFAULT_SETTINGS } from "../utils/api";
import { kochiDefaultStops, KOCHI_CENTER } from "../data/defaultStops";
import { formatMinutes } from "../utils/helpers";

// ─── Settings persistence ─────────────────────────────────────────────────────

const SETTINGS_KEY = "rf_settings";

function loadSettings(): OptimizerSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    // ignore localStorage read errors (e.g. SSR or private mode)
  }
  return DEFAULT_SETTINGS;
}

// ─── Toast ────────────────────────────────────────────────────────────────────

export type ToastType = "success" | "error" | "info";

export interface ToastState {
  message: string;
  type: ToastType;
  visible: boolean;
}

// ─── Context type ─────────────────────────────────────────────────────────────

export interface DashboardContextType {
  stops: Stop[];
  setStops: React.Dispatch<React.SetStateAction<Stop[]>>;
  optimizing: boolean;
  optimized: boolean;
  handleOptimize: () => void;
  handleReorder: (newStops: Stop[]) => void;
  handleRemoveStop: (id: string) => void;
  /** Signals the map search bar to focus — does NOT create a stop */
  requestAddStop: () => void;
  /** The search bar calls this with real geocoded data to create a stop */
  addStopFromSearch: (name: string, address: string, lat: number, lng: number) => void;
  /** True for 100 ms after requestAddStop fires — watched by MapView */
  addStopRequested: boolean;
  // Stat card values (updated after real optimize)
  distance: string;
  duration: string;
  saved: string;
  // Toast
  toast: ToastState;
  showToast: (message: string, type?: ToastType) => void;
  // Header
  pageTitle: string;
  setPageTitle: React.Dispatch<React.SetStateAction<string>>;
  pageSubtitle: string;
  setPageSubtitle: React.Dispatch<React.SetStateAction<string>>;
  // Optimizer settings
  settings: OptimizerSettings;
  setSettings: (s: OptimizerSettings) => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatClockFromSeconds(totalSeconds: number): string {
  const minsFromMidnight = Math.round(totalSeconds / 60);
  const h = Math.floor(minsFromMidnight / 60) % 24;
  const m = minsFromMidnight % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function computeCumulativeEtas(
  count: number,
  legDurationsSeconds: number[] | undefined,
  totalMins: number,
): string[] {
  const baseSeconds = 9 * 3600; // 09:00 start
  const etas: string[] = [];
  let cumSeconds = 0;

  for (let pos = 0; pos < count; pos++) {
    if (pos > 0) {
      if (legDurationsSeconds && legDurationsSeconds.length >= pos) {
        cumSeconds += legDurationsSeconds[pos - 1];
      } else {
        cumSeconds = Math.round(((totalMins * 60) / count) * pos);
      }
    }
    etas.push(formatClockFromSeconds(baseSeconds + cumSeconds));
  }
  return etas;
}

// ─── Default stops ────────────────────────────────────────────────────────────

const defaultStops: Stop[] = kochiDefaultStops;

// ─── Context ──────────────────────────────────────────────────────────────────

const DashboardContext = createContext<DashboardContextType | undefined>(undefined);

export const DashboardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [stops, setStops] = useState<Stop[]>(defaultStops);
  const [optimizing, setOptimizing] = useState(false);
  const [optimized, setOptimized] = useState(false);
  const [addStopRequested, setAddStopRequested] = useState(false);

  // Stat card values
  const [distance, setDistance] = useState("--");
  const [duration, setDuration] = useState("--");
  const [saved, setSaved] = useState("--");

  // Header
  const [pageTitle, setPageTitle] = useState("Overview");
  const [pageSubtitle, setPageSubtitle] = useState("Plan and optimize your route");

  // Optimizer settings — hydrated from localStorage
  const [settings, setSettingsState] = useState<OptimizerSettings>(loadSettings);

  const setSettings = useCallback((newSettings: OptimizerSettings) => {
    setSettingsState(newSettings);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
    } catch {
      // ignore localStorage write errors
    }
  }, []);

  // Toast
  const [toast, setToast] = useState<ToastState>({
    message: "",
    type: "info",
    visible: false,
  });

  const showToast = useCallback((message: string, type: ToastType = "info") => {
    setToast({ message, type, visible: true });
    setTimeout(() => setToast((prev) => ({ ...prev, visible: false })), 3000);
  }, []);

  // Stop handlers
  const handleReorder = (newStops: Stop[]) => {
    const depotIndex = newStops.findIndex((s) => s.isDepot);
    if (depotIndex > 0) {
      const depot = newStops[depotIndex];
      const rest = newStops.filter((s) => !s.isDepot);
      setStops([depot, ...rest]);
    } else {
      setStops(newStops);
    }
  };

  const handleRemoveStop = (id: string) => {
    setStops((prev) => prev.filter((s) => s.id !== id));
  };

  /** Pulse the map search bar — no stop is created here */
  const requestAddStop = () => {
    setAddStopRequested(true);
    setTimeout(() => setAddStopRequested(false), 100);
  };

  /** Called by the Nominatim search flow with REAL coordinates */
  const addStopFromSearch = (name: string, address: string, lat: number, lng: number) => {
    const nextId = String(Math.max(...stops.map((s) => parseInt(s.id) || 0), 0) + 1);
    const newStop: Stop = {
      id: nextId,
      name,
      address,
      lat, // real geocoded coordinate — never random
      lng, // real geocoded coordinate — never random
      eta: "—",
    };
    setStops((prev) => [...prev, newStop]);
  };

  // ─── Optimize (real backend) ────────────────────────────────────────────────

  const handleOptimize = useCallback(async () => {
    if (stops.length < 2) {
      showToast("Add at least 2 stops to optimize", "error");
      return;
    }

    setOptimizing(true);

    try {
      // Ensure depot (if present) is always at index 0 before sending to /optimize
      const depotIdx = stops.findIndex((s) => s.isDepot);
      const orderedInput =
        depotIdx > 0 ? [stops[depotIdx], ...stops.filter((_, idx) => idx !== depotIdx)] : stops;

      const payload = orderedInput.map((s) => ({ lat: s.lat, lng: s.lng }));
      const result = await optimizeRoute(payload, {
        optimization_mode: settings.optimization_mode,
        return_to_depot: settings.return_to_depot,
        max_stops: settings.max_stops,
      });

      const etas = computeCumulativeEtas(
        result.ordered_indices.length,
        result.leg_durations_seconds,
        result.total_duration_minutes,
      );

      // Reorder orderedInput using returned indices and assign cumulative ETAs by new position
      const reordered = result.ordered_indices.map((i: number, pos: number) => ({
        ...orderedInput[i],
        eta: etas[pos],
      }));
      setStops(reordered);

      // Update stat cards with real values
      setDistance(`${result.total_distance_km.toFixed(1)} km`);
      setDuration(formatMinutes(result.total_duration_minutes));
      setSaved(`−${result.saved_minutes} min`);

      setOptimized(true);
      showToast("Route optimized successfully!", "success");

      // ── Fire-and-forget: persist optimized route to DB ──────────────────────
      // Never blocks the optimize flow. User is notified of save outcome separately.
      const routeDate = new Date().toISOString().split("T")[0];
      createRoute({
        name: `Route — ${routeDate}`,
        date: routeDate,
        status: "completed",
        stops: reordered.map((s) => ({
          id: s.id,
          name: s.name,
          address: s.address,
          lat: s.lat,
          lng: s.lng,
          eta: s.eta ?? null,
          isDepot: s.isDepot ?? false,
        })),
        distance_km: result.total_distance_km,
        duration_minutes: result.total_duration_minutes,
        saved_minutes: result.saved_minutes,
      })
        .then(() => showToast("Route saved to history", "info"))
        .catch(() => showToast("⚠ Route not saved — backend error", "info"));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Optimization failed";
      showToast(msg, "error");
      setOptimized(false);
    } finally {
      setOptimizing(false);
    }
  }, [stops, settings, showToast]);

  return (
    <DashboardContext.Provider
      value={{
        stops,
        setStops,
        optimizing,
        optimized,
        handleOptimize,
        handleReorder,
        handleRemoveStop,
        requestAddStop,
        addStopFromSearch,
        addStopRequested,
        distance,
        duration,
        saved,
        toast,
        showToast,
        pageTitle,
        setPageTitle,
        pageSubtitle,
        setPageSubtitle,
        settings,
        setSettings,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
};

export const useDashboard = () => {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error("useDashboard must be used within a DashboardProvider");
  return ctx;
};
