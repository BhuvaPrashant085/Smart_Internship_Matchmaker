import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState, MatchBadge, StatusBadge } from "@/components/shared";
import { FeedbackDialog, MeetingConfirmDialog } from "@/components/dialogs";
import { formatDate, formatDateTime } from "@/lib/format";
import { useMutation, useQuery } from "convex/react";
import { CalendarDays, Check, ClipboardList, Link2, RefreshCw, Star, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

type Filter = "pending" | "confirmed" | "completed";

export function Interviews() {
  const interviews = useQuery(api.interviews.listForIndustry, {});
  const rejectInterview = useMutation(api.interviews.rejectInterview);
  const [filter, setFilter] = useState<Filter>("pending");
  const [dialog, setDialog] = useState<{ interviewId: string; mode: "confirm" | "reschedule" } | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!interviews) return null;

  const pending = interviews.filter((i) => i.status === "pending");
  const confirmed = interviews.filter((i) => i.status === "confirmed");
  const completed = interviews.filter((i) => i.status === "completed");
  const counts: Record<Filter, number> = { pending: pending.length, confirmed: confirmed.length, completed: completed.length };
  const list = filter === "pending" ? pending : filter === "confirmed" ? confirmed : completed;

  const declineSlot = async (interviewId: string) => {
    try {
      await rejectInterview({ interviewId: interviewId as any });
      toast.success("Slot declined — the candidate can propose another time.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not decline.");
    }
  };

  return (
    <div className="grid gap-5">
      <div className="inline-flex w-fit gap-1 rounded-xl border border-border/70 bg-card p-1">
        {(["pending", "confirmed", "completed"] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={
              filter === f
                ? "rounded-lg bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground"
                : "rounded-lg px-4 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
            }
          >
            {f === "pending" ? "Pending" : f === "confirmed" ? "Confirmed" : "Completed"} ({counts[f]})
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={`No ${filter} interviews`}
          body={
            filter === "pending"
              ? "Interview slot requests from candidates will land here."
              : filter === "confirmed"
                ? "Confirmed interview slots will appear here."
                : "Completed interviews with decisions appear here."
          }
        />
      ) : (
        <div className="grid gap-4">
          {list.map((iv) => (
            <div key={iv._id} className="rounded-xl border border-border/70 bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold tracking-tight">{iv.candidateName}</h3>
                    <MatchBadge score={iv.matchScore} />
                  </div>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">{iv.internshipTitle}</p>
                </div>
                <StatusBadge status={iv.status} />
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-muted-foreground">
                <span className="capitalize">{iv.mode.replace("_", " ")} interview</span>
                <span className="flex items-center gap-1.5">
                  <CalendarDays className="size-4" />
                  {iv.status === "confirmed" ? formatDateTime(iv.confirmedAt) : `Proposed ${formatDate(iv.proposedDate)} · ${iv.timeSlot}`}
                </span>
                {iv.meetingLink && (
                  <a href={iv.meetingLink} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 font-semibold text-primary hover:underline">
                    <Link2 className="size-4" /> Meeting link
                  </a>
                )}
              </div>

              {iv.status === "completed" && iv.decision && (
                <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-muted/50 px-3 py-2">
                  <Star className="size-4 text-amber-500" />
                  <Badge
                    variant="outline"
                    className={
                      iv.decision === "selected"
                        ? "border-emerald-200 bg-emerald-50 font-semibold text-emerald-700"
                        : iv.decision === "waitlisted"
                          ? "border-orange-200 bg-orange-50 font-semibold text-orange-700"
                          : "border-rose-200 bg-rose-50 font-semibold text-rose-600"
                    }
                  >
                    {iv.decision === "selected" ? "Selected & onboarded" : iv.decision === "waitlisted" ? "Waitlisted" : "Rejected"}
                  </Badge>
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2 border-t border-border/60 pt-4">
                {iv.status === "pending" && (
                  <>
                    <Button size="sm" className="gap-1.5" onClick={() => setDialog({ interviewId: iv._id, mode: "confirm" })}>
                      <Check className="size-4" /> Confirm slot
                    </Button>
                    <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setDialog({ interviewId: iv._id, mode: "reschedule" })}>
                      <RefreshCw className="size-4" /> Reschedule
                    </Button>
                    <Button size="sm" variant="outline" className="gap-1.5 text-destructive" onClick={() => declineSlot(iv._id)}>
                      <X className="size-4" /> Decline
                    </Button>
                  </>
                )}
                {iv.status === "confirmed" && (
                  <>
                    <Button size="sm" className="gap-1.5" onClick={() => setFeedback(iv._id)}>
                      <Star className="size-4" /> Record feedback & decision
                    </Button>
                    <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setDialog({ interviewId: iv._id, mode: "reschedule" })}>
                      <RefreshCw className="size-4" /> Reschedule
                    </Button>
                  </>
                )}
                {iv.status === "completed" && (
                  <Button size="sm" variant="outline" onClick={() => setFeedback(iv._id)}>
                    View / edit feedback
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {dialog && (
        <MeetingConfirmDialog
          open={Boolean(dialog)}
          onOpenChange={(v) => !v && setDialog(null)}
          interviewId={dialog.interviewId}
          mode={dialog.mode}
        />
      )}
      {feedback && (
        <FeedbackDialog
          open={Boolean(feedback)}
          onOpenChange={(v) => !v && setFeedback(null)}
          interviewId={feedback}
        />
      )}
    </div>
  );
}
