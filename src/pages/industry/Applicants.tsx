import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { EmptyState, MatchBadge, ScoreRing, StatusBadge } from "@/components/shared";
import { MeetingConfirmDialog } from "@/components/dialogs";
import { useMutation, useQuery } from "convex/react";
import { Check, ClipboardList, MessageSquare, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function Applicants({
  postingId,
  onOpenThread,
}: {
  postingId: string | null;
  onOpenThread: (appId: string) => void;
}) {
  const postings = useQuery(api.internships.myInternships);
  const [selected, setSelected] = useState<string | null>(postingId);
  const applicants = useQuery(
    api.internships.applicantsForInternship,
    selected ? { internshipId: selected as any } : "skip",
  );
  const updateStatus = useMutation(api.applications.updateApplicationStatus);
  const rejectInterview = useMutation(api.interviews.rejectInterview);
  const [confirming, setConfirming] = useState<string | null>(null);

  if (!postings) return null;

  const activePosting = postings.find((p) => p._id === selected) ?? postings[0];
  const list = applicants ?? [];

  const shortlist = async (appId: string) => {
    try {
      await updateStatus({ applicationId: appId as any, status: "shortlisted" });
      toast.success("Candidate shortlisted — they've been notified.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not shortlist.");
    }
  };

  const reject = async (appId: string) => {
    try {
      await updateStatus({ applicationId: appId as any, status: "rejected" });
      toast.success("Application rejected.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not reject.");
    }
  };

  const declineSlot = async (interviewId: string) => {
    try {
      await rejectInterview({ interviewId: interviewId as any });
      toast.success("Slot declined — the candidate can request another time.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not decline the slot.");
    }
  };

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Select
          value={activePosting?._id ?? ""}
          onValueChange={(v) => setSelected(v)}
        >
          <SelectTrigger className="w-full max-w-md">
            <SelectValue placeholder="Select a posting" />
          </SelectTrigger>
          <SelectContent>
            {postings.map((p) => (
              <SelectItem key={p._id} value={p._id}>
                {p.title} ({p.applicantsCount})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {activePosting && (
          <p className="text-xs text-muted-foreground">
            {activePosting.seatsFilled}/{activePosting.seats} seats filled · ranked by match score
          </p>
        )}
      </div>

      {!activePosting ? (
        <EmptyState icon={ClipboardList} title="No postings yet" body="Post an internship to start receiving AI-ranked applicants." />
      ) : list.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No applicants yet"
          body="Applications for this posting will appear here, ranked by the AI engine."
        />
      ) : (
        <div className="grid gap-4">
          {list.map((a, index) => (
            <div key={a.applicationId} className="rounded-xl border border-border/70 bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="flex flex-col items-center">
                    <span className="text-xs font-bold text-muted-foreground">#{index + 1}</span>
                    <ScoreRing score={a.matchScore} size={56} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold tracking-tight">{a.candidateName}</h3>
                      <StatusBadge status={a.status} />
                    </div>
                    <p className="mt-0.5 text-[13px] text-muted-foreground">
                      {a.city ?? "—"} · {a.education?.degree ?? "No education listed"}
                      {a.profileComplete > 0 && ` · Profile ${a.profileComplete}%`}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {a.skills.slice(0, 8).map((s) => (
                        <span key={s} className="rounded-full bg-muted/70 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">{s}</span>
                      ))}
                      {a.skills.length > 8 && (
                        <span className="rounded-full bg-muted/70 px-2 py-0.5 text-[11px] text-muted-foreground">+{a.skills.length - 8}</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" className="gap-1.5" onClick={() => onOpenThread(a.applicationId)}>
                    <MessageSquare className="size-4" /> Message
                  </Button>
                  {["applied", "shortlisted"].includes(a.status) && (
                    <>
                      <Button size="sm" variant="outline" className="gap-1.5 text-destructive" onClick={() => reject(a.applicationId)}>
                        <X className="size-4" /> Reject
                      </Button>
                      {a.status === "applied" && (
                        <Button size="sm" className="gap-1.5" onClick={() => shortlist(a.applicationId)}>
                          <Check className="size-4" /> Shortlist
                        </Button>
                      )}
                    </>
                  )}
                  {a.status === "interview_requested" && a.interviewId && (
                    <>
                      <Button size="sm" variant="outline" className="gap-1.5" onClick={() => declineSlot(a.interviewId!)}>
                        <X className="size-4" /> Decline slot
                      </Button>
                      <Button size="sm" className="gap-1.5" onClick={() => setConfirming(a.interviewId!)}>
                        <Check className="size-4" /> Confirm slot
                      </Button>
                    </>
                  )}
                  {a.status === "selected" && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                      <Check className="size-3.5" /> {a.offerAccepted ? "Onboarded" : "Offer sent"}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {confirming && (
        <MeetingConfirmDialog
          open={Boolean(confirming)}
          onOpenChange={(v) => !v && setConfirming(null)}
          interviewId={confirming}
          mode="confirm"
        />
      )}
    </div>
  );
}
