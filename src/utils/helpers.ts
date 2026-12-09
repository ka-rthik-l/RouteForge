// ─────────────────────────────────────────────────────────────────────────────
// src/utils/helpers.ts
// Pure utility functions — no side effects, fully tree-shakeable.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Converts a raw minute count to a human-readable duration string.
 * @example formatMinutes(82)  → "1h 22m"
 * @example formatMinutes(18)  → "18m"
 */
export function formatMinutes(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/**
 * Formats an ISO date string (YYYY-MM-DD) into a localised short date.
 * @example formatDate('2026-06-14') → "14 Jun 2026"
 */
export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
