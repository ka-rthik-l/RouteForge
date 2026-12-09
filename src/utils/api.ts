// ─────────────────────────────────────────────────────────────────────────────
// src/utils/api.ts
// Single source of truth for all backend communication.
// ─────────────────────────────────────────────────────────────────────────────

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

// ─── Shared types ─────────────────────────────────────────────────────────────

export interface LatLng {
  lat: number;
  lng: number;
}

export interface OptimizerSettings {
  optimization_mode: "Fast" | "Balanced" | "Best";
  return_to_depot: boolean;
  max_stops: number;
}

export const DEFAULT_SETTINGS: OptimizerSettings = {
  optimization_mode: "Balanced",
  return_to_depot: true,
  max_stops: 25,
};

export interface OptimizeResult {
  ordered_indices: number[];
  total_distance_km: number;
  total_duration_minutes: number;
  saved_minutes: number;
  leg_durations_seconds?: number[];
}

export interface SavedRoute {
  id: string;
  name: string;
  date: string;
  stops: number;
  distance_km: number;
  duration_minutes: number;
  saved_minutes: number;
  status: "completed" | "draft";
}

export interface RouteStop {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  eta?: string | null;
  isDepot?: boolean;
}

export interface RouteDetail {
  id: string;
  name: string;
  date: string;
  status: string;
  stops: RouteStop[];
  distance_km: number;
  duration_minutes: number;
  saved_minutes: number;
}

export interface AnalyticsSummary {
  total_routes: number;
  total_time_saved_minutes: number;
  total_km: number;
  avg_stops: number;
  daily_savings: number[];
  daily_km: number[];
}

// ─── 1. Health check ──────────────────────────────────────────────────────────

/**
 * Returns true if the backend is reachable, false otherwise.
 * In mock mode always returns false (shows "Not connected" in Settings).
 */
export async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${BASE_URL}/health`);
    return res.ok;
  } catch {
    return false;
  }
}

// ─── 2. Optimize route ────────────────────────────────────────────────────────

/**
 * Core TSP call. Sends an ordered list of lat/lng stops to the backend.
 * Returns the optimal visit order plus distance/time/savings metadata.
 * Accepts optional optimizer settings to control strategy and behaviour.
 */
export async function optimizeRoute(
  stops: LatLng[],
  settings?: Partial<OptimizerSettings>,
): Promise<OptimizeResult> {
  const res = await fetch(`${BASE_URL}/optimize`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      stops: stops.map((s) => ({ lat: s.lat, lng: s.lng })),
      optimization_mode: settings?.optimization_mode ?? DEFAULT_SETTINGS.optimization_mode,
      return_to_depot: settings?.return_to_depot ?? DEFAULT_SETTINGS.return_to_depot,
      max_stops: settings?.max_stops ?? DEFAULT_SETTINGS.max_stops,
    }),
  });
  if (!res.ok) throw new Error(`Optimizer failed: ${res.status}`);
  return res.json();
}

// ─── 3. Get saved routes ──────────────────────────────────────────────────────

/**
 * Returns all saved routes for the Routes page.
 */
export async function getSavedRoutes(): Promise<SavedRoute[]> {
  const res = await fetch(`${BASE_URL}/routes`);
  if (!res.ok) throw new Error(`Failed to fetch routes: ${res.status}`);
  return res.json();
}

/**
 * Returns full route detail including the ordered stop list.
 */
export async function getRouteById(id: string): Promise<RouteDetail> {
  const res = await fetch(`${BASE_URL}/routes/${id}`);
  if (!res.ok) throw new Error(`Failed to fetch route: ${res.status}`);
  return res.json();
}

/**
 * Persists a newly optimized route to the database.
 */
export async function createRoute(payload: {
  name: string;
  date: string;
  status: string;
  stops: RouteStop[];
  distance_km: number;
  duration_minutes: number;
  saved_minutes: number;
}): Promise<RouteDetail> {
  const res = await fetch(`${BASE_URL}/routes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Failed to create route: ${res.status}`);
  return res.json();
}

// ─── 4. Analytics summary ─────────────────────────────────────────────────────

/**
 * Returns aggregated analytics data for the Analytics page charts.
 */
export async function getAnalytics(): Promise<AnalyticsSummary> {
  const res = await fetch(`${BASE_URL}/analytics`);
  if (!res.ok) throw new Error(`Failed to fetch analytics: ${res.status}`);
  return res.json();
}
