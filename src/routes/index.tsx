import { createFileRoute, Link } from "@tanstack/react-router";
import { Navbar, GITHUB_URL } from "@/components/Navbar";
import { Cpu, Database, Map, MapPin, Atom, Zap } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "RouteForge — Route optimization for delivery drivers" },
      {
        name: "description",
        content:
          "Enter your delivery stops. RouteForge reads real road travel times from OSRM and solves the best sequence with Google OR-Tools.",
      },
      { property: "og:title", content: "RouteForge — Route optimization for delivery drivers" },
      {
        property: "og:description",
        content:
          "Enter your delivery stops. RouteForge reads real road travel times from OSRM and solves the best sequence with Google OR-Tools.",
      },
    ],
  }),
  component: Index,
});

const steps = [
  {
    num: "01",
    title: "Add your stops",
    body: "Search an address, or import a CSV.",
  },
  {
    num: "02",
    title: "Optimize",
    body: "A real driving-time matrix is built from OSRM and OR-Tools finds the shortest sequence.",
  },
  {
    num: "03",
    title: "Drive the route",
    body: "See the order and the time saved on the map, export it as JSON.",
  },
];

const modes = [
  {
    name: "Fast",
    does: "Builds a nearest-arc initial tour without local search.",
    when: "Quick previews when editing stops.",
  },
  {
    name: "Balanced",
    does: "Runs Guided Local Search on top of the initial tour.",
    when: "Default mode for everyday delivery routes.",
  },
  {
    name: "Best",
    does: "Uses Christofides construction followed by Guided Local Search.",
    when: "Dense stop lists where route quality matters most.",
  },
];

const techStack = [
  { name: "Google OR-Tools", icon: Cpu },
  { name: "OSRM", icon: MapPin },
  { name: "FastAPI", icon: Zap },
  { name: "React", icon: Atom },
  { name: "Leaflet", icon: Map },
  { name: "SQLAlchemy", icon: Database },
];

