import { RoleRoute } from "@/components/role-guard";
import { PortalShell, type NavItem } from "@/components/portal-shell";
import { BarChart3, Database, Settings2, FileDown } from "lucide-react";
import { useState } from "react";
import { Analytics } from "./Analytics";
import { Engine } from "./Engine";
import { Manage } from "./Manage";
import { Reports } from "./Reports";

const NAV: NavItem[] = [
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "engine", label: "Allocation engine", icon: Database },
  { id: "manage", label: "Manage records", icon: Settings2 },
  { id: "reports", label: "Reports & export", icon: FileDown },
];

const TITLES: Record<string, { title: string; subtitle: string }> = {
  analytics: { title: "Scheme analytics", subtitle: "System-wide totals, distributions, and pipeline health" },
  engine: { title: "AI allocation engine", subtitle: "Run the engine and inspect the latest allocation log" },
  manage: { title: "Manage records", subtitle: "Users, roles, and every internship in the scheme" },
  reports: { title: "Reports & export", subtitle: "CSV exports for offline analysis and records" },
};

export default function AdminPortal() {
  const [tab, setTab] = useState("analytics");

  return (
    <RoleRoute role="admin">
      <PortalShell
        nav={NAV}
        active={tab}
        onNavigate={setTab}
        title={TITLES[tab]?.title ?? "Admin"}
        subtitle={TITLES[tab]?.subtitle}
        variant="navy"
      >
        {tab === "analytics" && <Analytics />}
        {tab === "engine" && <Engine />}
        {tab === "manage" && <Manage />}
        {tab === "reports" && <Reports />}
      </PortalShell>
    </RoleRoute>
  );
}
