import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScoreRing, StatusBadge, EmptyState } from "@/components/shared";
import { daysUntil, formatDate, formatStipend } from "@/lib/format";
import { useMutation, useQuery } from "convex/react";
import {
  ArrowLeft, Banknote, Briefcase, CalendarDays, Check, Clock, MapPin, Users, X,
} from "lucide-react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";

const BREAKDOWN_LABELS: Record<string, string> = {
  semantic: "Semantic similarity",
  skills: "Skill coverage",
  location: "Location match",
  sector: "Sector preference",
  duration: "Duration fit",
};

export default function InternshipDetail() {
  const { id } = useParams<{ id: string }>();
  const internship = useQuery(api.internships.getInternship, { id: id as any });
  const apply = useMutation(api.applications.apply);

  if (internship === undefined) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">Loading…</div>
      </main>
    );
  }
  if (!internship) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background p-6">
        <EmptyState icon={Briefcase} title="Internship not found" body="This posting may have been removed." />
      </main>
    );
  }

  const handleApply = async () => {
    try {
      await apply({ internshipId: internship._id });
      toast.success("Application submitted — good luck!");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not apply.");
    }
  };

  const breakdown = internship.breakdown as Record<string, number> | null;
  const deadlineDays = daysUntil(internship.deadline);

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <Link to="/candidate?tab=browse" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="size-4" /> Back to browse
        </Link>

        {/* Header card */}
        <div className="mt-4 rounded-2xl border border-border/70 bg-card p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="border-primary/25 bg-primary/5 font-semibold text-primary">{internship.sector}</Badge>
                {internship.status === "closed" && <StatusBadge status="closed" />}
              </div>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">{internship.title}</h1>
              <p className="mt-1 text-sm text-muted-foreground">{internship.companyName}</p>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5"><MapPin className="size-4" /> {internship.location}</span>
                <span className="flex items-center gap-1.5"><Banknote className="size-4" /> <span className="font-semibold text-foreground">{formatStipend(internship.stipend)}</span></span>
                <span className="flex items-center gap-1.5"><Clock className="size-4" /> {internship.duration}</span>
                <span className="flex items-center gap-1.5"><Users className="size-4" /> {internship.seats} seat{internship.seats === 1 ? "" : "s"}</span>
                <span className="flex items-center gap-1.5"><CalendarDays className="size-4" /> Closes {formatDate(internship.deadline)} ({deadlineDays}d)</span>
              </div>
            </div>
            <div className="flex flex-col items-center gap-2 rounded-xl border border-border/70 bg-muted/40 px-5 py-4">
              <ScoreRing score={internship.matchScore} size={72} stroke={6} />
              <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Your match</span>
            </div>
          </div>

          {/* Action bar */}
          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-border/60 pt-5">
            {internship.myApplicationId ? (
              <>
                <StatusBadge status={internship.myApplicationStatus ?? "applied"} />
                <p className="text-sm text-muted-foreground">
                  You applied on this posting — track it in{" "}
                  <Link to="/candidate?tab=applications" className="font-semibold text-primary hover:underline">My applications</Link>.
                </p>
              </>
            ) : (
              <>
                <Button size="lg" onClick={handleApply} className="rounded-full px-7" disabled={internship.status === "closed" || deadlineDays < 0}>
                  Apply now
                </Button>
                <p className="text-xs text-muted-foreground">
                  {internship.applicantCount} applicant{internship.applicantCount === 1 ? "" : "s"} so far · {internship.seatsFilled}/{internship.seats} seats filled
                </p>
              </>
            )}
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          {/* Description */}
          <div className="rounded-2xl border border-border/70 bg-card p-6">
            <h2 className="text-base font-bold tracking-tight">About this internship</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-7 text-muted-foreground">{internship.description}</p>

            <h3 className="mt-7 text-sm font-bold tracking-tight">Required skills</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {internship.requiredSkills.map((s) => {
                const matched = internship.matchedSkills?.includes(s);
                return (
                  <span
                    key={s}
                    className={
                      matched
                        ? "inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700"
                        : "inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2.5 py-1 text-xs font-medium text-muted-foreground"
                    }
                  >
                    {matched ? <Check className="size-3" /> : <X className="size-3" />}
                    {s}
                  </span>
                );
              })}
            </div>
            {internship.missingSkills && internship.missingSkills.length > 0 && (
              <p className="mt-3 text-xs text-muted-foreground">
                {internship.missingSkills.length} skill{internship.missingSkills.length === 1 ? "" : "s"} to build:{" "}
                {internship.missingSkills.join(", ")}
              </p>
            )}
          </div>

          {/* Match breakdown */}
          <div className="h-fit rounded-2xl border border-border/70 bg-card p-6">
            <h2 className="text-base font-bold tracking-tight">Why this match score?</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              The AI engine blends five signals into your final percentage.
            </p>
            {breakdown && (
              <div className="mt-5 grid gap-4">
                {Object.entries(breakdown).map(([key, value]) => (
                  <div key={key}>
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-muted-foreground">{BREAKDOWN_LABELS[key] ?? key}</span>
                      <span className="font-bold tabular-nums">{Math.round(value * 100)}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-border">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-700"
                        style={{ width: `${Math.round(value * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
                <div className="mt-1 rounded-lg bg-muted/60 px-3 py-2.5 text-center">
                  <span className="text-xs text-muted-foreground">Final weighted score · </span>
                  <span className="text-sm font-extrabold text-primary">{internship.matchScore}%</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
