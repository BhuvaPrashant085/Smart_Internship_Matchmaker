import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { EmptyState, MatchBadge, ScoreRing, StatCard, StatusBadge } from "@/components/shared";
import { profileCompleteness } from "@/convex/matching";
import { formatStipend, timeAgo } from "@/lib/format";
import { useQuery } from "convex/react";
import {
  ArrowRight, Bell, Briefcase, CheckCircle2, Inbox, MapPin, PartyPopper, Sparkles, UserRound, XCircle,
} from "lucide-react";
import { Link } from "react-router";

export function Overview({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const { user } = useAuth();
  const profile = useQuery(api.profiles.getMyCandidateProfile);
  const recommended = useQuery(api.internships.recommendedForCandidate, { limit: 4 });
  const applications = useQuery(api.applications.myApplications);
  const notifications = useQuery(api.notifications.myNotifications, { limit: 8 });

  if (!profile || !applications) return null;

  const { pct, items } = profileCompleteness(profile);
  const recentHighlights = (notifications ?? []).filter((n) =>
    ["offer", "shortlist", "interview_confirmed", "interview_rescheduled"].includes(n.kind),
  );
  const unreadCount = (notifications ?? []).filter((n) => !n.read).length;
  const statusCounts = (applications ?? []).reduce<Record<string, number>>((acc, a) => {
    acc[a.status] = (acc[a.status] ?? 0) + 1;
    return acc;
  }, {});
  const activeCount = (applications ?? []).filter((a) =>
    ["applied", "shortlisted", "interview_requested", "interview_confirmed"].includes(a.status),
  ).length;
  const offers = (applications ?? []).filter((a) => a.status === "selected").length;

  return (
    <div className="grid gap-6">
      {/* Welcome band */}
      <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-card p-6">
        <div className="hero-grid absolute inset-0 opacity-60" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-extrabold tracking-tight sm:text-2xl">
              Hello, {profile.fullName ?? user?.name ?? "there"} 👋
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {pct === 100
                ? "Your profile is complete — the engine is scoring postings against you right now."
                : `Your profile is ${pct}% complete. Filling it in sharpens every match score.`}
            </p>
          </div>
          <div className="flex items-center gap-5">
            <div className="text-center">
              <ScoreRing score={pct} size={64} />
              <p className="mt-1 text-[11px] font-semibold text-muted-foreground">Profile</p>
            </div>
            <Button onClick={() => onNavigate("profile")} variant="outline">
              <UserRound className="mr-2 size-4" /> Complete profile
            </Button>
          </div>
        </div>
        <div className="relative mt-4 max-w-xl">
          <Progress value={pct} className="h-2" />
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            {items.map((item) => (
              <span key={item.key} className="flex items-center gap-1 text-[11px] text-muted-foreground">
                {item.complete ? (
                  <CheckCircle2 className="size-3.5 text-emerald-500" />
                ) : (
                  <XCircle className="size-3.5 text-slate-300" />
                )}
                {item.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Active applications" value={activeCount} icon={Inbox} tone="primary" hint="Applied → decision" />
        <StatCard label="Pending offers" value={offers} icon={PartyPopper} tone="emerald" hint={offers > 0 ? "Review your offer letters" : "None right now"} />
        <StatCard label="Shortlisted" value={statusCounts.shortlisted ?? 0} icon={CheckCircle2} tone="teal" hint="Request an interview slot" />
        <StatCard label="New updates" value={unreadCount} icon={Bell} tone="amber" hint="Notifications" />
      </div>

      {/* Highlights / shortlist banner */}
      {recentHighlights.length > 0 && (
        <div className="rounded-2xl border border-primary/25 bg-primary/5 p-5">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" />
            <p className="text-sm font-bold">Latest updates for you</p>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {recentHighlights.slice(0, 4).map((n) => (
              <div key={n._id} className="rounded-xl border border-border/60 bg-card/80 px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13px] font-semibold">{n.title}</p>
                  <span className="shrink-0 text-[10px] text-muted-foreground">{timeAgo(n.createdAt)}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{n.body}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI recommendations */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" />
            <h3 className="text-base font-bold tracking-tight">AI-recommended for you</h3>
          </div>
          <Button variant="ghost" size="sm" className="gap-1 text-primary" onClick={() => onNavigate("browse")}>
            Browse all <ArrowRight className="size-4" />
          </Button>
        </div>
        {(recommended ?? []).length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No recommendations yet"
            body="Build your profile and upload a resume and the engine will rank every open posting for you."
            action={<Button onClick={() => onNavigate("profile")}>Complete my profile</Button>}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {(recommended ?? []).map((job) => (
              <Link
                key={job._id}
                to={`/internship/${job._id}`}
                className="card-lift flex flex-col rounded-xl border border-border/70 bg-card p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <Badge variant="outline" className="border-primary/25 bg-primary/5 text-[11px] font-semibold text-primary">
                    {job.sector}
                  </Badge>
                  <MatchBadge score={job.matchScore} />
                </div>
                <h4 className="mt-2.5 text-sm font-bold leading-snug">{job.title}</h4>
                <p className="mt-0.5 text-xs text-muted-foreground">{job.companyName}</p>
                <div className="mt-auto flex items-center justify-between border-t border-border/60 pt-3.5 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><MapPin className="size-3.5" /> {job.location}</span>
                  <span className="font-semibold text-foreground">{formatStipend(job.stipend)}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Application status summary */}
      <div>
        <h3 className="mb-3 text-base font-bold tracking-tight">Application status</h3>
        {(applications ?? []).length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="No applications yet"
            body="Browse the catalogue and apply to your first internship."
            action={<Button onClick={() => onNavigate("browse")}>Browse internships</Button>}
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-border/70 bg-card">
            <div className="divide-y divide-border/60">
              {(applications ?? []).slice(0, 5).map((app) => (
                <button
                  key={app._id}
                  onClick={() => onNavigate("applications")}
                  className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-muted/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{app.internship?.title}</p>
                    <p className="text-xs text-muted-foreground">{app.internship?.companyName}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="hidden text-xs font-semibold tabular-nums text-primary sm:block">
                      {app.matchScore}% match
                    </span>
                    <StatusBadge status={app.status} />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
