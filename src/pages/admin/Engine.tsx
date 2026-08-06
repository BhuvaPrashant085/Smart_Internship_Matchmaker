import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { EmptyState, StatCard } from "@/components/shared";
import { formatDateTime } from "@/lib/format";
import { useMutation, useQuery } from "convex/react";
import { BrainCircuit, Database, Play, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const PIPELINE_STEPS = [
  { n: 1, title: "Resume text extraction", body: "Candidate resume text is parsed in-browser and stored with the profile." },
  { n: 2, title: "Skill extraction", body: "Text is scanned against the local skills gazetteer (~200 skills) to produce normalized skill lists." },
  { n: 3, title: "Semantic matching", body: "Profile and posting texts are converted to TF-IDF vectors and compared with cosine similarity (self-hosted)." },
  { n: 4, title: "Final weighted score", body: "Semantic 40% · skills 30% · location 15% · sector 10% · duration 5%, rounded to a whole percentage." },
  { n: 5, title: "Ranking", body: "Candidates are ranked per posting (and postings per candidate) by score, descending." },
];

export function Engine() {
  const status = useQuery(api.allocations.engineStatus);
  const logs = useQuery(api.allocations.allocationLogs, { limit: 100 });
  const runEngine = useMutation(api.allocations.runAllocationEngine);
  const seed = useMutation(api.seed.seedDemoData);
  const [running, setRunning] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const run = async () => {
    setRunning(true);
    try {
      const res = await runEngine();
      toast.success(
        `Engine run complete — ${res.pairsScored} pairs scored, average ${res.avgScore}%, best ${res.topScore}%.`,
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Engine run failed.");
    } finally {
      setRunning(false);
    }
  };

  const loadDemo = async () => {
    setSeeding(true);
    try {
      const res = await seed({});
      if (res.alreadySeeded) {
        toast.info(`Demo data is already loaded (${res.internships} internships).`);
      } else {
        toast.success(`Demo data loaded — ${res.internships} internships, ${res.candidates} candidates, ${res.applications} applications.`);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Seeding failed.");
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="grid gap-6">
      {/* Engine status + run */}
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="rounded-xl border border-border/70 bg-card p-6">
          <div className="flex items-center gap-2">
            <BrainCircuit className="size-5 text-primary" />
            <h3 className="text-base font-bold tracking-tight">How the engine works</h3>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PIPELINE_STEPS.map((s) => (
              <div key={s.n} className="rounded-lg border border-border/60 bg-muted/30 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-primary">Step {s.n}</p>
                <p className="mt-1 text-[13px] font-bold">{s.title}</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">{s.body}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border/70 bg-card p-6">
          <div className="flex items-center gap-2">
            <Database className="size-5 text-primary" />
            <h3 className="text-base font-bold tracking-tight">Run the engine</h3>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Scores every candidate against every open posting and rewrites the allocation log.
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg bg-muted/50 py-2.5">
              <p className="text-lg font-bold">{status?.pairs ?? 0}</p>
              <p className="text-[10px] uppercase text-muted-foreground">pairs</p>
            </div>
            <div className="rounded-lg bg-muted/50 py-2.5">
              <p className="text-lg font-bold">{status?.avgScore ?? "—"}</p>
              <p className="text-[10px] uppercase text-muted-foreground">avg %</p>
            </div>
            <div className="rounded-lg bg-muted/50 py-2.5">
              <p className="text-lg font-bold">{status?.topScore ?? "—"}</p>
              <p className="text-[10px] uppercase text-muted-foreground">top %</p>
            </div>
          </div>
          <p className="mt-3 text-center text-[11px] text-muted-foreground">
            {status?.lastRunAt ? `Last run ${formatDateTime(status.lastRunAt)}` : "Never run"}
          </p>
          <Button onClick={run} disabled={running} className="mt-4 w-full gap-2">
            {running ? <Database className="size-4 animate-pulse" /> : <Play className="size-4" />}
            {running ? "Scoring pairs…" : "Run allocation engine"}
          </Button>
          <Button variant="outline" onClick={loadDemo} disabled={seeding} className="mt-2 w-full gap-2">
            <Sparkles className="size-4" />
            {seeding ? "Loading…" : "Load demo data"}
          </Button>
        </div>
      </div>

      {/* Log */}
      <div className="overflow-hidden rounded-xl border border-border/70 bg-card">
        <div className="border-b border-border/60 px-5 py-3.5">
          <h3 className="text-sm font-bold tracking-tight">Allocation log</h3>
          <p className="text-xs text-muted-foreground">Latest run first — newest {100} entries</p>
        </div>
        {(logs ?? []).length === 0 ? (
          <EmptyState icon={Database} title="No runs yet" body="Run the engine or load demo data to populate the allocation log." />
        ) : (
          <div className="max-h-[32rem] overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-card">
                <tr className="border-b border-border/50 text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-5 py-2.5 font-semibold">Candidate</th>
                  <th className="px-5 py-2.5 font-semibold">Internship</th>
                  <th className="hidden px-5 py-2.5 font-semibold sm:table-cell">Sector</th>
                  <th className="px-5 py-2.5 font-semibold">Status</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Match</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {(logs ?? []).map((log) => (
                  <tr key={log._id} className="transition-colors hover:bg-muted/30">
                    <td className="px-5 py-2.5 font-semibold">{log.candidateName}</td>
                    <td className="px-5 py-2.5">{log.internshipTitle}</td>
                    <td className="hidden px-5 py-2.5 text-muted-foreground sm:table-cell">{log.sector}</td>
                    <td className="px-5 py-2.5 text-xs capitalize text-muted-foreground">{log.status.replace("_", " ")}</td>
                    <td className="px-5 py-2.5 text-right font-bold tabular-nums text-primary">{log.matchScore}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
