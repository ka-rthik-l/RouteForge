import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Loader2, Route as RouteIcon, Search, X } from "lucide-react";
import { MapView } from "@/components/MapView";
import { StopList } from "@/components/StopList";
import { useDashboard } from "@/components/DashboardContext";
import { formatMinutes } from "@/utils/helpers";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — RouteForge" },
      {
        name: "description",
        content: "Plan, optimize, and dispatch delivery routes from the RouteForge dashboard.",
      },
    ],
  }),
  component: Dashboard,
});

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

function parseDurationMinutes(durationStr: string): number {
  const hMatch = durationStr.match(/(\d+)h/);
  const mMatch = durationStr.match(/(\d+)m/);
  const hours = hMatch ? parseInt(hMatch[1], 10) : 0;
  const mins = mMatch ? parseInt(mMatch[1], 10) : 0;
  return hours * 60 + mins;
}

function parseSavedMinutes(savedStr: string): number {
  const match = savedStr.match(/(\d+)/);
  return match ? parseInt(match[1], 10) : 0;
}

function Dashboard() {
  const {
    stops,
    optimizing,
    optimized,
    handleReorder,
    handleRemoveStop,
    requestAddStop,
    addStopFromSearch,
    addStopRequested,
    setStops,
    distance,
    duration,
    saved,
    settings,
    showToast,
    setPageTitle,
    setPageSubtitle,
  } = useDashboard();

  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<NominatimResult[]>([]);
  const [searching, setSearching] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setPageTitle("Overview");
    setPageSubtitle("Plan and optimize your route");
  }, [setPageTitle, setPageSubtitle]);

  useEffect(() => {
    if (!addStopRequested) return;
    searchInputRef.current?.focus();
    const wrap = searchWrapRef.current;
    if (wrap) {
      wrap.classList.add("search-highlight");
      setTimeout(() => wrap.classList.remove("search-highlight"), 1000);
    }
  }, [addStopRequested]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSuggestions([]);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleQueryChange = (val: string) => {
    setQuery(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (val.length < 3) {
      setSuggestions([]);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(val)}&limit=5&countrycodes=in&viewbox=74.8,12.0,77.6,8.0`,
          { headers: { "Accept-Language": "en" } },
        );
        const data: NominatimResult[] = await res.json();
        setSuggestions(data);
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 400);
  };

  const handleSelectSuggestion = (item: NominatimResult) => {
    const lat = parseFloat(item.lat);
    const lng = parseFloat(item.lon);
    const name = item.display_name.split(",")[0].trim();
    const address = item.display_name;
    addStopFromSearch(name, address, lat, lng);
    showToast(`${name} added to route`, "success");
    setQuery("");
    setSuggestions([]);
  };

  const optimizedMins = parseDurationMinutes(duration);
  const savedMins = parseSavedMinutes(saved);
  const naiveMins = optimizedMins + savedMins;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[var(--rf-bg)]">
      {/* Full-bleed Map */}
      <div className="h-full w-full">
        <MapView
          stops={stops}
          optimized={optimized}
          returnToDepot={settings.return_to_depot}
          onStopMove={(id, lat, lng) => {
            setStops((prev) => prev.map((s) => (s.id === id ? { ...s, lat, lng } : s)));
          }}
          showBadge={optimized}
          savedLabel={saved.replace(/^−/, "")}
          addStopRequested={addStopRequested}
          onAddStop={(name, address, lat, lng) => {
            addStopFromSearch(name, address, lat, lng);
            showToast(`${name} added to route`, "success");
          }}
        />
      </div>

      {/* Optimizing map overlay */}
      {optimizing && (
        <div className="absolute inset-0 z-[1050] bg-white/40 flex items-center justify-center pointer-events-auto">
          <div className="bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line,var(--rf-border))] rounded-[8px] px-4 py-2.5 shadow-[0_4px_16px_rgba(15,23,42,0.08)] flex items-center gap-2 text-[13px] font-medium text-[var(--rf-ink,var(--rf-text))]">
            <Loader2 size={16} strokeWidth={1.75} className="text-[var(--rf-accent)] spin" />
            <span>Solving route…</span>
          </div>
        </div>
      )}

      {/* Floating Left Panel (bottom sheet <900px) */}
      <aside className="absolute z-[1100] bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line,var(--rf-border))] rounded-[8px] shadow-[0_4px_16px_rgba(15,23,42,0.08)] flex flex-col overflow-hidden min-[900px]:top-3 min-[900px]:left-3 min-[900px]:bottom-3 min-[900px]:w-[340px] max-[899px]:left-0 max-[899px]:right-0 max-[899px]:bottom-0 max-[899px]:max-h-[55%] max-[899px]:rounded-b-none">
        {/* 1. Search */}
        <div className="p-4 border-b border-[var(--rf-line,var(--rf-border))]" ref={searchWrapRef}>
          <div className="relative">
            <div className="h-8 bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line-strong,var(--rf-border))] rounded-[6px] px-2.5 flex items-center gap-2 focus-within:ring-2 focus-within:ring-[var(--rf-accent)]">
              {searching ? (
                <Loader2
                  size={16}
                  strokeWidth={1.75}
                  className="text-[var(--rf-accent)] flex-shrink-0 spin"
                />
              ) : (
                <Search
                  size={16}
                  strokeWidth={1.75}
                  className="text-[var(--rf-muted)] flex-shrink-0"
                />
              )}
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                placeholder="Search an address to add a stop"
                className="w-full bg-transparent border-none outline-none text-[13px] text-[var(--rf-ink,var(--rf-text))] placeholder:text-[var(--rf-muted)]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setSuggestions([]);
                  }}
                  aria-label="Clear search"
                  className="text-[var(--rf-muted)] hover:text-[var(--rf-ink,var(--rf-text))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] rounded-[4px] p-0.5 cursor-pointer"
                >
                  <X size={16} strokeWidth={1.75} />
                </button>
              )}
            </div>

            {suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-9 z-50 bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line,var(--rf-border))] rounded-[6px] shadow-[0_4px_16px_rgba(15,23,42,0.08)] overflow-hidden">
                {suggestions.map((item, i) => (
                  <button
                    key={item.place_id}
                    type="button"
                    onMouseDown={() => handleSelectSuggestion(item)}
                    className={`block w-full px-3 py-2 text-left bg-transparent hover:bg-[var(--rf-subtle,var(--rf-bg))] focus-visible:outline-none focus-visible:bg-[var(--rf-subtle,var(--rf-bg))] cursor-pointer truncate transition-colors ${
                      i > 0 ? "border-t border-[var(--rf-line,var(--rf-border))]" : ""
                    }`}
                  >
                    <span className="text-[13px] font-medium text-[var(--rf-ink,var(--rf-text))]">
                      {item.display_name.split(",")[0].trim()}
                    </span>
                    <span className="text-[12px] text-[var(--rf-muted)] ml-1.5">
                      {item.display_name.split(",").slice(1, 3).join(",").trim()}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 2. Result card */}
        <div className="p-4 border-b border-[var(--rf-line,var(--rf-border))]">
          {optimizing ? (
            <div className="rounded-[6px] bg-[var(--rf-subtle,var(--rf-bg))] p-3 animate-pulse space-y-2">
              <div className="h-3 w-20 bg-[var(--rf-line,var(--rf-border))] rounded" />
              <div className="h-8 w-28 bg-[var(--rf-line,var(--rf-border))] rounded" />
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="h-8 bg-[var(--rf-line,var(--rf-border))] rounded" />
                <div className="h-8 bg-[var(--rf-line,var(--rf-border))] rounded" />
              </div>
            </div>
          ) : optimized ? (
            <div className="rounded-[6px] bg-[var(--rf-subtle,var(--rf-bg))] p-3">
              <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-[var(--rf-muted)] m-0">
                TIME SAVED
              </p>
              <p className="num text-[32px] font-semibold text-[var(--rf-accent)] leading-tight mt-0.5 mb-2">
                {savedMins} min
              </p>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[var(--rf-line,var(--rf-border))]">
                <div>
                  <p className="text-[12px] text-[var(--rf-muted)] m-0">Drive time</p>
                  <p className="num text-[16px] font-semibold text-[var(--rf-ink,var(--rf-text))] m-0 mt-0.5">
                    {formatMinutes(optimizedMins)}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] text-[var(--rf-muted)] m-0">Distance</p>
                  <p className="num text-[16px] font-semibold text-[var(--rf-ink,var(--rf-text))] m-0 mt-0.5">
                    {distance}
                  </p>
                </div>
              </div>
              <p className="text-[12px] text-[var(--rf-muted)] mt-2 pt-2 border-t border-[var(--rf-line,var(--rf-border))] m-0">
                Naive order <span className="num">{formatMinutes(naiveMins)}</span> → Optimized{" "}
                <span className="num text-[var(--rf-ink,var(--rf-text))] font-medium">
                  {formatMinutes(optimizedMins)}
                </span>
              </p>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 text-[var(--rf-muted)] py-1">
              <RouteIcon size={16} strokeWidth={1.75} className="flex-shrink-0" />
              <p className="text-[13px] m-0">Add stops, then optimize to find the fastest order</p>
            </div>
          )}
        </div>

        {/* 3 & 4. Stop list + Add stop footer */}
        <div className="p-4 flex-1 min-h-0 flex flex-col">
          <StopList
            stops={stops}
            onReorder={handleReorder}
            onRemoveStop={handleRemoveStop}
            onAddStop={requestAddStop}
          />
        </div>
      </aside>
    </div>
  );
}
