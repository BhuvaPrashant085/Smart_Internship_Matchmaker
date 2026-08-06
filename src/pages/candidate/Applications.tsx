import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { EmptyState, MatchBadge, StatusBadge } from "@/components/shared";
import { InterviewRequestDialog } from "@/components/dialogs";
import { formatDate, formatDateTime, downloadText, timeAgo } from "@/lib/format";
import { useMutation, useQuery } from "convex/react";
import {
  CalendarPlus, CheckCircle2, Download, FileText, Inbox, MessageSquare, Printer, XCircle,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";

const PIPELINE2 = [
  "applied", "shortlisted", "interview_requested", "interview_confirmed", "selected",
];

export function Applications({ onOpenThread }: { onOpenThread: (appId: string) => void }) {
  const { user } = useAuth();
  const applications = useQuery(api.applications.myApplications);
  const acceptOffer = useMutation(api.interviews.acceptOffer);
  const declineOffer = useMutation(api.interviews.declineOffer);
  const [requesting, setRequesting] = useState<string | null>(null);

  if (!applications) return null;
  const today = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

  const buildOfferLetter = (app: NonNullable<(typeof applications)[number]>) => {
    const candidateName = user?.name ?? "the candidate";
    const job = app.internship;
    return [
      "SMART INTERNSHIP MATCHMAKER — PM INTERNSHIP SCHEME",
      "Offer of Internship",
      "",
      `Date: ${today}`,
      "",
      `Dear ${candidateName},`,
      "",
      `Congratulations! We are delighted to inform you that you have been selected for the position of ${job?.title ?? "Intern"} at ${job?.companyName ?? "the company"} through the PM Internship Scheme.`,
      "",
      `Duration: ${job?.duration ?? "—"}   |   Location: ${job?.location ?? "—"}   |   Stipend: ${job?.stipend ? `₹${job.stipend.toLocaleString("en-IN")}/month` : "Unpaid"}`,
      "",
      "Please accept or decline this offer in the Smart Internship Matchmaker portal. Once you accept, you will be added to the company's intern roster and onboarding details will follow.",
      "",
      "We look forward to having you on board!",
      "",
      "Best regards,",
      "Scheme Administrator — PM Internship Scheme",
      "Smart Internship Matchmaker",
    ].join("\n");
  };

  const handleAccept = async (id: string) => {
    try {
      await acceptOffer({ applicationId: id as any });
      toast.success("Offer accepted — welcome aboard! 🎉");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not accept the offer.");
    }
  };

  const handleDecline = async (id: string) => {
    try {
      await declineOffer({ applicationId: id as any });
      toast.success("Offer declined. We hope to see you in a future cycle.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not decline the offer.");
    }
  };

  const stepIndex = (status: string) => PIPELINE.indexOf(status);

  return (
    <div className="grid gap-4">
      {applications.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No applications yet"
          body="Browse the internship catalogue and apply to your first posting."
          action={
            <Button asChild>
              <Link to="/candidate?tab=browse">Browse internships</Link>
            </Button>
          }
        />
      ) : (
        applications.map((app) => (
          <div key={app._id} className="rounded-xl border border-border/70 bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold tracking-tight">{app.internship?.title}</h3>
                  <MatchBadge score={app.matchScore} />
                </div>
                <p className="mt-0.5 text-[13px] text-muted-foreground">
                  {app.internship?.companyName} · {app.internship?.location} · Applied {timeAgo(app.appliedAt)}
                </p>
              </div>
              <StatusBadge status={app.status} />
            </div>

            {/* Pipeline */}
            <div className="mt-4 flex items-center gap-1.5">
              {PIPELINE.map((stage, i) => {
                const reached = stepIndex(app.status) >= i;
                const done = app.status !== stage && reached;
                return (
                  <div key={stage} className="flex flex-1 items-center gap-1.5">
                    <div
                      className={
                        reached
                          ? "flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
                          : "flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground/50"
                      }
                    >
                      {done ? <CheckCircle2 className="size-3.5" /> : <span className="text-[10px] font-bold">{i + 1}</span>}
                    </div>
                    <div className={`h-0.5 flex-1 rounded ${i < PIPELINE.length - 1 ? (reached && stepIndex(app.status) > i ? "bg-primary/60" : "bg-border") : "bg-transparent"}`} />
                  </div>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11px] font-medium capitalize text-muted-foreground">
              {app.status.replace(/_/g, " ")}
            </p>

            {/* Interview info */}
            {app.interview && app.interview.status !== "cancelled" && (
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-muted/50 px-3 py-2.5 text-[13px]">
                <span className="font-medium capitalize">
                  {app.interview.mode.replace("_", " ")} interview
                </span>
                <span>{app.interview.status === "confirmed" ? formatDateTime(app.interview.confirmedAt) : `Proposed ${formatDate(app.interview.proposedDate)} · ${app.interview.timeSlot}`}</span>
                {app.interview.meetingLink && (
                  <a href={app.interview.meetingLink} target="_blank" rel="noreferrer" className="font-semibold text-primary hover:underline">
                    Join meeting
                  </a>
                )}
              </div>
            )}

            {/* Completed feedback */}
            {app.interview?.ratings && (
              <div className="mt-3 rounded-lg border border-border/60 bg-card px-4 py-3">
                <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Interview feedback</p>
                <div className="mt-2 grid grid-cols-2 gap-2 text-[13px] sm:grid-cols-4">
                  {Object.entries(app.interview.ratings).map(([k, v]) => (
                    <div key={k}>
                      <p className="text-[11px] capitalize text-muted-foreground">{k.replace(/([A-Z])/g, " $1").toLowerCase()}</p>
                      <p className="font-bold tabular-nums">{(v as number).toFixed(1)} <span className="text-muted-foreground">/ 5</span></p>
                    </div>
                  ))}
                </div>
                {app.interview.hrNotes && (
                  <p className="mt-2 border-t border-border/50 pt-2 text-[13px] italic text-muted-foreground">“{app.interview.hrNotes}”</p>
                )}
              </div>
            )}

            {/* Actions */}
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/60 pt-4">
              <Button size="sm" variant="outline" className="gap-1.5" onClick={() => onOpenThread(app._id)}>
                <MessageSquare className="size-4" /> Message company
              </Button>

              {["shortlisted", "interview_requested", "interview_confirmed"].includes(app.status) && (
                <Button size="sm" className="gap-1.5" onClick={() => setRequesting(app._id)}>
                  <CalendarPlus className="size-4" /> Request interview
                </Button>
              )}

              {app.status === "selected" && app.offerAccepted == null && (
                <div className="flex w-full flex-wrap items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3">
                  <FileText className="size-4 text-emerald-600" />
                  <span className="flex-1 text-[13px] font-semibold text-emerald-800">
                    Offer letter received — accept to confirm your onboarding!
                  </span>
                  <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => handleAccept(app._id)}>
                    Accept offer
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleDecline(app._id)}>
                    Decline
                  </Button>
                </div>
              )}
              {app.status === "selected" && app.offerAccepted === true && (
                <div className="flex flex-wrap items-center gap-2 text-[13px] font-semibold text-emerald-700">
                  <CheckCircle2 className="size-4" /> Offer accepted — you're on the roster!
                </div>
              )}
              {app.status === "selected" && (
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" className="gap-1.5" onClick={() => downloadText(`offer-letter-${app.internship?.companyName ?? "company"}.txt`, buildOfferLetter(app))}>
                    <Download className="size-4" /> Download offer letter
                  </Button>
                  <Button size="sm" variant="outline" className="gap-1.5" onClick={() => window.print()}>
                    <Printer className="size-4" /> Print
                  </Button>
                </div>
              )}
            </div>
          </div>
        ))
      )}

      {requesting && (
        <InterviewRequestDialog
          open={Boolean(requesting)}
          onOpenChange={(v) => !v && setRequesting(null)}
          applicationId={requesting}
        />
      )}

      {/* Printable offer letter */}
      <div className="print-area hidden print:block">
        {applications
          .filter((a) => a.status === "selected")
          .map((a) => (
            <pre key={a._id} className="whitespace-pre-wrap font-serif text-sm">
              {buildOfferLetter(a)}
            </pre>
          ))}
      </div>
    </div>
  );
}
