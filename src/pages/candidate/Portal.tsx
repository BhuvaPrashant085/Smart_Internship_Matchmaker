import { RoleRoute } from "@/components/role-guard";
import { PortalShell, type NavItem } from "@/components/portal-shell";
import {
  Briefcase, FileText, Inbox, LayoutDashboard, MessageSquare, UserRound,
} from "lucide-react";
import { useSearchParams } from "react-router";
import { useState } from "react";
import { Overview } from "./Overview";
import { Browse } from "./Browse";
import { Applications } from "./Applications";
import { Interviews } from "./Interviews";
import { Messages } from "./Messages";
import { Profile } from "./Profile";

const NAV: NavItem[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "browse", label: "Browse internships", icon: Briefcase },
  { id: "applications", label: "My applications", icon: Inbox },
  { id: "interviews", label: "Interviews", icon: FileText },
  { id: "messages", label: "Messages", icon: MessageSquare },
  { id: "profile", label: "My profile", icon: UserRound },
];

export const TITLES: Record<string, { title: string; subtitle: string }> = {
  overview: { title: "Welcome back", subtitle: "Your AI-ranked opportunities and activity" },
  browse: { title: "Browse internships", subtitle: "Every open posting, ranked by your match score" },
  applications: { title: "My applications", subtitle: "Track every application through to your offer" },
  interviews: { title: "Interviews", subtitle: "Request, confirm, and review interview rounds" },
  messages: { title: "Messages", subtitle: "Talk directly with hiring companies" },
  profile: { title: "My profile", subtitle: "Your details, skills, and resume" },
};

export default function CandidatePortal() {
  const [searchParams] = useSearchParams();
  const initial = searchParams.get("tab");
  const [tab, setTab] = useState(initial && TITLES[initial] ? initial : "overview");
  const [messagesApp, setMessagesApp] = useState<string | null>(null);

  return (
    <RoleRoute role="candidate">
      <PortalShell
        nav={NAV}
        active={tab}
        onNavigate={setTab}
        title={TITLES[tab]?.title ?? "Candidate"}
        subtitle={TITLES[tab]?.subtitle}
        variant="light"
      >
        {tab === "overview" && <Overview onNavigate={setTab} />}
        {tab === "browse" && <Browse />}
        {tab === "applications" && <Applications onOpenThread={(id) => { setMessagesApp(id); setTab("messages"); }} />}
        {tab === "interviews" && <Interviews />}
        {tab === "messages" && <Messages initialApplicationId={messagesApp} />}
        {tab === "profile" && <Profile />}
      </PortalShell>
    </RoleRoute>
  );
}
