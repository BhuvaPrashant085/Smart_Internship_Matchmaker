import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, StatusBadge } from "@/components/shared";
import { formatDate, formatDateTime } from "@/lib/format";
import { useQuery } from "convex/react";
import { CalendarDays, FileText, Link2, MapPin, Phone, Video } from "lucide-react";
import { useState } from "react";

const MODE_ICON = { online: Video, in_person: MapPin, phone: Phone };

export function Interviews() {
  const interviews = useQuery(api.interviews.listMyInterviews);
  const [filter, setFilter] = useState<"upcoming" | "completed">("upcoming");

  if (!interviews) return null;

  const upcoming = interviews.filter((i) => ["pending", "confirmed"].includes(i.status));
  const completed = interviews.filter((i) => i.status === "completed");
  const list = filter === "upcoming" ? upcoming : completed;

  return (
    <div className="grid gap-5">
      <div className="inline-flex w-fit gap-1 rounded-xl border border-border/70 bg-card p-1">
        {(["upcoming", "completed"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={
              filter === f
                ? "rounded-lg bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground"
                : "rounded-lg px-4 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
            }
          >
            {f === "upcoming" ? `Upcoming (${upcoming.length})` : `Completed (${completed.length})`}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={filter === "upcoming" ? "No upcoming interviews" : "No completed interviews"}
          body={
            filter === "upcoming"
              ? "Once a company shortlists you, request an interview slot and it will appear here."
              : "Completed interviews with feedback will appear here."
          }
        />
      ) : (
        <div className="grid gap-4">
          {list.map((iv) => {
            const ModeIcon = MODE_ICON[iv.mode as keyof typeof MODE_ICON] ?? Video;
            return (
              <div key={iv._id} className="rounded-xl border border-border/70 bg-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base font-bold tracking-tight">{iv.internshipTitle}</h3>
                    <p className="mt-0.5 text-[13px] text-muted-foreground">{iv.companyName}</p>
                  </div>
                  <StatusBadge status={iv.status} />
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-muted-foreground">
                  <span className="flex items-center gap-1.5 capitalize">
                    <ModeIcon className="size-4" /> {iv.mode.replace("_", " ")}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CalendarDays className="size-4" />
                    {iv.status === "confirmed" ? formatDateTime(iv.confirmedAt) : `Proposed ${formatDate(iv.proposedDate)}`}
                  </span>
                  {iv.timeSlot && <span>{iv.timeSlot}</span>}
                  {iv.meetingLink && (
                    <a href={iv.meetingLink} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 font-semibold text-primary hover:underline">
                      <Link2 className="size-4" /> Join meeting
                    </a>
                  )}
                </div>

                {iv.notes && (
                  <p className="mt-3 rounded-lg bg-muted/50 px-3 py-2 text-[13px] text-muted-foreground">
                    {iv.notes}
                  </p>
                )}

                {iv.status === "completed" && iv.ratings && (
                  <div className="mt-4 rounded-xl border border-border/60 bg-card p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Feedback</p>
                      {iv.decision && (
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
                          {iv.decision === "selected" ? "Selected 🎉" : iv.decision === "waitlisted" ? "Waitlisted" : "Not selected"}
                        </Badge>
                      )}
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {Object.entries(iv.ratings).map(([k, v]) => (
                        <div key={k}>
                          <p className="text-[11px] capitalize text-muted-foreground">{k.replace(/([A-Z])/g, " $1").toLowerCase()}</p>
                          <p className="font-bold tabular-nums">{(v as number).toFixed(1)} <span className="text-muted-foreground">/ 5</span></p>
                        </div>
                      ))}
                    </div>
                    {iv.hrNotes && (
                      <p className="mt-3 border-t border-border/50 pt-3 text-[13px] italic text-muted-foreground">
                        “{iv.hrNotes}”
                      </p>
                    )}
                  </div>
                )}

                {iv.status === "pending" && (
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-amber-600">
                    <FileText className="size-3.5" /> Awaiting the company's confirmation of this slot.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {filter === "completed" && (
        <p className="text-center text-xs text-muted-foreground">
          Feedback ratings are shared with you transparently after each completed interview.
        </p>
      )}
    </div>
  );
}
