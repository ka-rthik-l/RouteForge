// ─────────────────────────────────────────────────────────────────────────────
// src/utils/api.ts
// Single source of truth for all backend communication.
//
// IS_MOCK = true  →  all functions return hardcoded mock data (no network calls)
// IS_MOCK = false →  real fetch calls to BASE_URL (flip this in one session)
// ─────────────────────────────────────────────────────────────────────────────

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const IS_MOCK = false // Backend is live at http://localhost:8000

import stopsData from '@/data/stops.json'

// ─── Shared types ─────────────────────────────────────────────────────────────

export interface LatLng {
  lat: number
  lng: number
}

export interface OptimizerSettings {
  optimization_mode: 'Fast' | 'Balanced' | 'Best'
  return_to_depot: boolean
  max_stops: number
  depot_address: string
}

export const DEFAULT_SETTINGS: OptimizerSettings = {
  optimization_mode: 'Balanced',
  return_to_depot: true,
  max_stops: 25,
  depot_address: 'Kaloor Junction, Kochi',
}

export interface OptimizeResult {
  ordered_indices: number[]
  total_distance_km: number
  total_duration_minutes: number
  saved_minutes: number
  waypoints: LatLng[]
}

export interface SavedRoute {
  id: string
  name: string
  date: string
  stops: number
  distance_km: number
  duration_minutes: number
  saved_minutes: number
  status: 'completed' | 'draft'
}

export interface RouteStop {
  id: string
  name: string
  address: string
  lat: number
  lng: number
  eta?: string | null
  isDepot?: boolean
}

export interface RouteDetail {
  id: string
  name: string
  date: string
  status: string
  stops: RouteStop[]
  distance_km: number
  duration_minutes: number
  saved_minutes: number
}

export interface ApiStop {
  id: string
  name: string
  address: string
  zone: string
  lat: number
  lng: number
  visits: number
  last_used: string
  eta?: string | null
  isDepot?: boolean
}

export interface DriverResponse {
  id: string
  name: string
  role: string
  status: string
  vehicle: string
  plate: string
  routes_count: number
  joined: string
}

export interface AnalyticsSummary {
  total_routes: number
  total_time_saved_minutes: number
  total_km_saved: number
  avg_stops: number
  daily_savings: number[]
  daily_km: number[]
}

// ─── 1. Health check ──────────────────────────────────────────────────────────

/**
 * Returns true if the backend is reachable, false otherwise.
 * In mock mode always returns false (shows "Not connected" in Settings).
 */
