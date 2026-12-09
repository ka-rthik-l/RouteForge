import { Route as RouteIcon } from "lucide-react";
import { Link } from "@tanstack/react-router";

export const GITHUB_URL = "https://github.com/YOUR-USERNAME/routeforge";

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 w-full h-14 bg-[var(--rf-panel,var(--rf-surface))] border-b border-[var(--rf-line,var(--rf-border))] px-4 sm:px-6">
      <nav className="max-w-[1040px] mx-auto h-full flex items-center justify-between gap-4">
        <Link
          to="/"
          className="flex items-center gap-2 no-underline rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-2"
        >
          <RouteIcon size={18} strokeWidth={1.75} className="text-[var(--rf-accent)]" />
          <span className="text-[14px] font-semibold tracking-tight text-[var(--rf-ink,var(--rf-text))]">
            RouteForge
          </span>
        </Link>

        <ul className="hidden md:flex items-center gap-6 list-none m-0 p-0">
          <li>
            <a
              href="#how-it-works"
              className="text-[13px] font-medium text-[var(--rf-muted)] hover:text-[var(--rf-ink,var(--rf-text))] no-underline transition-colors rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-2"
            >
              How it works
            </a>
          </li>
          <li>
            <a
              href="#built-with"
              className="text-[13px] font-medium text-[var(--rf-muted)] hover:text-[var(--rf-ink,var(--rf-text))] no-underline transition-colors rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-2"
            >
              Built with
            </a>
          </li>
          <li>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[13px] font-medium text-[var(--rf-muted)] hover:text-[var(--rf-ink,var(--rf-text))] no-underline transition-colors rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-2"
            >
              GitHub
            </a>
          </li>
        </ul>

        <Link
          to="/dashboard"
          className="h-9 px-4 inline-flex items-center justify-center rounded-[6px] text-[13px] font-medium text-white bg-[var(--rf-accent)] hover:bg-[var(--rf-accent-hover,#115E59)] no-underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-2 flex-shrink-0"
        >
          Launch app
        </Link>
      </nav>
    </header>
  );
}
