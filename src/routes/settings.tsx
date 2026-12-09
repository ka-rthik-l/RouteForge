import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { useDashboard } from "@/components/DashboardContext";
import { checkHealth, DEFAULT_SETTINGS } from "@/utils/api";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — RouteForge" },
      {
        name: "description",
        content: "Configure routing profiles, vehicle constraints, and API parameters.",
      },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { setPageTitle, setPageSubtitle, settings, setSettings } = useDashboard();

  const [optimMode, setOptimMode] = useState<"Fast" | "Balanced" | "Best">(
    settings.optimization_mode,
  );
  const [returnDepot, setReturnDepot] = useState(settings.return_to_depot);
  const [maxStops, setMaxStops] = useState(String(settings.max_stops));

  const [checking, setChecking] = useState(false);
  const [connected, setConnected] = useState<boolean | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setPageTitle("Settings");
    setPageSubtitle("Preferences and configuration");
  }, [setPageTitle, setPageSubtitle]);

  useEffect(() => {
    setOptimMode(settings.optimization_mode);
    setReturnDepot(settings.return_to_depot);
    setMaxStops(String(settings.max_stops));
  }, [settings]);

  const handleCheckConnection = async () => {
    setChecking(true);
    setConnected(null);
    try {
      const ok = await checkHealth();
      setConnected(ok);
    } catch {
      setConnected(false);
    } finally {
      setChecking(false);
    }
  };

  function handleSave() {
    const parsed = Number(maxStops);
    setSettings({
      optimization_mode: optimMode,
      return_to_depot: returnDepot,
      max_stops: isNaN(parsed) || parsed < 1 ? DEFAULT_SETTINGS.max_stops : Math.min(parsed, 50),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  const dotClass = checking
    ? "bg-[var(--rf-warn)]"
    : connected === true
      ? "bg-[var(--rf-accent)]"
      : connected === false
        ? "bg-[var(--rf-danger)]"
        : "bg-[var(--rf-muted)]";

  const statusText = checking
    ? "Checking..."
    : connected === true
      ? "Connected"
      : connected === false
        ? "Failed"
        : "Not checked";

  const statusTextClass = checking
    ? "text-[var(--rf-warn)]"
    : connected === true
      ? "text-[var(--rf-accent)]"
      : connected === false
        ? "text-[var(--rf-danger)]"
        : "text-[var(--rf-muted)]";

  return (
    <div className="min-h-full bg-[var(--rf-bg)] p-6">
      <div className="max-w-[640px] mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-[20px] font-semibold text-[var(--rf-ink,var(--rf-text))] m-0">
            Settings
          </h1>
          <p className="text-[13px] text-[var(--rf-muted)] mt-1 m-0">
            Configure solver preferences and verify backend connectivity.
          </p>
        </div>

        {/* Route preferences */}
        <section className="bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line,var(--rf-border))] rounded-[8px] p-5">
          <h2 className="text-[14px] font-semibold text-[var(--rf-ink,var(--rf-text))] m-0 mb-3">
            Route preferences
          </h2>

          <div className="divide-y divide-[var(--rf-line,var(--rf-border))]">
            <div className="py-3 flex items-center justify-between gap-4">
              <div>
                <p className="text-[14px] font-medium text-[var(--rf-ink,var(--rf-text))] m-0">
                  Optimization mode
                </p>
                <p className="text-[13px] text-[var(--rf-muted)] mt-0.5 m-0">
                  Trade off solver speed vs route quality
                </p>
              </div>
              <div className="inline-flex bg-[var(--rf-subtle,var(--rf-bg))] rounded-[6px] p-0.5 gap-0.5 flex-shrink-0">
                {(["Fast", "Balanced", "Best"] as const).map((opt) => {
                  const active = optimMode === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setOptimMode(opt)}
                      className={`h-7 px-2.5 rounded-[5px] text-[12px] font-medium cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-1 ${
                        active
                          ? "bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line,var(--rf-border))] text-[var(--rf-ink,var(--rf-text))]"
                          : "border border-transparent text-[var(--rf-muted)] hover:text-[var(--rf-ink,var(--rf-text))]"
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="py-3 flex items-center justify-between gap-4">
              <div>
                <p className="text-[14px] font-medium text-[var(--rf-ink,var(--rf-text))] m-0">
                  Return to depot
                </p>
                <p className="text-[13px] text-[var(--rf-muted)] mt-0.5 m-0">
                  Route must end at the starting point
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={returnDepot}
                aria-label="Return to depot"
                onClick={() => setReturnDepot(!returnDepot)}
                className={`w-[36px] h-[20px] rounded-full p-0.5 flex items-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-2 flex-shrink-0 ${
                  returnDepot
                    ? "bg-[var(--rf-accent)] justify-end"
                    : "bg-[var(--rf-line-strong,var(--rf-border))] justify-start"
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-white shadow-sm block" />
              </button>
            </div>

            <div className="pt-3 flex items-center justify-between gap-4">
              <div>
                <p className="text-[14px] font-medium text-[var(--rf-ink,var(--rf-text))] m-0">
                  Max stops per route
                </p>
                <p className="text-[13px] text-[var(--rf-muted)] mt-0.5 m-0">
                  Allowed range: 1 to 50 stops
                </p>
              </div>
              <input
                type="number"
                min={1}
                max={50}
                value={maxStops}
                onChange={(e) => setMaxStops(e.target.value)}
                aria-label="Max stops per route"
                className="h-8 w-20 num bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line-strong,var(--rf-border))] rounded-[6px] px-2.5 text-[13px] text-[var(--rf-ink,var(--rf-text))] focus:outline-none focus:ring-2 focus:ring-[var(--rf-accent)]"
              />
            </div>
          </div>

          <p className="text-[12px] text-[var(--rf-muted)] mt-3 pt-3 border-t border-[var(--rf-line,var(--rf-border))] m-0">
            Fast: 2s limit (no local search) · Balanced: 5s limit (GLS) · Best: 15s limit
            (Christofides + GLS).
          </p>
        </section>

        {/* API connection */}
        <section className="bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line,var(--rf-border))] rounded-[8px] p-5">
          <h2 className="text-[14px] font-semibold text-[var(--rf-ink,var(--rf-text))] m-0 mb-3">
            API connection
          </h2>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[14px] font-medium text-[var(--rf-ink,var(--rf-text))] m-0">
                OR-Tools backend
              </p>
              <p className="text-[13px] text-[var(--rf-muted)] mt-0.5 m-0">Health endpoint check</p>
            </div>
            <div className="flex items-center gap-3 flex-shrink-0">
              <div className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${dotClass}`} />
                <span className={`text-[13px] font-medium ${statusTextClass}`}>{statusText}</span>
              </div>
              <button
                type="button"
                onClick={handleCheckConnection}
                disabled={checking}
                className="h-8 px-3 rounded-[6px] text-[13px] font-medium bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line-strong,var(--rf-border))] text-[var(--rf-ink,var(--rf-text))] hover:bg-[var(--rf-subtle,var(--rf-bg))] disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-2 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                {checking && <Loader2 size={16} strokeWidth={1.75} className="spin" />}
                <span>{checking ? "Checking..." : "Check connection"}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Sticky save bar */}
        <div className="sticky bottom-4 bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line,var(--rf-border))] rounded-[8px] px-4 py-3 shadow-[0_4px_16px_rgba(15,23,42,0.08)] flex items-center justify-between">
          <span className="text-[13px] text-[var(--rf-muted)]">
            {saved ? (
              <span className="inline-flex items-center gap-1.5 text-[var(--rf-accent)] font-medium">
                <Check size={16} strokeWidth={1.75} />
                Saved
              </span>
            ) : (
              "Preferences are stored locally in your browser."
            )}
          </span>
          <button
            type="button"
            onClick={handleSave}
            className="h-8 px-4 rounded-[6px] text-[13px] font-medium text-white bg-[var(--rf-accent)] hover:bg-[var(--rf-accent-hover,#115E59)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-2 cursor-pointer transition-colors"
          >
            Save preferences
          </button>
        </div>
      </div>
    </div>
  );
}
