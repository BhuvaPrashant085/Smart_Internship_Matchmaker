import { api } from "@/convex/_generated/api";
import { StatCard } from "@/components/shared";
import {
  ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig,
} from "@/components/ui/chart";
import { formatDate } from "@/lib/format";
import { useQuery } from "convex/react";
import {
  Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis,
} from "recharts";
import {
  Briefcase, CalendarClock, Database, GraduationCap, Inbox, PartyPopper,
} from "lucide-react";

const PIE_COLORS = ["#4f46e5", "#0d9488", "#f59e0b", "#e11d48"];

const sectorConfig = {
  internships: { label: "Internships", color: "#4f46e5" },
} satisfies ChartConfig;

const locationConfig = {
  postings: { label: "Postings", color: "#0d9488" },
} satisfies ChartConfig;

export function Analytics() {
  const stats = useQuery(api.admin.adminStats);
  const logs = useQuery(api.allocations.allocationLogs, { limit: 8 });

  if (!stats) return null;

  const sectorData = Object.entries(stats.sectorDistribution).map(([name, value]) => ({
    name, internships: value, fill: PIE_COLORS[Math.max(0, ["IT", "Finance", "Healthcare", "Other"].indexOf(name))],
  }));
  const locationData = Object.entries(stats.locationDistribution).map(([name, value]) => ({
    name, postings: value,
  }));
  const funnel = [
    { stage: "Applied", count: stats.byStatus.applied ?? 0 },
    { stage: "Shortlisted", count: stats.byStatus.shortlisted ?? 0 },
    { stage: "Interview requested", count: stats.byStatus.interview_requested ?? 0 },
    { stage: "Interview confirmed", count: stats.byStatus.interview_confirmed ?? 0 },
    { stage: "Selected", count: stats.byStatus.selected ?? 0 },
  ];

  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Candidates" value={stats.candidateCount} icon={GraduationCap} tone="primary" />
        <StatCard label="Companies" value={stats.industryCount} icon={Briefcase} tone="teal" />
        <StatCard label="Internships" value={`${stats.openInternshipCount}/${stats.internshipCount}`} icon={Inbox} tone="amber" hint="open / total" />
        <StatCard label="Applications" value={stats.applicationCount} icon={CalendarClock} tone="rose" />
        <StatCard label="Placements" value={stats.placementCount} icon={PartyPopper} tone="emerald" hint={`${stats.seatsFilled}/${stats.seatsTotal} seats`} />
        <StatCard label="Avg match score" value={stats.avgMatchScore != null ? `${stats.avgMatchScore}%` : "—"} icon={Database} tone="default" hint={stats.lastEngineRun ? `last run ${formatDate(stats.lastEngineRun)}` : "engine not run yet"} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Sector pie */}
        <div className="rounded-xl border border-border/70 bg-card p-5">
          <h3 className="text-sm font-bold tracking-tight">Open postings by sector</h3>
          <ChartContainer config={sectorConfig} className="mt-4 aspect-[16/9]">
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent />} />
              <Pie data={sectorData} dataKey="internships" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3} strokeWidth={0}>
                {sectorData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
        </div>

        {/* Location bar */}
        <div className="rounded-xl border border-border/70 bg-card p-5">
          <h3 className="text-sm font-bold tracking-tight">Open postings by city</h3>
          <ChartContainer config={locationConfig} className="mt-4 aspect-[16/9]">
            <BarChart data={locationData} margin={{ top: 8, left: -18, right: 8 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={11} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="postings" fill="#0d9488" radius={[6, 6, 0, 0]} maxBarSize={48} />
            </BarChart>
          </ChartContainer>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Funnel */}
        <div className="rounded-xl border border-border/70 bg-card p-5">
          <h3 className="text-sm font-bold tracking-tight">Application funnel</h3>
          <div className="mt-4 space-y-3">
            {funnel.map((f, i) => (
              <div key={f.stage}>
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-muted-foreground">{f.stage}</span>
                  <span className="font-bold tabular-nums">{f.count}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-border">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${funnel[0].count > 0 ? Math.max(4, (f.count / funnel[0].count) * 100) : 0}%`,
                      backgroundColor: PIE_COLORS[i % PIE_COLORS.length],
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-4 border-t border-border/60 pt-4 text-[13px] text-muted-foreground">
            <span>Interviews: <b className="text-foreground">{(stats.byInterviewStatus.pending ?? 0) + (stats.byInterviewStatus.confirmed ?? 0) + (stats.byInterviewStatus.completed ?? 0)}</b></span>
            <span>Pending: <b className="text-foreground">{stats.byInterviewStatus.pending ?? 0}</b></span>
            <span>Confirmed: <b className="text-foreground">{stats.byInterviewStatus.confirmed ?? 0}</b></span>
            <span>Completed: <b className="text-foreground">{stats.byInterviewStatus.completed ?? 0}</b></span>
          </div>
        </div>

        {/* Recent allocation log */}
        <div className="rounded-xl border border-border/70 bg-card p-5">
          <h3 className="text-sm font-bold tracking-tight">Recent AI allocation log</h3>
          {(logs ?? []).length === 0 ? (
            <p className="mt-6 text-center text-sm text-muted-foreground">
              No allocation runs yet — head to the Allocation engine tab and run it.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-border/50">
              {(logs ?? []).slice(0, 7).map((log) => (
                <div key={log._id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold">{log.candidateName}</p>
                    <p className="truncate text-xs text-muted-foreground">{log.internshipTitle}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xs capitalize text-muted-foreground">{log.status.replace("_", " ")}</span>
                    <span className="w-10 text-right text-sm font-bold tabular-nums text-primary">{log.matchScore}%</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
