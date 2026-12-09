import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { ToastState } from "./DashboardContext";

export function Toast({ message, type, visible }: ToastState) {
  const borderClass =
    type === "success"
      ? "border-l-[var(--rf-accent)]"
      : type === "error"
        ? "border-l-[var(--rf-danger)]"
        : "border-l-[var(--rf-line-strong,var(--rf-border))]";

  const Icon = type === "success" ? CheckCircle2 : type === "error" ? AlertCircle : Info;

  const iconClass =
    type === "success"
      ? "text-[var(--rf-accent)]"
      : type === "error"
        ? "text-[var(--rf-danger)]"
        : "text-[var(--rf-muted)]";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] max-w-[360px] bg-[var(--rf-panel,var(--rf-surface))] text-[var(--rf-ink,var(--rf-text))] border border-[var(--rf-line,var(--rf-border))] border-l-[3px] ${borderClass} rounded-[6px] px-3.5 py-2.5 text-[13px] font-medium shadow-[0_4px_16px_rgba(15,23,42,0.08)] flex items-center gap-2 whitespace-nowrap transition-all duration-200 ${
        visible
          ? "opacity-100 translate-y-0 pointer-events-auto"
          : "opacity-0 translate-y-2 pointer-events-none"
      }`}
    >
      <Icon size={16} strokeWidth={1.75} className={`flex-shrink-0 ${iconClass}`} />
      <span>{message}</span>
    </div>
  );
}
