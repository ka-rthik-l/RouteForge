import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Filter, Loader2, Search, X } from "lucide-react";
import { useDashboard } from "@/components/DashboardContext";
import { getSavedRoutes, getRouteById, SavedRoute } from "@/utils/api";
import { formatMinutes, formatDate } from "@/utils/helpers";

export const Route = createFileRoute("/routes")({
  head: () => ({
    meta: [
      { title: "Saved Routes — RouteForge" },
      { name: "description", content: "View and manage past optimised delivery routes." },
    ],
  }),
  component: RoutesPage,
});

interface RouteCard {
  id: string;
  date: string;
  status: "Completed" | "Draft";
  name: string;
  stops: number;
  km: number;
  duration: string;
  saved: string;
}

function toCard(r: SavedRoute): RouteCard {
  return {
    id: r.id,
    date: r.date,
    status: r.status === "completed" ? "Completed" : "Draft",
    name: r.name,
    stops: r.stops,
    km: r.distance_km,
    duration: formatMinutes(r.duration_minutes),
    saved: r.saved_minutes > 0 ? `${r.saved_minutes} min` : "—",
  };
}

function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex bg-[var(--rf-subtle,var(--rf-bg))] rounded-[6px] p-0.5 gap-0.5">
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`h-7 px-2.5 rounded-[5px] text-[12px] font-medium cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-1 ${
              active
                ? "bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line,var(--rf-border))] text-[var(--rf-ink,var(--rf-text))]"
                : "border border-transparent text-[var(--rf-muted)] hover:text-[var(--rf-ink,var(--rf-text))]"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function RoutesPage() {
  const { setPageTitle, setPageSubtitle, setStops, showToast } = useDashboard();
  const navigate = useNavigate();

  const [routes, setRoutes] = useState<RouteCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [loadingRoute, setLoadingRoute] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | "Completed" | "Draft">("all");
  const [dateFilter, setDateFilter] = useState<"all" | "week" | "month">("all");

  useEffect(() => {
    setPageTitle("Saved routes");
    setPageSubtitle("View and manage past routes");
  }, [setPageTitle, setPageSubtitle]);

  const fetchRoutes = useCallback(() => {
    setLoading(true);
    setFetchError(null);
    getSavedRoutes()
      .then((data) => {
        setRoutes(data.map(toCard));
        setLoading(false);
      })
      .catch((err) => {
        setFetchError(err instanceof Error ? err.message : "Failed to load routes");
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetchRoutes();
  }, [fetchRoutes]);

  const handleLoadRoute = async (card: RouteCard) => {
    setLoadingRoute(card.id);
    try {
      const detail = await getRouteById(card.id);
      setStops(
        detail.stops.map((s) => ({
          id: s.id,
          name: s.name,
          address: s.address,
          lat: s.lat,
          lng: s.lng,
          eta: s.eta ?? undefined,
          isDepot: s.isDepot ?? false,
        })),
      );
      showToast(`Route loaded: ${card.name}`, "success");
      navigate({ to: "/dashboard" });
    } catch {
      showToast("Failed to load route — try again", "error");
    } finally {
      setLoadingRoute(null);
    }
  };

  const completedRoutes = routes.filter((r) => r.status === "Completed");
  const avgSaved = completedRoutes.length
    ? Math.round(
        completedRoutes.reduce((s, r) => s + (parseFloat(r.saved) || 0), 0) /
          completedRoutes.length,
      )
    : 0;
  const totalKm = routes.reduce((s, r) => s + r.km, 0).toFixed(1);

  const summaryStats = [
    { label: "Total routes", value: loading ? "—" : String(routes.length) },
    { label: "Avg time saved", value: loading ? "—" : avgSaved > 0 ? `${avgSaved} min` : "—" },
    { label: "Total distance", value: loading ? "—" : `${totalKm} km` },
  ];

  const filteredRoutes = routes
    .filter((r) => search === "" || r.name.toLowerCase().includes(search.toLowerCase()))
    .filter((r) => statusFilter === "all" || r.status === statusFilter)
    .filter((r) => {
      if (dateFilter === "all") return true;
      const date = new Date(r.date);
      const now = new Date();
      if (dateFilter === "week") {
        const weekAgo = new Date(now);
        weekAgo.setDate(now.getDate() - 7);
        return date >= weekAgo;
      }
      if (dateFilter === "month") {
        const monthAgo = new Date(now);
        monthAgo.setMonth(now.getMonth() - 1);
        return date >= monthAgo;
      }
      return true;
    });

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setDateFilter("all");
  };

  return (
    <div className="min-h-full bg-[var(--rf-bg)] p-6">
      <div className="max-w-[1080px] mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-[20px] font-semibold text-[var(--rf-ink,var(--rf-text))] m-0">
            Saved routes
          </h1>
          <p className="text-[13px] text-[var(--rf-muted)] mt-1 m-0">
            Review past deliveries and reload any route into the planner.
          </p>
        </div>

        {/* Summary tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {summaryStats.map((s) => (
            <div
              key={s.label}
              className="bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line,var(--rf-border))] rounded-[8px] px-4 py-3"
            >
              <p className="text-[12px] text-[var(--rf-muted)] m-0">{s.label}</p>
              <p className="num text-[20px] font-semibold text-[var(--rf-ink,var(--rf-text))] mt-1 m-0">
                {s.value}
              </p>
            </div>
          ))}
        </div>

        {/* Toolbar */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="h-8 w-full sm:w-[260px] bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line-strong,var(--rf-border))] rounded-[6px] px-2.5 flex items-center gap-2 focus-within:ring-2 focus-within:ring-[var(--rf-accent)]">
              <Search
                size={16}
                strokeWidth={1.75}
                className="text-[var(--rf-muted)] flex-shrink-0"
              />
              <input
                type="text"
                placeholder="Search routes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-transparent border-none outline-none text-[13px] text-[var(--rf-ink,var(--rf-text))] placeholder:text-[var(--rf-muted)]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="text-[var(--rf-muted)] hover:text-[var(--rf-ink,var(--rf-text))] cursor-pointer"
                >
                  <X size={16} strokeWidth={1.75} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setFilterOpen((p) => !p)}
              className="h-8 inline-flex items-center gap-1.5 rounded-[6px] px-3 text-[13px] font-medium bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line-strong,var(--rf-border))] text-[var(--rf-ink,var(--rf-text))] hover:bg-[var(--rf-subtle,var(--rf-bg))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-2 cursor-pointer transition-colors"
            >
              {filterOpen ? (
                <X size={16} strokeWidth={1.75} />
              ) : (
                <Filter size={16} strokeWidth={1.75} />
              )}
              <span>{filterOpen ? "Close" : "Filter"}</span>
            </button>
          </div>

          {filterOpen && (
            <div className="bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line,var(--rf-border))] rounded-[8px] p-4 flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-2.5">
                <span className="text-[12px] font-medium text-[var(--rf-muted)]">Status</span>
                <SegmentedControl
                  value={statusFilter}
                  onChange={setStatusFilter}
                  options={[
                    { value: "all", label: "All" },
                    { value: "Completed", label: "Completed" },
                    { value: "Draft", label: "Draft" },
                  ]}
                />
              </div>
              <div className="flex items-center gap-2.5">
                <span className="text-[12px] font-medium text-[var(--rf-muted)]">Date range</span>
                <SegmentedControl
                  value={dateFilter}
                  onChange={setDateFilter}
                  options={[
                    { value: "all", label: "All time" },
                    { value: "week", label: "This week" },
                    { value: "month", label: "This month" },
                  ]}
                />
              </div>
            </div>
          )}
        </div>

        {/* Table / States */}
        {loading && (
          <div className="bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line,var(--rf-border))] rounded-[8px] overflow-hidden">
            <div className="divide-y divide-[var(--rf-line,var(--rf-border))]">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-12 px-4 flex items-center gap-4 animate-pulse">
                  <div className="h-3 w-20 bg-[var(--rf-subtle,var(--rf-bg))] rounded" />
                  <div className="h-3 w-48 bg-[var(--rf-subtle,var(--rf-bg))] rounded flex-1" />
                  <div className="h-3 w-16 bg-[var(--rf-subtle,var(--rf-bg))] rounded" />
                  <div className="h-7 w-24 bg-[var(--rf-subtle,var(--rf-bg))] rounded-[6px]" />
                </div>
              ))}
            </div>
          </div>
        )}

        {fetchError && !loading && (
          <div className="bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line,var(--rf-border))] rounded-[8px] p-8 text-center">
            <AlertTriangle
              size={18}
              strokeWidth={1.75}
              className="text-[var(--rf-danger)] mx-auto mb-2"
            />
            <p className="text-[13px] text-[var(--rf-danger)] m-0 mb-3">
              Failed to load routes: {fetchError}
            </p>
            <button
              type="button"
              onClick={fetchRoutes}
              className="h-8 px-3 rounded-[6px] text-[13px] font-medium bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line-strong,var(--rf-border))] text-[var(--rf-ink,var(--rf-text))] hover:bg-[var(--rf-subtle,var(--rf-bg))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-2 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !fetchError && filteredRoutes.length === 0 && (
          <div className="bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line,var(--rf-border))] rounded-[8px] p-10 text-center">
            <p className="text-[13px] text-[var(--rf-muted)] m-0 mb-3">
              No routes match your filters
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="h-8 px-3 rounded-[6px] text-[13px] font-medium bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line-strong,var(--rf-border))] text-[var(--rf-ink,var(--rf-text))] hover:bg-[var(--rf-subtle,var(--rf-bg))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-2 cursor-pointer"
            >
              Clear filters
            </button>
          </div>
        )}

        {!loading && !fetchError && filteredRoutes.length > 0 && (
          <div className="bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line,var(--rf-border))] rounded-[8px] overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-[var(--rf-subtle,var(--rf-bg))] border-b border-[var(--rf-line,var(--rf-border))] text-[12px] font-medium uppercase text-[var(--rf-muted)]">
                  <th className="py-2.5 px-4">Date</th>
                  <th className="py-2.5 px-4">Name</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Stops</th>
                  <th className="py-2.5 px-4 text-right">Distance</th>
                  <th className="py-2.5 px-4 text-right">Duration</th>
                  <th className="py-2.5 px-4 text-right">Saved</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rf-line,var(--rf-border))]">
                {filteredRoutes.map((card) => {
                  const isLoading = loadingRoute === card.id;
                  const isCompleted = card.status === "Completed";
                  return (
                    <tr
                      key={card.id}
                      className="h-12 hover:bg-[var(--rf-subtle,var(--rf-bg))] transition-colors text-[13px]"
                    >
                      <td className="px-4 num text-[var(--rf-muted)] whitespace-nowrap">
                        {formatDate(card.date)}
                      </td>
                      <td className="px-4 font-medium text-[var(--rf-ink,var(--rf-text))] whitespace-nowrap">
                        {card.name}
                      </td>
                      <td className="px-4 whitespace-nowrap">
                        <span
                          className={`inline-block text-[12px] font-medium px-2 py-0.5 rounded-[4px] ${
                            isCompleted
                              ? "bg-[var(--rf-accent-soft)] text-[var(--rf-accent)]"
                              : "bg-[var(--rf-subtle,var(--rf-bg))] text-[var(--rf-warn)]"
                          }`}
                        >
                          {card.status}
                        </span>
                      </td>
                      <td className="px-4 text-right num text-[var(--rf-ink,var(--rf-text))]">
                        {card.stops}
                      </td>
                      <td className="px-4 text-right num text-[var(--rf-ink,var(--rf-text))] whitespace-nowrap">
                        {card.km > 0 ? `${card.km} km` : "—"}
                      </td>
                      <td className="px-4 text-right num text-[var(--rf-ink,var(--rf-text))] whitespace-nowrap">
                        {card.duration !== "0m" ? card.duration : "—"}
                      </td>
                      <td className="px-4 text-right num text-[var(--rf-accent)] whitespace-nowrap">
                        {card.saved}
                      </td>
                      <td className="px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleLoadRoute(card)}
                          disabled={isLoading}
                          className="h-8 px-3 rounded-[6px] text-[13px] font-medium bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line-strong,var(--rf-border))] text-[var(--rf-ink,var(--rf-text))] hover:bg-[var(--rf-subtle,var(--rf-bg))] disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-2 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          {isLoading && <Loader2 size={16} strokeWidth={1.75} className="spin" />}
                          <span>{isLoading ? "Loading…" : "Load route"}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
