import { useRef, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import {
  Route as RouteIcon,
  Upload,
  Download,
  Loader2,
  RefreshCw,
  Zap,
  Menu,
  X,
} from "lucide-react";
import { useDashboard } from "./DashboardContext";
import { Stop } from "../types";

const navItems = [
  { label: "Overview", to: "/dashboard" },
  { label: "Routes", to: "/routes" },
  { label: "Analytics", to: "/analytics" },
  { label: "Settings", to: "/settings" },
] as const;

export function Topbar() {
  const location = useLocation();
  const isDashboard = location.pathname === "/dashboard";
  const csvInputRef = useRef<HTMLInputElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const {
    optimizing,
    optimized,
    handleOptimize,
    stops,
    setStops,
    showToast,
  } = useDashboard();

  const handleCSVImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const lines = text.trim().split("\n").slice(1); // skip header
      const imported: Stop[] = [];
      lines.forEach((line, i) => {
        const parts = line.split(",");
        const name = parts[0]?.trim();
        const address = parts[1]?.trim();
        const lat = parseFloat(parts[2]);
        const lng = parseFloat(parts[3]);
        if (!name || isNaN(lat) || isNaN(lng)) return;
        imported.push({
          id: Date.now().toString() + i,
          name,
          address: address || "",
          lat,
          lng,
          eta: "--",
          isDepot: false,
        });
      });
      if (imported.length === 0) {
        showToast("CSV must have columns: name, address, lat, lng", "error");
        return;
      }
      setStops((prev) => [...prev, ...imported]);
      showToast(`${imported.length} stop${imported.length !== 1 ? "s" : ""} imported`, "success");
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(stops, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `routeforge-route-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Route exported as JSON", "success");
  };

  return (
    <header className="sticky top-0 z-40 w-full h-12 flex items-center justify-between px-4 bg-[var(--rf-panel,var(--rf-surface))] border-b border-[var(--rf-line,var(--rf-border))]">
      {/* Left — logo + wordmark + desktop nav links */}
      <div className="flex items-center gap-6 h-full">
        <Link
          to="/"
          className="flex items-center gap-2 no-underline rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-2"
        >
          <RouteIcon size={18} strokeWidth={1.75} className="text-[var(--rf-accent)]" />
          <span className="font-semibold text-[14px] tracking-tight text-[var(--rf-ink,var(--rf-text))]">
            RouteForge
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-5 h-full" aria-label="Primary">
          {navItems.map((item) => {
            const isActive = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={isActive ? "page" : undefined}
                className="h-full inline-flex items-center text-[13px] font-medium border-b-2 transition-colors no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-2"
                activeProps={{
                  className: "border-[var(--rf-accent)] text-[var(--rf-ink,var(--rf-text))]",
                }}
                inactiveProps={{
                  className:
                    "border-transparent text-[var(--rf-muted)] hover:text-[var(--rf-ink,var(--rf-text))]",
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Right — page actions + mobile menu */}
      <div className="flex items-center gap-2">
        {isDashboard && (
          <>
            <input
              ref={csvInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleCSVImport}
            />

            <button
              type="button"
              onClick={() => csvInputRef.current?.click()}
              aria-label="Import CSV"
              className="h-8 inline-flex items-center gap-1.5 rounded-[6px] px-2.5 md:px-3 text-[13px] font-medium bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line-strong,var(--rf-border))] text-[var(--rf-ink,var(--rf-text))] hover:bg-[var(--rf-subtle,var(--rf-bg))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-2 cursor-pointer transition-colors"
            >
              <Upload size={16} strokeWidth={1.75} />
              <span className="hidden md:inline">Import CSV</span>
            </button>

            <button
              type="button"
              onClick={handleExport}
              aria-label="Export route"
              className="h-8 inline-flex items-center gap-1.5 rounded-[6px] px-2.5 md:px-3 text-[13px] font-medium bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line-strong,var(--rf-border))] text-[var(--rf-ink,var(--rf-text))] hover:bg-[var(--rf-subtle,var(--rf-bg))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-2 cursor-pointer transition-colors"
            >
              <Download size={16} strokeWidth={1.75} />
              <span className="hidden md:inline">Export</span>
            </button>

            <button
              type="button"
              onClick={handleOptimize}
              disabled={optimizing}
              aria-label={optimizing ? "Optimizing" : optimized ? "Re-optimize" : "Optimize Route"}
              className="h-8 inline-flex items-center gap-1.5 rounded-[6px] px-2.5 md:px-3.5 text-[13px] font-medium text-white bg-[var(--rf-accent)] hover:bg-[var(--rf-accent-hover,#115E59)] disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-2 cursor-pointer transition-colors select-none"
            >
              {optimizing ? (
                <>
                  <Loader2 size={16} strokeWidth={1.75} className="spin" />
                  <span className="hidden md:inline">Optimizing…</span>
                </>
              ) : optimized ? (
                <>
                  <RefreshCw size={16} strokeWidth={1.75} />
                  <span className="hidden md:inline">Re-optimize</span>
                </>
              ) : (
                <>
                  <Zap size={16} strokeWidth={1.75} />
                  <span className="hidden md:inline">Optimize Route</span>
                </>
              )}
            </button>
          </>
        )}

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileMenuOpen}
          className="md:hidden h-8 w-8 inline-flex items-center justify-center rounded-[6px] bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line-strong,var(--rf-border))] text-[var(--rf-ink,var(--rf-text))] hover:bg-[var(--rf-subtle,var(--rf-bg))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-2 cursor-pointer"
        >
          {mobileMenuOpen ? <X size={16} strokeWidth={1.75} /> : <Menu size={16} strokeWidth={1.75} />}
        </button>
      </div>

      {/* Mobile dropdown */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden absolute top-12 left-0 right-0 bg-[var(--rf-panel,var(--rf-surface))] border-b border-[var(--rf-line,var(--rf-border))] shadow-[0_4px_16px_rgba(15,23,42,0.08)] px-4 py-2 flex flex-col gap-1 z-50"
        >
          {navItems.map((item) => {
            const isActive = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={isActive ? "page" : undefined}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-[6px] text-[13px] font-medium no-underline transition-colors"
                activeProps={{
                  className: "bg-[var(--rf-accent-soft)] text-[var(--rf-accent)]",
                }}
                inactiveProps={{
                  className: "text-[var(--rf-muted)] hover:bg-[var(--rf-subtle,var(--rf-bg))] hover:text-[var(--rf-ink,var(--rf-text))]",
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}