function Index() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--rf-bg)] text-[var(--rf-ink,var(--rf-text))] overflow-x-hidden">
      <Navbar />

      <main className="flex-1">
        {/* 1. Hero */}
        <section className="max-w-[1040px] mx-auto px-4 sm:px-6 py-24">
          <p className="text-[13px] font-medium text-[var(--rf-accent)] m-0 mb-3">
            Route optimization for delivery drivers
          </p>
          <h1 className="text-[36px] sm:text-[48px] font-semibold tracking-tight text-[var(--rf-ink,var(--rf-text))] leading-[1.1] max-w-[680px] m-0">
            Visit every stop in the fastest order.
          </h1>
          <p className="text-[16px] sm:text-[18px] text-[var(--rf-ink-2,var(--rf-muted))] leading-relaxed max-w-[560px] mt-4 m-0">
            Enter your delivery stops. RouteForge reads real road travel times from OSRM and solves
            the best sequence with Google OR-Tools.
          </p>

          <div className="flex flex-wrap items-center gap-3 mt-8">
            <Link
              to="/dashboard"
              className="h-9 px-4 inline-flex items-center justify-center rounded-[6px] text-[13px] font-medium text-white bg-[var(--rf-accent)] hover:bg-[var(--rf-accent-hover,#115E59)] no-underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-2"
            >
              Launch app
            </Link>
            <a
              href="#how-it-works"
              className="h-9 px-4 inline-flex items-center justify-center rounded-[6px] text-[13px] font-medium bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line-strong,var(--rf-border))] text-[var(--rf-ink,var(--rf-text))] hover:bg-[var(--rf-subtle,var(--rf-bg))] no-underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-2"
            >
              How it works
            </a>
          </div>

          {/* Decorative inline SVG route illustration */}
          <div className="mt-12 w-full max-w-[960px] bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line,var(--rf-border))] rounded-[8px] overflow-hidden">
            <svg
              viewBox="0 0 960 280"
              className="w-full h-auto block"
              role="img"
              aria-label="Illustrative delivery route from Depot through stops 1 to 5"
            >
              <defs>
                <pattern id="rf-grid" width="32" height="32" patternUnits="userSpaceOnUse">
                  <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#E2E8F0" strokeWidth="1" />
                </pattern>
                <marker
                  id="rf-arrow"
                  viewBox="0 0 10 10"
                  refX="6"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#0F766E" />
                </marker>
              </defs>

              <rect width="960" height="280" fill="url(#rf-grid)" />

              {/* Route path */}
              <path
                d="M 110 180 L 250 90 L 430 155 L 600 75 L 740 175 L 855 110 L 110 180"
                fill="none"
                stroke="#0F766E"
                strokeWidth="3"
                strokeLinejoin="round"
                markerMid="url(#rf-arrow)"
              />

              {/* Depot */}
              <g transform="translate(110, 180)">
                <rect
                  x="-14"
                  y="-14"
                  width="28"
                  height="28"
                  rx="4"
                  fill="#0F766E"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <text
                  x="0"
                  y="4"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="12"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                >
                  D
                </text>
                <text
                  x="0"
                  y="30"
                  textAnchor="middle"
                  fill="#0F172A"
                  fontSize="12"
                  fontWeight="500"
                  fontFamily="Inter, sans-serif"
                >
                  Depot
                </text>
              </g>

              {/* Stops 1 to 5 */}
              {[
                { x: 250, y: 90, n: "1" },
                { x: 430, y: 155, n: "2" },
                { x: 600, y: 75, n: "3" },
                { x: 740, y: 175, n: "4" },
                { x: 855, y: 110, n: "5" },
              ].map((p) => (
                <g key={p.n} transform={`translate(${p.x}, ${p.y})`}>
                  <circle r="13" fill="#FFFFFF" stroke="#0F766E" strokeWidth="2.5" />
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fill="#0F766E"
                    fontSize="12"
                    fontWeight="600"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {p.n}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </section>

        {/* 2. How it works */}
        <section
          id="how-it-works"
          className="max-w-[1040px] mx-auto px-4 sm:px-6 py-24 border-t border-[var(--rf-line,var(--rf-border))]"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {steps.map((step) => (
              <div key={step.num} className="space-y-3">
                <div className="w-8 h-8 rounded-[6px] bg-[var(--rf-accent-soft)] text-[var(--rf-accent)] num text-[14px] font-semibold flex items-center justify-center">
                  {step.num}
                </div>
                <h2 className="text-[16px] font-semibold text-[var(--rf-ink,var(--rf-text))] m-0">
                  {step.title}
                </h2>
                <p className="text-[14px] text-[var(--rf-ink-2,var(--rf-muted))] leading-relaxed m-0">
                  {step.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Modes */}
        <section className="max-w-[1040px] mx-auto px-4 sm:px-6 py-24 border-t border-[var(--rf-line,var(--rf-border))]">
          <div className="bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line,var(--rf-border))] rounded-[8px] overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-[var(--rf-subtle,var(--rf-bg))] border-b border-[var(--rf-line,var(--rf-border))] text-[12px] font-medium uppercase text-[var(--rf-muted)]">
                  <th className="py-2.5 px-4">Mode</th>
                  <th className="py-2.5 px-4">What it does</th>
                  <th className="py-2.5 px-4">When to use it</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rf-line,var(--rf-border))] text-[13px]">
                {modes.map((m) => (
                  <tr key={m.name}>
                    <td className="py-3 px-4 font-semibold text-[var(--rf-ink,var(--rf-text))] whitespace-nowrap">
                      {m.name}
                    </td>
                    <td className="py-3 px-4 text-[var(--rf-ink-2,var(--rf-muted))]">{m.does}</td>
                    <td className="py-3 px-4 text-[var(--rf-muted)]">{m.when}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 4. Built with */}
        <section
          id="built-with"
          className="max-w-[1040px] mx-auto px-4 sm:px-6 py-24 border-t border-[var(--rf-line,var(--rf-border))]"
        >
          <div className="flex flex-wrap items-center justify-between gap-6">
            {techStack.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.name}
                  className="flex items-center gap-2 text-[var(--rf-ink-2,var(--rf-muted))]"
                >
                  <Icon size={16} strokeWidth={1.75} className="text-[var(--rf-accent)]" />
                  <span className="text-[14px] font-medium text-[var(--rf-ink,var(--rf-text))]">
                    {item.name}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* 5. Benchmarks */}
        <section id="benchmarks">{/* TODO: Add real solver benchmarks */}</section>

        {/* 6. Final CTA band */}
        <section className="max-w-[1040px] mx-auto px-4 sm:px-6 py-24">
          <div className="bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line,var(--rf-border))] rounded-[8px] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <h2 className="text-[20px] font-semibold text-[var(--rf-ink,var(--rf-text))] m-0">
              Try it on a real set of stops.
            </h2>
            <Link
              to="/dashboard"
              className="h-9 px-4 inline-flex items-center justify-center rounded-[6px] text-[13px] font-medium text-white bg-[var(--rf-accent)] hover:bg-[var(--rf-accent-hover,#115E59)] no-underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-2 flex-shrink-0"
            >
              Launch app
            </Link>
          </div>
        </section>
      </main>

      {/* 7. Footer */}
      <footer className="border-t border-[var(--rf-line,var(--rf-border))] bg-[var(--rf-panel,var(--rf-surface))] px-4 sm:px-6 py-6">
        <div className="max-w-[1040px] mx-auto flex items-center justify-between text-[13px] text-[var(--rf-muted)]">
          <span>© 2026 RouteForge</span>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--rf-muted)] hover:text-[var(--rf-ink,var(--rf-text))] no-underline transition-colors rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-2"
          >
            GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
