import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState, StatusBadge } from "@/components/shared";
import { PostInternshipDialog } from "@/components/dialogs";
import { daysUntil, formatDate, formatStipend } from "@/lib/format";
import { useMutation, useQuery } from "convex/react";
import { Briefcase, MapPin, Plus, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function Postings({ onGoToApplicants }: { onGoToApplicants: (id: string) => void }) {
  const postings = useQuery(api.internships.myInternships);
  const closePosting = useMutation(api.internships.closeInternship);
  const [dialogOpen, setDialogOpen] = useState(false);

  if (!postings) return null;

  const handleClose = async (id: string) => {
    try {
      await closePosting({ id: id as any });
      toast.success("Posting closed — no new applications will be accepted.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not close the posting.");
    }
  };

  return (
    <div className="grid gap-5">
      <div className="flex justify-end">
        <Button className="gap-1.5" onClick={() => setDialogOpen(true)}>
          <Plus className="size-4" /> Post new internship
        </Button>
      </div>

      {postings.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No postings yet"
          body="Post your first internship and the AI engine will start recommending the right candidates."
          action={<Button onClick={() => setDialogOpen(true)}><Plus className="mr-2 size-4" /> Post an internship</Button>}
        />
      ) : (
        <div className="grid gap-4">
          {postings.map((p) => (
            <div key={p._id} className="rounded-xl border border-border/70 bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold tracking-tight">{p.title}</h3>
                    <StatusBadge status={p.status} />
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
                    <span className="flex items-center gap-1"><MapPin className="size-3.5" /> {p.location}</span>
                    <span>{formatStipend(p.stipend)}</span>
                    <span>{p.duration}</span>
                    <span>Closes {formatDate(p.deadline)}{daysUntil(p.deadline) >= 0 ? ` (${daysUntil(p.deadline)}d)` : ""}</span>
                  </div>
                </div>
                <Badge variant="outline" className="gap-1 bg-muted/50">
                  <Users className="size-3" /> {p.seatsFilled}/{p.seats} seats
                </Badge>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {p.requiredSkills.map((s) => (
                  <span key={s} className="rounded-full bg-muted/70 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">{s}</span>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
                <div className="flex items-center gap-4 text-[13px]">
                  <span className="font-semibold">{p.applicantsCount} applicant{p.applicantsCount === 1 ? "" : "s"}</span>
                  <span className="text-muted-foreground">{p.selectedCount} selected</span>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => onGoToApplicants(p._id)}>View applicants</Button>
                  {p.status === "open" && (
                    <Button size="sm" variant="outline" onClick={() => handleClose(p._id)}>Close posting</Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <PostInternshipDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  );
}
