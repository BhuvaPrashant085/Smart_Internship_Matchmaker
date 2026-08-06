import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared";
import { downloadCsv } from "@/lib/format";
import { useQuery } from "convex/react";
import { Download, Users } from "lucide-react";

export function Roster() {
  const postings = useQuery(api.internships.myInternships);

  if (!postings) return null;
  if (postings.length === 0) {
    return (
      <EmptyState icon={Users} title="No postings yet" body="Post internships to start building your team roster." />
    );
  }

  return (
    <div className="grid gap-6">
      <RosterActions postings={postings} />
      {postings.map((p) => (
        <PostingRoster key={p._id} posting={p} />
      ))}
    </div>
  );
}

function RosterActions({ postings }: { postings: NonNullable<ReturnType<typeof useRosterPostings>> }) {
  return (
    <div>
      <h3 className="text-lg font-bold tracking-tight">Accepted interns</h3>
      <p className="text-sm text-muted-foreground">
        {postings.reduce((s, p) => s + p.seatsFilled, 0)} of {postings.reduce((s, p) => s + p.seats, 0)} seats filled across {postings.length} posting{postings.length === 1 ? "" : "s"}
      </p>
    </div>
  );
}

function useRosterPostings() {
  return useQuery(api.internships.myInternships);
}

function PostingRoster({ posting }: { posting: NonNullable<ReturnType<typeof useRosterPostings>>[number] }) {
  const applicants = useQuery(api.internships.applicantsForInternship, { internshipId: posting._id as any });
  const accepted = (applicants ?? []).filter((a) => a.status === "selected" && a.offerAccepted !== false);

  const exportRoster = () => {
    const rows = accepted.map((a) => ({
      Posting: posting.title,
      Candidate: a.candidateName,
      Email: a.email ?? "",
      Phone: a.phone ?? "",
      City: a.city ?? "",
      Education: a.education?.degree ?? "",
      "Match Score %": a.matchScore,
    }));
    downloadCsv(`intern-roster-${posting.title.replace(/\s+/g, "-").toLowerCase()}.csv`, rows);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-border/70 bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-muted/30 px-5 py-3.5">
        <div>
          <p className="text-sm font-bold">{posting.title}</p>
          <p className="text-xs text-muted-foreground">{posting.companyName}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className={accepted.length >= posting.seats ? "border-emerald-200 bg-emerald-50 font-semibold text-emerald-700" : "bg-muted/60"}>
            {accepted.length}/{posting.seats} seats filled
          </Badge>
          {accepted.length > 0 && (
            <Button size="sm" variant="ghost" className="h-7 gap-1.5 text-xs" onClick={exportRoster}>
              <Download className="size-3.5" /> Export
            </Button>
          )}
        </div>
      </div>
      {applicants === undefined ? (
        <div className="px-5 py-8 text-center text-sm text-muted-foreground">Loading…</div>
      ) : accepted.length === 0 ? (
        <div className="px-5 py-8 text-center text-sm text-muted-foreground">
          No interns onboarded for this posting yet. When a candidate accepts an offer, they appear here.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border/50 text-[11px] uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-2.5 font-semibold">Candidate</th>
                <th className="px-5 py-2.5 font-semibold">Contact</th>
                <th className="hidden px-5 py-2.5 font-semibold md:table-cell">Education</th>
                <th className="px-5 py-2.5 text-right font-semibold">Match</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {accepted.map((a) => (
                <tr key={a.applicationId} className="transition-colors hover:bg-muted/30">
                  <td className="px-5 py-3 font-semibold">{a.candidateName}</td>
                  <td className="px-5 py-3 text-muted-foreground">
                    {a.email ?? "—"}
                    {a.phone && <span className="block text-xs">{a.phone}</span>}
                  </td>
                  <td className="hidden px-5 py-3 text-muted-foreground md:table-cell">
                    {a.education?.degree ?? "—"}
                  </td>
                  <td className="px-5 py-3 text-right font-bold tabular-nums text-primary">{a.matchScore}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
