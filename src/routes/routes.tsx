import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useDashboard } from "@/components/DashboardContext";
import { getSavedRoutes, getRouteById, SavedRoute } from "@/utils/api";

export const Route = createFileRoute("/routes")({
  head: () => ({
    meta: [
      { title: "Saved Routes — RouteForge" },
      { name: "description", content: "View and manage past optimised delivery routes." },
    ],
  }),
  component: RoutesPage,
});

// ─── Types ────────────────────────────────────────────────────────────────────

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

function formatDuration(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
}

function toCard(r: SavedRoute): RouteCard {
  return {
    id:       r.id,
    date:     r.date,
    status:   r.status === "completed" ? "Completed" : "Draft",
    name:     r.name,
    stops:    r.stops,
    km:       r.distance_km,
    duration: formatDuration(r.duration_minutes),
    saved:    r.saved_minutes > 0 ? `${r.saved_minutes} min` : "—",
  };
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function SummaryStat({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ flex: 1, background: "var(--rf-surface)", border: "0.5px solid var(--rf-border)", borderRadius: "10px", padding: "12px 16px" }}>
      <p style={{ fontSize: "11px", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.07em", color: "var(--rf-muted)", marginBottom: "4px" }}>{label}</p>
      <p style={{ fontSize: "22px", fontWeight: 700, color: "var(--rf-dark)", lineHeight: 1 }}>{value}</p>
    </div>
  );
}

function PillButton({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        background:   active ? "var(--rf-primary)" : "var(--rf-surface)",
        color:        active ? "white" : "var(--rf-muted)",
        border:       "none",
        borderRadius: "99px",
        padding:      "4px 14px",
        fontSize:     "12px",
        fontWeight:   active ? 500 : 400,
        cursor:       "pointer",
        transition:   "all 0.15s ease",
      }}
    >
      {label}
    </button>
  );
}

