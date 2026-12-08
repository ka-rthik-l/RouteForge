import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { AlertTriangle } from "lucide-react";
import { useDashboard } from "@/components/DashboardContext";
import { getAnalytics, AnalyticsSummary } from "@/utils/api";
import { formatMinutes } from "@/utils/helpers";

export const Route = createFileRoute("/analytics")({
  head: () => ({
    meta: [
      { title: "Analytics — RouteForge" },
      { name: "description", content: "View route efficiency metrics, time saved, and distance performance." },
    ],
  }),
  component: AnalyticsPage,
});

// ─── Sub-components ───────────────────────────────────────────────────────────

function KpiCard({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        flex: 1,
        background: "white",
        border: "1px solid var(--rf-border)",
        borderRadius: "12px",
        padding: "14px 16px",
      }}
    >
      <p
        style={{
          fontSize: "11px",
          fontWeight: 500,
          textTransform: "uppercase",
          letterSpacing: "0.07em",
          color: "var(--rf-muted)",
          marginBottom: "6px",
        }}
      >
        {label}
      </p>
      <p style={{ fontSize: "26px", fontWeight: 700, color: "var(--rf-dark)", lineHeight: 1, margin: 0 }}>
        {value}
      </p>
    </div>
  );
}

function ChartCard({
  title,
  subtitle,
  children,
  style,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <div
      style={{
        background: "white",
        borderRadius: "14px",
        border: "1px solid var(--rf-border)",
        padding: "20px",
        ...style,
      }}
    >
      <p style={{ fontSize: "14px", fontWeight: 600, color: "var(--rf-dark)", marginBottom: subtitle ? "2px" : "16px" }}>
        {title}
      </p>
      {subtitle && (
        <p style={{ fontSize: "12px", color: "var(--rf-muted)", marginBottom: "16px" }}>
          {subtitle}
        </p>
      )}
      {children}
    </div>
  );
}

function BarTooltip({ active, payload }: { active?: boolean; payload?: { value: number }[] }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "var(--rf-dark)", color: "white", padding: "6px 12px", borderRadius: "8px", fontSize: "12px" }}>
      Saved: {payload[0].value} min
    </div>
  );
}

function LineTooltip({ active, payload }: { active?: boolean; payload?: { value: number }[] }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "var(--rf-dark)", color: "white", padding: "6px 12px", borderRadius: "8px", fontSize: "12px" }}>
      {payload[0].value} km
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function AnalyticsPage() {
  const { setPageTitle, setPageSubtitle } = useDashboard();
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    setPageTitle("Analytics");
    setPageSubtitle("Performance insights");
  }, [setPageTitle, setPageSubtitle]);

  useEffect(() => {
    getAnalytics()
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch((err) => {
        setFetchError(err instanceof Error ? err.message : "Failed to load analytics");
        setLoading(false);
      });
  }, []);

  const kpiCards = [
    { label: "Routes optimized", value: loading ? "…" : String(data?.total_routes ?? 0) },
    { label: "Total time saved", value: loading ? "…" : formatMinutes(data?.total_time_saved_minutes ?? 0) },
    { label: "Total distance", value: loading ? "…" : `${data?.total_km ?? 0} km` },
    { label: "Avg stops/route", value: loading ? "…" : String(data?.avg_stops ?? 0) },
  ];

  const timeSavedData = (data?.daily_savings ?? []).map((v, i) => ({
    route: `Route ${i + 1}`,
    saved: v,
  }));

  const distanceData = (data?.daily_km ?? []).map((v, i) => ({
    route: `Route ${i + 1}`,
    km: v,
  }));

  return (
    <div
      style={{
        height: "100%",
        backgroundColor: "var(--rf-bg)",
        padding: "24px",
        overflowY: "auto",
        boxSizing: "border-box",
      }}
    >
      {/* ── KPI row ──────────────────────────────────────────────────────── */}
      <div style={{ display: "flex", gap: "12px", marginBottom: "24px" }}>
        {kpiCards.map((c) => (
          <KpiCard key={c.label} label={c.label} value={c.value} />
        ))}
      </div>

      {/* ── Loading / error states ───────────────────────────────────────── */}
      {loading && (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {[1, 2].map((i) => (
            <div
              key={i}
              style={{
                background: "white",
                borderRadius: "14px",
                border: "1px solid var(--rf-border)",
                padding: "20px",
                height: "220px",
                opacity: 0.5,
              }}
            >
              <div style={{ background: "var(--rf-surface)", height: "14px", borderRadius: "6px", width: "25%", marginBottom: "12px" }} />
              <div style={{ background: "var(--rf-surface)", height: "140px", borderRadius: "8px", width: "100%" }} />
            </div>
          ))}
        </div>
      )}

      {fetchError && !loading && (
        <div style={{ textAlign: "center", padding: "40px", color: "#DC2626", fontSize: "13px" }}>
          <AlertTriangle size={18} style={{ display: "block", margin: "0 auto 8px" }} />
          Failed to load analytics: {fetchError}
        </div>
      )}

      {/* ── Charts ───────────────────────────────────────────────────────── */}
      {!loading && !fetchError && (
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          <ChartCard
            title="Time saved per route"
            subtitle="Minutes saved vs naive order"
          >
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={timeSavedData} barCategoryGap="35%" margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <XAxis
                  dataKey="route"
                  tick={{ fontSize: 11, fill: "#7C2D12" }}
                  axisLine={{ stroke: "#FDBA74" }}
                  tickLine={false}
                />
                <Tooltip content={<BarTooltip />} cursor={{ fill: "rgba(234,88,12,0.06)" }} />
                <Bar dataKey="saved" fill="#EA580C" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Distance per route (km)"
            subtitle="Total driving distance for recent routes"
          >
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={distanceData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <XAxis
                  dataKey="route"
                  tick={{ fontSize: 11, fill: "#7C2D12" }}
                  axisLine={{ stroke: "#FDBA74" }}
                  tickLine={false}
                />
                <Tooltip content={<LineTooltip />} />
                <Line
                  type="monotone"
                  dataKey="km"
                  stroke="#16A34A"
                  strokeWidth={2.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      )}
    </div>
  );
}
