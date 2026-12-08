import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useDashboard } from "@/components/DashboardContext";
import { checkHealth } from "@/utils/api";
import { DEFAULT_SETTINGS } from "@/utils/api";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — RouteForge" },
      { name: "description", content: "Configure routing profiles, vehicle constraints, and API parameters." },
    ],
  }),
  component: SettingsPage,
});

// ─── Reusable sub-components ──────────────────────────────────────────────────

function SectionCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div style={{ background: "white", borderRadius: "14px", border: "0.5px solid var(--rf-border)", padding: "20px 24px", marginBottom: "16px" }}>
      <div style={{ marginBottom: "16px" }}>
        <p style={{ fontSize: "13px", fontWeight: 600, color: "var(--rf-dark)", textTransform: "uppercase", letterSpacing: "0.07em", margin: 0 }}>{title}</p>
        {subtitle && <p style={{ fontSize: "12px", color: "var(--rf-muted)", marginTop: "3px" }}>{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

function SettingRow({ label, description, children, last }: { label: string; description: string; children: React.ReactNode; last?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: last ? "none" : "0.5px solid var(--rf-border)", gap: "16px" }}>
      <div>
        <p style={{ fontSize: "14px", fontWeight: 500, color: "var(--rf-dark)", margin: 0 }}>{label}</p>
        <p style={{ fontSize: "12px", color: "var(--rf-muted)", marginTop: "2px" }}>{description}</p>
      </div>
      <div style={{ flexShrink: 0 }}>{children}</div>
    </div>
  );
}

function SegmentedControl({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div style={{ display: "inline-flex", background: "var(--rf-surface)", borderRadius: "8px", padding: "3px", gap: "2px" }}>
      {options.map(opt => (
        <button key={opt} onClick={() => onChange(opt)} style={{ fontSize: "12px", padding: "5px 12px", borderRadius: "6px", border: "none", cursor: "pointer", fontWeight: value === opt ? 600 : 400, background: value === opt ? "var(--rf-primary)" : "transparent", color: value === opt ? "white" : "var(--rf-muted)", transition: "all 0.15s ease" }}>
          {opt}
        </button>
      ))}
    </div>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!on)} style={{ width: "40px", height: "22px", borderRadius: "11px", background: on ? "var(--rf-primary)" : "#D1D5DB", border: "none", cursor: "pointer", padding: "2px", display: "flex", alignItems: "center", justifyContent: on ? "flex-end" : "flex-start", transition: "background 0.2s ease", flexShrink: 0 }}>
      <div style={{ width: "18px", height: "18px", borderRadius: "50%", background: "white", boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }} />
    </button>
  );
}

function SettingInput({ value, onChange, width, type = "text" }: { value: string | number; onChange: (v: string) => void; width?: number; type?: string }) {
  return (
    <input type={type} value={value} onChange={e => onChange(e.target.value)} style={{ width: width ? `${width}px` : "200px", border: "1px solid var(--rf-border)", borderRadius: "6px", padding: "6px 10px", fontSize: "13px", color: "var(--rf-text)", background: "white", outline: "none", boxSizing: "border-box" }} />
  );
}

function StatusDot({ connected, checking }: { connected: boolean | null; checking: boolean }) {
  const color = checking ? "#CA8A04" : connected === true ? "var(--rf-accent)" : "#CA8A04";
  const label = checking ? "Checking..." : connected === true ? "Connected" : "Not connected";
  const textColor = checking ? "#CA8A04" : connected === true ? "var(--rf-accent)" : "#CA8A04";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
      <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: color, boxShadow: `0 0 0 2px ${color}33` }} />
      <span style={{ fontSize: "13px", fontWeight: 500, color: textColor }}>{label}</span>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function SettingsPage() {
  const { setPageTitle, setPageSubtitle, settings, setSettings } = useDashboard();

  // Local editing state — initialized from shared context, committed only on "Save"
  const [optimMode, setOptimMode] = useState<"Fast" | "Balanced" | "Best">(settings.optimization_mode);
  const [returnDepot, setReturnDepot] = useState(settings.return_to_depot);
  const [maxStops, setMaxStops] = useState(String(settings.max_stops));

  // Connection check
  const [checking, setChecking] = useState(false);
  const [connected, setConnected] = useState<boolean | null>(null);

  // Save feedback
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setPageTitle("Settings");
    setPageSubtitle("Preferences and configuration");
  }, [setPageTitle, setPageSubtitle]);

  // Keep local state in sync if context settings change externally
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

  return (
    <div style={{ height: "100%", backgroundColor: "var(--rf-bg)", padding: "24px", overflowY: "auto", boxSizing: "border-box" }}>
      <div style={{ maxWidth: "720px" }}>
        <h1 style={{ fontSize: "20px", fontWeight: 600, color: "var(--rf-dark)", marginBottom: "24px" }}>Settings</h1>

        {/* Section 1 — Route preferences */}
        <SectionCard title="Route preferences">
          <SettingRow label="Optimization mode" description="Algorithm strategy for route solving">
            <SegmentedControl options={["Fast", "Balanced", "Best"]} value={optimMode} onChange={v => setOptimMode(v as "Fast" | "Balanced" | "Best")} />
          </SettingRow>
          <SettingRow label="Return to depot" description="Route must end at the starting point">
            <Toggle on={returnDepot} onChange={setReturnDepot} />
          </SettingRow>
          <SettingRow label="Max stops per route" description="Driver will not exceed this number of stops" last>
            <SettingInput value={maxStops} onChange={setMaxStops} width={80} type="number" />
          </SettingRow>
        </SectionCard>

        {/* Section 2 — API connection */}
        <SectionCard title="API connection" subtitle="RouteForge uses this service for optimization">
          <SettingRow label="OR-Tools backend" description="localhost:8000/health" last>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <StatusDot connected={connected} checking={checking} />
              <button
                onClick={handleCheckConnection}
                disabled={checking}
                style={{ border: "1px solid var(--rf-border)", borderRadius: "6px", padding: "4px 10px", fontSize: "11px", color: "var(--rf-muted)", background: "white", cursor: checking ? "not-allowed" : "pointer", display: "inline-flex", alignItems: "center", gap: "4px", opacity: checking ? 0.7 : 1 }}
              >
                {checking && <Loader2 size={11} className="spin" />}
                {checking ? "Checking..." : "Check connection"}
              </button>
            </div>
          </SettingRow>
        </SectionCard>

        {/* Save button */}
        <button onClick={handleSave} style={{ background: saved ? "var(--rf-accent)" : "var(--rf-primary)", color: "white", border: "none", borderRadius: "8px", padding: "10px 24px", fontSize: "14px", fontWeight: 500, cursor: "pointer", transition: "background 0.2s ease", marginTop: "4px" }}>
          {saved ? "Saved ✓" : "Save preferences"}
        </button>
      </div>
    </div>
  );
}
