import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  CartesianGrid,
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
      {
        name: "description",
        content: "View route efficiency metrics, time saved, and distance performance.",
      },
    ],
  }),
  component: AnalyticsPage,
});

function BarTooltip({ active, payload }: { active?: boolean; payload?: { value: number }[] }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[var(--rf-panel,var(--rf-surface))] text-[var(--rf-ink,var(--rf-text))] border border-[var(--rf-line,var(--rf-border))] rounded-[6px] px-2.5 py-1.5 text-[12px] shadow-[0_4px_16px_rgba(15,23,42,0.08)]">
      <span className="num font-medium">{payload[0].value} min</span> saved
    </div>
  );
}

function LineTooltip({ active, payload }: { active?: boolean; payload?: { value: number }[] }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[var(--rf-panel,var(--rf-surface))] text-[var(--rf-ink,var(--rf-text))] border border-[var(--rf-line,var(--rf-border))] rounded-[6px] px-2.5 py-1.5 text-[12px] shadow-[0_4px_16px_rgba(15,23,42,0.08)]">
      <span className="num font-medium">{payload[0].value} km</span>
    </div>
  );
}

function AnalyticsPage() {
  const { setPageTitle, setPageSubtitle } = useDashboard();
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    setPageTitle("Analytics");
    setPageSubtitle("Performance insights");
  }, [setPageTitle, setPageSubtitle]);

  const fetchAnalytics = useCallback(() => {
    setLoading(true);
    setFetchError(null);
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

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const kpiCards = [
    { label: "Routes optimized", value: loading ? "—" : String(data?.total_routes ?? 0) },
    {
      label: "Total time saved",
      value: loading ? "—" : formatMinutes(data?.total_time_saved_minutes ?? 0),
    },
    { label: "Total distance", value: loading ? "—" : `${data?.total_km ?? 0} km` },
    { label: "Avg stops per route", value: loading ? "—" : String(data?.avg_stops ?? 0) },
  ];

  const timeSavedData = (data?.daily_savings ?? []).map((v, i) => ({
    route: `Route ${i + 1}`,
    saved: v,
  }));

  const distanceData = (data?.daily_km ?? []).map((v, i) => ({
    route: `Route ${i + 1}`,
    km: v,
  }));

  const isEmpty = !loading && !fetchError && (data?.total_routes ?? 0) === 0;

  return (
    <div className="min-h-full bg-[var(--rf-bg)] p-6">
      <div className="max-w-[1080px] mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-[20px] font-semibold text-[var(--rf-ink,var(--rf-text))] m-0">
            Analytics
          </h1>
          <p className="text-[13px] text-[var(--rf-muted)] mt-1 m-0">
            Aggregate time saved and driving distance across optimized routes.
          </p>
        </div>

        {/* KPI strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {kpiCards.map((c) => (
            <div
              key={c.label}
              className="bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line,var(--rf-border))] rounded-[8px] px-4 py-3.5"
            >
              <p className="text-[12px] text-[var(--rf-muted)] m-0">{c.label}</p>
              <p className="num text-[28px] font-semibold text-[var(--rf-ink,var(--rf-text))] leading-tight mt-1 m-0">
                {c.value}
              </p>
            </div>
          ))}
        </div>

        {/* Loading */}
        {loading && (
          <div className="grid grid-cols-1 min-[900px]:grid-cols-2 gap-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line,var(--rf-border))] rounded-[8px] p-5 h-[260px] animate-pulse"
              >
                <div className="h-4 w-36 bg-[var(--rf-subtle,var(--rf-bg))] rounded mb-2" />
                <div className="h-3 w-48 bg-[var(--rf-subtle,var(--rf-bg))] rounded mb-4" />
                <div className="h-40 w-full bg-[var(--rf-subtle,var(--rf-bg))] rounded-[6px]" />
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {fetchError && !loading && (
          <div className="bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line,var(--rf-border))] rounded-[8px] p-8 text-center">
            <AlertTriangle
              size={18}
              strokeWidth={1.75}
              className="text-[var(--rf-danger)] mx-auto mb-2"
            />
            <p className="text-[13px] text-[var(--rf-danger)] m-0 mb-3">
              Failed to load analytics: {fetchError}
            </p>
            <button
              type="button"
              onClick={fetchAnalytics}
              className="h-8 px-3 rounded-[6px] text-[13px] font-medium bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line-strong,var(--rf-border))] text-[var(--rf-ink,var(--rf-text))] hover:bg-[var(--rf-subtle,var(--rf-bg))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-2 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Empty */}
        {isEmpty && (
          <div className="bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line,var(--rf-border))] rounded-[8px] p-10 text-center">
            <p className="text-[13px] text-[var(--rf-muted)] m-0">
              Optimize a route to see analytics here
            </p>
          </div>
        )}

        {/* Charts */}
        {!loading && !fetchError && !isEmpty && (
          <div className="grid grid-cols-1 min-[900px]:grid-cols-2 gap-4">
            <div className="bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line,var(--rf-border))] rounded-[8px] p-5">
              <p className="text-[14px] font-semibold text-[var(--rf-ink,var(--rf-text))] m-0">
                Time saved per route
              </p>
              <p className="text-[12px] text-[var(--rf-muted)] mt-0.5 mb-4">
                Minutes saved vs naive order (min)
              </p>
              <ResponsiveContainer width="100%" height={190}>
                <BarChart
                  data={timeSavedData}
                  barCategoryGap="35%"
                  margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
                >
                  <CartesianGrid stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="route"
                    tick={{ fontSize: 12, fill: "#64748B" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<BarTooltip />} cursor={{ fill: "rgba(15,118,110,0.06)" }} />
                  <Bar dataKey="saved" fill="#0F766E" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line,var(--rf-border))] rounded-[8px] p-5">
              <p className="text-[14px] font-semibold text-[var(--rf-ink,var(--rf-text))] m-0">
                Distance per route
              </p>
              <p className="text-[12px] text-[var(--rf-muted)] mt-0.5 mb-4">
                Total driving distance for recent routes (km)
              </p>
              <ResponsiveContainer width="100%" height={190}>
                <LineChart data={distanceData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="route"
                    tick={{ fontSize: 12, fill: "#64748B" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<LineTooltip />} />
                  <Line
                    type="monotone"
                    dataKey="km"
                    stroke="#0F766E"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4, fill: "#0F766E" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