export async function checkHealth(): Promise<boolean> {
  if (IS_MOCK) return false
  try {
    const res = await fetch(`${BASE_URL}/health`)
    return res.ok
  } catch {
    return false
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
  settings?: Partial<OptimizerSettings>
): Promise<OptimizeResult> {
  if (IS_MOCK) {
    await new Promise(r => setTimeout(r, 1800))
    return {
      ordered_indices: stops.map((_, i) => i).sort(() => Math.random() - 0.5),
      total_distance_km: 34.2,
      total_duration_minutes: 82,
      saved_minutes: 18,
      waypoints: stops,
    }
  }
  const res = await fetch(`${BASE_URL}/optimize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      stops: stops.map(s => ({ lat: s.lat, lng: s.lng })),
      optimization_mode: settings?.optimization_mode ?? DEFAULT_SETTINGS.optimization_mode,
      return_to_depot: settings?.return_to_depot ?? DEFAULT_SETTINGS.return_to_depot,
      max_stops: settings?.max_stops ?? DEFAULT_SETTINGS.max_stops,
      ...(settings?.depot_address ? { depot_address: settings.depot_address } : {}),
    }),
  })
  if (!res.ok) throw new Error(`Optimizer failed: ${res.status}`)
  return res.json()
}

// ─── 3. Get saved routes ──────────────────────────────────────────────────────

/**
 * Returns all saved routes for the Routes page.
 */
export async function getSavedRoutes(): Promise<SavedRoute[]> {
  if (IS_MOCK) {
    return [
      { id: '1', name: 'Morning delivery run',  date: '2026-06-14', stops: 11, distance_km: 34.2, duration_minutes: 82, saved_minutes: 18, status: 'completed' },
      { id: '2', name: 'North district route',  date: '2026-06-12', stops: 8,  distance_km: 21.4, duration_minutes: 54, saved_minutes: 41, status: 'completed' },
      { id: '3', name: 'East side run',         date: '2026-06-10', stops: 13, distance_km: 41.8, duration_minutes: 98, saved_minutes: 12, status: 'completed' },
      { id: '4', name: 'Weekend parcels',       date: '2026-06-08', stops: 6,  distance_km: 18.1, duration_minutes: 44, saved_minutes: 33, status: 'completed' },
      { id: '5', name: 'Draft route A',         date: '2026-06-05', stops: 9,  distance_km: 0,    duration_minutes: 0,  saved_minutes: 0,  status: 'draft' },
      { id: '6', name: 'Draft route B',         date: '2026-06-01', stops: 4,  distance_km: 0,    duration_minutes: 0,  saved_minutes: 0,  status: 'draft' },
    ]
  }
  const res = await fetch(`${BASE_URL}/routes`)
  if (!res.ok) throw new Error(`Failed to fetch routes: ${res.status}`)
  return res.json()
}

/**
 * Returns full route detail including the ordered stop list.
 */
export async function getRouteById(id: string): Promise<RouteDetail> {
  if (IS_MOCK) {
    const routes = await getSavedRoutes()
    const r = routes.find(x => x.id === id)
    if (!r) throw new Error('Route not found')
    return { ...r, stops: stopsData.default as RouteStop[] }
  }
  const res = await fetch(`${BASE_URL}/routes/${id}`)
  if (!res.ok) throw new Error(`Failed to fetch route: ${res.status}`)
  return res.json()
}

/**
 * Persists a newly optimized route to the database.
 */
export async function createRoute(payload: {
  name: string
  date: string
  status: string
  stops: RouteStop[]
  distance_km: number
  duration_minutes: number
  saved_minutes: number
}): Promise<RouteDetail> {
  if (IS_MOCK) {
    return { id: 'mock-' + Date.now(), ...payload }
  }
  const res = await fetch(`${BASE_URL}/routes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw new Error(`Failed to create route: ${res.status}`)
  return res.json()
}

// ─── 4. Stops CRUD ────────────────────────────────────────────────────────────

/**
 * Returns the full stop library for the Stops page.
 */
export async function getAllStops(): Promise<ApiStop[]> {
  if (IS_MOCK) {
    return stopsData.library as ApiStop[]
  }
  const res = await fetch(`${BASE_URL}/stops`)
  if (!res.ok) throw new Error(`Failed to fetch stops: ${res.status}`)
  return res.json()
}

/**
 * Creates a new stop in the library.
 */
export async function createStop(payload: {
  name: string
  address: string
  zone: string
  lat: number
  lng: number
  visits?: number
  last_used?: string
  isDepot?: boolean
  eta?: string
}): Promise<ApiStop> {
  if (IS_MOCK) {
    return { id: String(Date.now()), visits: 0, last_used: 'Today', ...payload }
  }
  const res = await fetch(`${BASE_URL}/stops`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw new Error(`Failed to create stop: ${res.status}`)
  return res.json()
}

/**
 * Patches fields on an existing stop.
 */
export async function patchStop(
  id: string,
  payload: Partial<{ name: string; address: string; zone: string; lat: number; lng: number; visits: number; last_used: string; isDepot: boolean; eta: string | null }>
): Promise<ApiStop> {
  if (IS_MOCK) {
    return { id, name: '', address: '', zone: '', lat: 0, lng: 0, visits: 0, last_used: '', ...payload }
  }
  const res = await fetch(`${BASE_URL}/stops/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw new Error(`Failed to update stop: ${res.status}`)
  return res.json()
}

/**
 * Deletes a stop from the library.
 */
export async function deleteStop(id: string): Promise<void> {
  if (IS_MOCK) return
  const res = await fetch(`${BASE_URL}/stops/${id}`, { method: 'DELETE' })
  if (!res.ok) throw new Error(`Failed to delete stop: ${res.status}`)
}

// ─── 5. Analytics summary ─────────────────────────────────────────────────────

/**
 * Returns aggregated analytics data for the Analytics page charts.
 */
export async function getAnalytics(): Promise<AnalyticsSummary> {
  if (IS_MOCK) {
    return {
      total_routes: 24,
      total_time_saved_minutes: 522,
      total_km_saved: 312,
      avg_stops: 9.4,
      daily_savings: [18, 41, 12, 33, 27, 19, 44, 22, 31, 15],
      daily_km:      [12.1, 18.4, 9.2, 21.3, 16.8, 11.4, 24.2, 14.9, 19.6, 8.7],
    }
  }
  const res = await fetch(`${BASE_URL}/analytics`)
  if (!res.ok) throw new Error(`Failed to fetch analytics: ${res.status}`)
  return res.json()
}

// ─── 6. Drivers CRUD ──────────────────────────────────────────────────────────

/**
 * Returns the full driver list for the Fleet page.
 */
export async function getDrivers(): Promise<DriverResponse[]> {
  if (IS_MOCK) {
    return [
      { id: '1', name: 'James Okafor', role: 'Driver',        status: 'On route', vehicle: 'Van',          plate: 'KL 07 R 1247', routes_count: 127, joined: 'Mar 2025' },
      { id: '2', name: 'Priya Mehta',  role: 'Driver',        status: 'Active',   vehicle: 'Transit',      plate: 'KL 07 S 4892', routes_count: 89,  joined: 'Jun 2025' },
      { id: '3', name: 'Dan Sullivan', role: 'Senior Driver',  status: 'Off duty', vehicle: 'Sprinter',     plate: 'KL 07 M 7631', routes_count: 214, joined: 'Jan 2024' },
      { id: '4', name: 'Sara Nair',    role: 'Driver',        status: 'Active',   vehicle: 'Courier bike', plate: 'N/A',          routes_count: 56,  joined: 'Sep 2025' },
    ]
  }
  const res = await fetch(`${BASE_URL}/drivers`)
  if (!res.ok) throw new Error(`Failed to fetch drivers: ${res.status}`)
  return res.json()
}

/**
 * Creates a new driver record.
 */
export async function createDriver(payload: {
  name: string
  role: string
  status: string
  vehicle: string
  plate: string
  routes_count: number
  joined: string
}): Promise<DriverResponse> {
  if (IS_MOCK) {
    return { id: String(Date.now()), ...payload }
  }
  const res = await fetch(`${BASE_URL}/drivers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw new Error(`Failed to create driver: ${res.status}`)
  return res.json()
}