function RouteCardItem({
  card,
  onLoad,
  loading,
}: {
  card: RouteCard;
  onLoad: (card: RouteCard) => void;
  loading: boolean;
}) {
  const isCompleted = card.status === "Completed";
  const displayDate = new Date(card.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div style={{ background: "white", borderRadius: "14px", border: "1px solid var(--rf-border)", padding: "18px 20px", display: "flex", flexDirection: "column", gap: "12px" }}>
      {/* ROW 1 — date + status */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: "12px", background: "var(--rf-surface)", color: "var(--rf-muted)", padding: "3px 10px", borderRadius: "99px" }}>{displayDate}</span>
        <span style={{ fontSize: "11px", fontWeight: 500, padding: "3px 10px", borderRadius: "99px", background: isCompleted ? "#DCFCE7" : "#FEF3C7", color: isCompleted ? "#166534" : "#92400E" }}>{card.status}</span>
      </div>

      {/* ROW 2 — name */}
      <p style={{ fontSize: "15px", fontWeight: 600, color: "var(--rf-dark)", margin: 0 }}>{card.name}</p>

      {/* ROW 3 — pills */}
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
        {[
          { icon: "ti-map-pin", text: `${card.stops} stops` },
          { icon: "ti-road",    text: card.km > 0 ? `${card.km} km` : "—" },
          { icon: "ti-clock",   text: card.duration !== "0m" ? card.duration : "—" },
        ].map(p => (
          <span key={p.icon} style={{ display: "inline-flex", alignItems: "center", gap: "4px", background: "var(--rf-surface)", borderRadius: "99px", padding: "4px 12px", fontSize: "12px", color: "var(--rf-muted)" }}>
            <i className={`ti ${p.icon}`} style={{ fontSize: "12px" }} />{p.text}
          </span>
        ))}
      </div>

      {/* ROW 4 — savings + actions */}
      <div style={{ borderTop: "1px solid var(--rf-border)", paddingTop: "12px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "12px", color: "var(--rf-accent)" }}>
          <i className="ti ti-trending-down" style={{ fontSize: "13px" }} />
          {card.saved !== "—" ? `Saved ${card.saved} vs naive` : "Draft"}
        </span>
        <div style={{ display: "flex", gap: "6px" }}>
          <button
            onClick={() => onLoad(card)}
            disabled={loading}
            style={{ border: "1px solid var(--rf-border)", borderRadius: "8px", padding: "5px 12px", fontSize: "12px", color: "var(--rf-dark)", background: "transparent", cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.6 : 1 }}
          >
            View map
          </button>
          <button
            onClick={() => onLoad(card)}
            disabled={loading}
            style={{ background: "var(--rf-primary)", border: "none", borderRadius: "8px", padding: "5px 12px", fontSize: "12px", fontWeight: 500, color: "white", cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.6 : 1, display: "inline-flex", alignItems: "center", gap: "5px" }}
          >
            {loading && <i className="ti ti-loader-2 spin" style={{ fontSize: "11px" }} />}
            {loading ? "Loading…" : "Load route"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function RoutesPage() {
  const { setPageTitle, setPageSubtitle, setHeaderAction, setStops, showToast } = useDashboard();
  const navigate = useNavigate();

  const [routes,        setRoutes]        = useState<RouteCard[]>([]);
  const [loading,       setLoading]       = useState(true);
  const [fetchError,    setFetchError]    = useState<string | null>(null);
  const [loadingRoute,  setLoadingRoute]  = useState<string | null>(null);

  // Filter state
  const [search,        setSearch]        = useState("");
  const [filterOpen,    setFilterOpen]    = useState(false);
  const [statusFilter,  setStatusFilter]  = useState<"all" | "Completed" | "Draft">("all");
  const [dateFilter,    setDateFilter]    = useState<"all" | "week" | "month">("all");

  useEffect(() => {
    setPageTitle("Saved routes");
    setPageSubtitle("View and manage past routes");
    setHeaderAction(null);
  }, [setPageTitle, setPageSubtitle, setHeaderAction]);

  useEffect(() => {
    getSavedRoutes()
      .then(data => { setRoutes(data.map(toCard)); setLoading(false); })
      .catch(err  => { setFetchError(err.message); setLoading(false); });
  }, []);

  const handleLoadRoute = async (card: RouteCard) => {
    setLoadingRoute(card.id);
    try {
      const detail = await getRouteById(card.id);
      // Map RouteDetail.stops → frontend Stop[]
      setStops(detail.stops.map(s => ({
        id:      s.id,
        name:    s.name,
        address: s.address,
        lat:     s.lat,
        lng:     s.lng,
        eta:     s.eta ?? undefined,
        isDepot: s.isDepot ?? false,
      })));
      showToast(`Route loaded: ${card.name}`, "success");
      navigate({ to: "/dashboard" });
    } catch {
      showToast("Failed to load route — try again", "error");
    } finally {
      setLoadingRoute(null);
    }
  };

  // Derived summary stats from real data
  const completedRoutes = routes.filter(r => r.status === "Completed");
  const avgSaved = completedRoutes.length
    ? Math.round(completedRoutes.reduce((s, r) => s + parseFloat(r.saved) || 0, 0) / completedRoutes.length)
    : 0;
  const totalKm = routes.reduce((s, r) => s + r.km, 0).toFixed(1);

  const summaryStats = [
    { label: "Total routes",   value: loading ? "…" : String(routes.length) },
    { label: "Avg time saved", value: loading ? "…" : avgSaved > 0 ? `${avgSaved} min` : "—" },
    { label: "Total km",       value: loading ? "…" : `${totalKm} km` },
  ];

  // Combined filter
  const filteredRoutes = routes
    .filter(r => search === "" || r.name.toLowerCase().includes(search.toLowerCase()))
    .filter(r => statusFilter === "all" || r.status === statusFilter)
    .filter(r => {
      if (dateFilter === "all") return true;
      const date = new Date(r.date);
      const now  = new Date();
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

  return (
    <div style={{ height: "100%", backgroundColor: "var(--rf-bg)", padding: "24px", overflowY: "auto", boxSizing: "border-box" }}>
      {/* Summary stat row */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
        {summaryStats.map(s => <SummaryStat key={s.label} label={s.label} value={s.value} />)}
      </div>

      {/* Header row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: filterOpen ? "12px" : "20px", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h1 style={{ fontSize: "20px", fontWeight: 600, color: "var(--rf-dark)", margin: 0 }}>Saved Routes</h1>
          <p style={{ fontSize: "13px", color: "var(--rf-muted)", marginTop: "2px" }}>
            {loading ? "Loading…" : `${routes.length} routes`}
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <input
            type="text"
            placeholder="Search routes..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ background: "white", border: "1px solid var(--rf-border)", borderRadius: "8px", padding: "7px 12px", fontSize: "13px", width: "220px", color: "var(--rf-text)", outline: "none" }}
          />
          <button
            onClick={() => setFilterOpen(p => !p)}
            style={{ display: "inline-flex", alignItems: "center", gap: "6px", border: "1px solid var(--rf-border)", borderRadius: "8px", padding: "7px 12px", fontSize: "13px", color: filterOpen ? "var(--rf-primary)" : "var(--rf-muted)", background: filterOpen ? "var(--rf-surface)" : "white", cursor: "pointer" }}
          >
            <i className={`ti ${filterOpen ? "ti-x" : "ti-filter"}`} style={{ fontSize: "14px" }} />
            {filterOpen ? "Close" : "Filter"}
          </button>
        </div>
      </div>

      {/* Filter panel */}
      {filterOpen && (
        <div style={{ background: "white", border: "1px solid var(--rf-border)", borderRadius: "12px", padding: "16px 20px", marginBottom: "20px", display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontSize: "12px", fontWeight: 500, color: "var(--rf-muted)", width: "80px" }}>Status</span>
            <div style={{ display: "flex", gap: "6px" }}>
              {(["all", "Completed", "Draft"] as const).map(v => (
                <PillButton key={v} label={v === "all" ? "All" : v} active={statusFilter === v} onClick={() => setStatusFilter(v)} />
              ))}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontSize: "12px", fontWeight: 500, color: "var(--rf-muted)", width: "80px" }}>Date range</span>
            <div style={{ display: "flex", gap: "6px" }}>
              {([{ v: "all", l: "All time" }, { v: "week", l: "This week" }, { v: "month", l: "This month" }] as const).map(({ v, l }) => (
                <PillButton key={v} label={l} active={dateFilter === v} onClick={() => setDateFilter(v)} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Loading / error states */}
      {loading && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "14px" }}>
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} style={{ background: "white", borderRadius: "14px", border: "1px solid var(--rf-border)", padding: "18px 20px", height: "140px", opacity: 0.5 }}>
              <div style={{ background: "var(--rf-surface)", height: "10px", borderRadius: "6px", width: "40%", marginBottom: "12px" }} />
              <div style={{ background: "var(--rf-surface)", height: "14px", borderRadius: "6px", width: "70%", marginBottom: "12px" }} />
              <div style={{ background: "var(--rf-surface)", height: "10px", borderRadius: "6px", width: "55%" }} />
            </div>
          ))}
        </div>
      )}

      {fetchError && !loading && (
        <div style={{ textAlign: "center", padding: "40px", color: "#DC2626", fontSize: "13px" }}>
          <i className="ti ti-alert-triangle" style={{ fontSize: "18px", display: "block", marginBottom: "8px" }} />
          Failed to load routes: {fetchError}
        </div>
      )}

      {/* Cards grid */}
      {!loading && !fetchError && (
        filteredRoutes.length > 0 ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "14px" }}>
            {filteredRoutes.map(card => (
              <RouteCardItem
                key={card.id}
                card={card}
                onLoad={handleLoadRoute}
                loading={loadingRoute === card.id}
              />
            ))}
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "60px", color: "var(--rf-muted)", fontSize: "13px" }}>
            No routes match your search.
          </div>
        )
      )}
    </div>
  );
}
