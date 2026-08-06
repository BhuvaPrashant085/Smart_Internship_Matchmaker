import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { downloadCsv } from "@/lib/format";
import { useQuery } from "convex/react";
import { Download, FileDown } from "lucide-react";

export function Reports() {
  const internships = useQuery(api.admin.exportInternships);
  const logs = useQuery(api.allocations.allocationLogs, { limit: 1000 });
  const users = useQuery(api.admin.listUsers);

  if (!internships || !logs || !users) return null;

  const exportInternships = () =>
    downloadCsv(
      "internships.csv",
      internships.map((i) => ({
        Title: i.title,
        Company: i.company,
        Sector: i.sector,
        Location: i.location,
        Stipend: i.stipend,
        Duration: i.duration,
        Seats: i.seats,
        Deadline: new Date(i.deadline).toISOString().slice(0, 10),
        Status: i.status,
        Applicants: i.applicants,
        Selected: i.selected,
      })),
    );

  const exportLogs = () =>
    downloadCsv(
      "allocation-log.csv",
      logs.map((l) => ({
        Candidate: l.candidateName,
        Internship: l.internshipTitle,
        Company: l.companyName,
        Sector: l.sector,
        MatchScore: l.matchScore,
        Status: l.status,
        RunAt: new Date(l.runAt).toISOString(),
        Semantic: l.details ? Math.round(l.details.semantic * 100) : "",
        Skills: l.details ? Math.round(l.details.skills * 100) : "",
        Location: l.details ? Math.round(l.details.location * 100) : "",
        SectorPref: l.details ? Math.round(l.details.sector * 100) : "",
        Duration: l.details ? Math.round(l.details.duration * 100) : "",
      })),
    );

  const exportUsers = () =>
    downloadCsv(
      "users.csv",
      users.map((u) => ({
        Name: u.name ?? "",
        Email: u.email ?? "",
        Role: u.role ?? "",
        Detail: u.role === "candidate" ? `Profile ${u.profileComplete ?? 0}%` : u.companyName ?? "",
      })),
    );

  const items = [
    {
      title: "Internship catalogue",
      body: "Every posting with company, sector, location, stipend, seats, deadlines, and applicant counts.",
      action: exportInternships,
      count: internships.length,
    },
    {
      title: "AI allocation log",
      body: "The full candidate-posting matrix from the latest engine run, including every weighted breakdown signal.",
      action: exportLogs,
      count: logs.length,
    },
    {
      title: "User registry",
      body: "All accounts with their portal role and profile completion.",
      action: exportUsers,
      count: users.length,
    },
  ];

  return (
    <div className="grid gap-5">
      <div className="flex items-center gap-2 rounded-xl border border-primary/25 bg-primary/5 px-4 py-3">
        <FileDown className="size-4 text-primary" />
        <p className="text-sm text-muted-foreground">
          Generate CSV reports for offline analysis and scheme records. Files download instantly.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div key={item.title} className="card-lift flex flex-col rounded-xl border border-border/70 bg-card p-5">
            <h3 className="text-sm font-bold tracking-tight">{item.title}</h3>
            <p className="mt-1.5 flex-1 text-[13px] leading-5 text-muted-foreground">{item.body}</p>
            <p className="mt-3 text-xs text-muted-foreground">{item.count} rows available</p>
            <Button
              variant="outline"
              className="mt-3 w-full gap-1.5"
              disabled={item.count === 0}
              onClick={item.action}
            >
              <Download className="size-4" /> Export CSV
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
