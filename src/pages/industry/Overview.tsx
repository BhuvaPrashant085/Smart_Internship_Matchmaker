import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState, MatchBadge, StatCard, StatusBadge } from "@/components/shared";
import { useQuery } from "convex/react";
import {
  ArrowRight, Briefcase, ClipboardList, Plus, Users, CalendarClock,
} from "lucide-react";
import { useState } from "react";

export function Overview({
  onGoToApplicants,
  onNavigate,
}: {
  onGoToApplicants: (id: string) => void;
  onNavigate: (tab: string) => void;
}) {
  const postings = useQuery(api.internships.myInternships);
  const interviews = useQuery(api.interviews.listForIndustry, {});
  const [previewId, setPreviewId] = useState<string | null>(null);
  const applicants = useQuery(
    api.internships.applicantsForInternship,
    previewId ? { internshipId: previewId as any } : "skip",
  );

  if (!postings || !interviews) return null;

  const active = postings.filter((p) => p.status === "open");
  const totalApplicants = postings.reduce((s, p) => s + p.applicantsCount, 0);
  const seatsFilled = postings.reduce((s, p) => s + p.seatsFilled, 0);
  const totalSeats = postings.reduce((s, p) => s + p.seats, 0);
  const pendingInterviews = interviews.filter((i) => i.status === "pending").length;
  const preview = postings.find((p) => p._id === previewId) ?? postings[0];

  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Active postings" value={active.length} icon={Briefcase} tone="primary" hint={`${postings.length} total`} />
        <StatCard label="Total applicants" value={totalApplicants} icon={ClipboardList} tone="teal" hint="Across all postings" />
        <StatCard label="Pending interview requests" value={pendingInterviews} icon={CalendarClock} tone="amber" hint="Awaiting your confirmation" />
        <StatCard label="Seats filled" value={`${seatsFilled}/${totalSeats}`} icon={Users} tone="emerald" hint="Accepted & onboarding" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold tracking-tight">AI-ranked applicants</h3>
          <p className="text-xs text-muted-foreground">Scored by the allocation engine — pick a posting to preview.</p>
        </div>
        <Button size="sm" className="gap-1.5" onClick={() => onNavigate("postings")}>
          <Plus className="size-4" /> Post new internship
        </Button>
      </div>

      {/* Posting selector */}
      <div className="flex flex-wrap gap-2">
        {postings.slice(0, 8).map((p) => (
          <button
            key={p._id}
            onClick={() => setPreviewId(p._id)}
            className={
              preview?._id === p._id
                ? "rounded-full border border-primary bg-primary/10 px-3.5 py-1.5 text-xs font-bold text-primary"
                : "rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            }
          >
            {p.title} · {p.applicantsCount}
          </button>
        ))}
      </div>

      {preview && applicants && (
        <div className="overflow-hidden rounded-xl border border-border/70 bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-5 py-3.5">
            <div>
              <p className="text-sm font-bold">{preview.title}</p>
              <p className="text-xs text-muted-foreground">
                {preview.seatsFilled}/{preview.seats} seats filled · {preview.applicantsCount} applicants
              </p>
            </div>
            <Button size="sm" variant="outline" className="gap-1" onClick={() => onGoToApplicants(preview._id)}>
              Manage applicants <ArrowRight className="size-4" />
            </Button>
          </div>
          {applicants.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-muted-foreground">
              No applicants for this posting yet.
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {applicants.slice(0, 4).map((a) => (
                <div key={a.applicationId} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{a.candidateName}</p>
                    <div className="mt-0.5 flex flex-wrap gap-1">
                      {a.skills.slice(0, 3).map((s) => (
                        <Badge key={s} variant="outline" className="bg-muted/50 px-1.5 py-0 text-[10px] font-medium text-muted-foreground">{s}</Badge>
                      ))}
                      {a.skills.length > 3 && (
                        <span className="text-[10px] text-muted-foreground">+{a.skills.length - 3}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <MatchBadge score={a.matchScore} />
                    <StatusBadge status={a.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Recent interviews */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-bold tracking-tight">Recent interviews</h3>
          <Button variant="ghost" size="sm" className="gap-1 text-primary" onClick={() => onNavigate("interviews")}>
            Manage all <ArrowRight className="size-4" />
          </Button>
        </div>
        {interviews.length === 0 ? (
          <EmptyState icon={Users} title="No interviews yet" body="When candidates request slots, they'll appear here." />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {interviews.slice(0, 4).map((iv) => (
              <div key={iv._id} className="rounded-xl border border-border/70 bg-card px-4 py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">{iv.candidateName}</p>
                  <StatusBadge status={iv.status} />
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">{iv.internshipTitle}</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {iv.status === "confirmed" ? "Confirmed" : "Proposed"} ·{" "}
                  {new Date((iv.confirmedAt ?? iv.proposedDate) ?? 0).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                  {" · "}
                  {iv.timeSlot}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
