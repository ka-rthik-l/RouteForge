import React from "react";
import { useLocation } from "@tanstack/react-router";
import { Topbar } from "./Topbar";
import { Toast } from "./Toast";
import { DashboardProvider, useDashboard } from "./DashboardContext";

function LayoutInner({ children }: { children: React.ReactNode }) {
  const { toast } = useDashboard();
  const location = useLocation();
  const isDashboard = location.pathname === "/dashboard";

  return (
    <div className="min-h-screen flex flex-col bg-[var(--rf-bg)]">
      <Topbar />
      <main
        className={`h-[calc(100vh-48px)] ${isDashboard ? "overflow-hidden" : "overflow-y-auto"}`}
      >
        {children}
      </main>
      <Toast message={toast.message} type={toast.type} visible={toast.visible} />
    </div>
  );
}

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <DashboardProvider>
    <LayoutInner>{children}</LayoutInner>
  </DashboardProvider>
);
