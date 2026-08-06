import { RoleRoute } from "@/components/role-guard";
import { PortalShell, type NavItem } from "@/components/portal-shell";
import {
  Briefcase, Building2, ClipboardList, LayoutDashboard, MessageSquare, UserRound, Users,
} from "lucide-react";
import { useSearchParams } from "react-router";
import { useState } from "react";
import { Overview } from "./Overview";
import { Postings } from "./Postings";
import { Applicants } from "./Applicants";
import { Interviews } from "./Interviews";
import { Roster } from "./Roster";
import { Messages } from "./Messages";
import { Profile } from "./Profile";

const NAV: NavItem[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "postings", label: "Postings", icon: Briefcase },
  { id: "applicants", label: "Applicants", icon: ClipboardList },
  { id: "interviews", label: "Interviews", icon: Users },
  { id: "roster", label: "Team roster", icon: UserRound },
  { id: "messages", label: "Messages", icon: MessageSquare },
  { id: "profile", label: "Company profile", icon: Building2 },
];

const TITLES: Record<string, { title: string; subtitle: string }> = {
  overview: { title: "Recruiting dashboard", subtitle: "Your postings, ranked applicants, and pipeline" },
  postings: { title: "Your postings", subtitle: "Manage live internships and post new ones" },
  applicants: { title: "AI-ranked applicants", subtitle: "Every applicant scored by the allocation engine" },
  interviews: { title: "Interview management", subtitle: "Confirm slots, run interviews, record decisions" },
  roster: { title: "Team roster", subtitle: "Interns who accepted your offers" },
  messages: { title: "Messages", subtitle: "Conversations with candidates" },
  profile: { title: "Company profile", subtitle: "How your company appears to candidates" },
};

export default function IndustryPortal() {
  const [searchParams] = useSearchParams();
  const initial = searchParams.get("tab");
  const [tab, setTab] = useState(initial && TITLES[initial] ? initial : "overview");
  const [postingId, setPostingId] = useState<string | null>(null);
  const [messagesApp, setMessagesApp] = useState<string | null>(null);

  const goToApplicants = (id: string) => {
    setPostingId(id);
    setTab("applicants");
  };

  return (
    <RoleRoute role="industry">
      <PortalShell
        nav={NAV}
        active={tab}
        onNavigate={setTab}
        title={TITLES[tab]?.title ?? "Company"}
        subtitle={TITLES[tab]?.subtitle}
        variant="navy"
      >
        {tab === "overview" && <Overview onGoToApplicants={goToApplicants} onNavigate={setTab} />}
        {tab === "postings" && <Postings onGoToApplicants={goToApplicants} />}
        {tab === "applicants" && (
          <Applicants
            postingId={postingId}
            onOpenThread={(id) => {
              setMessagesApp(id);
              setTab("messages");
            }}
          />
        )}
        {tab === "interviews" && <Interviews />}
        {tab === "roster" && <Roster />}
        {tab === "messages" && <Messages initialApplicationId={messagesApp} />}
        {tab === "profile" && <Profile />}
      </PortalShell>
    </RoleRoute>
  );
}
