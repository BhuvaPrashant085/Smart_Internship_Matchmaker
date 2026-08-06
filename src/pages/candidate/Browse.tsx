import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { EmptyState, MatchBadge } from "@/components/shared";
import { LOCATIONS, SECTORS } from "@/convex/constants";
import { daysUntil, formatStipend } from "@/lib/format";
import { useMutation, useQuery } from "convex/react";
import { Briefcase, MapPin, Search, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";

export function Browse() {
  const [search, setSearch] = useState("");
  const [sector, setSector] = useState("");
  const [location, setLocation] = useState("");
  const [minStipend, setMinStipend] = useState("");

  const internships = useQuery(api.internships.listInternships, {
    search: search || undefined,
    sector: sector || undefined,
    location: location || undefined,
    minStipend: minStipend ? Number(minStipend) : undefined,
    onlyOpen: true,
  });
  const apply = useMutation(api.applications.apply);

  const handleApply = async (id: string) => {
    try {
      await apply({ internshipId: id as any });
      toast.success("Application submitted — good luck!");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not apply.");
    }
  };

  const filtered = internships ?? [];

  return (
    <div className="grid gap-5">
      {/* Filters */}
      <div className="rounded-xl border border-border/70 bg-card p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-52 flex-1">
            <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search by title, company, or skill…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={sector} onValueChange={(v) => setSector(v === "all" ? "" : v)}>
            <SelectTrigger className="w-40"><SelectValue placeholder="All sectors" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All sectors</SelectItem>
              {SECTORS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={location} onValueChange={(v) => setLocation(v === "all" ? "" : v)}>
            <SelectTrigger className="w-40"><SelectValue placeholder="All cities" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All cities</SelectItem>
              {LOCATIONS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={minStipend} onValueChange={(v) => setMinStipend(v === "all" ? "" : v)}>
            <SelectTrigger className="w-44"><SelectValue placeholder="Any stipend" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any stipend</SelectItem>
              <SelectItem value="5000">₹5,000+ / month</SelectItem>
              <SelectItem value="10000">₹10,000+ / month</SelectItem>
              <SelectItem value="15000">₹15,000+ / month</SelectItem>
              <SelectItem value="20000">₹20,000+ / month</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
          <SlidersHorizontal className="size-3.5" />
          {filtered.length} open posting{filtered.length === 1 ? "" : "s"} · sorted by your AI match score
        </p>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No internships match your filters"
          body="Try widening your search — clear the sector or stipend filters, or search something else."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((job) => (
            <div key={job._id} className="card-lift flex flex-col rounded-xl border border-border/70 bg-card p-5">
              <div className="flex items-start justify-between gap-2">
                <Badge variant="outline" className="border-primary/25 bg-primary/5 text-[11px] font-semibold text-primary">
                  {job.sector}
                </Badge>
                <MatchBadge score={job.matchScore} />
              </div>
              <Link to={`/internship/${job._id}`} className="mt-2.5">
                <h3 className="text-base font-bold tracking-tight transition-colors hover:text-primary">{job.title}</h3>
                <p className="mt-0.5 text-[13px] text-muted-foreground">{job.companyName}</p>
              </Link>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
                <span className="flex items-center gap-1"><MapPin className="size-3.5" /> {job.location}</span>
                <span>{job.duration}</span>
                <span className="font-semibold text-foreground">{formatStipend(job.stipend)}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {job.requiredSkills.slice(0, 4).map((s) => (
                  <span key={s} className="rounded-full bg-muted/70 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">{s}</span>
                ))}
                {job.requiredSkills.length > 4 && (
                  <span className="rounded-full bg-muted/70 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                    +{job.requiredSkills.length - 4}
                  </span>
                )}
              </div>
              <div className="mt-auto flex items-center justify-between border-t border-border/60 pt-4">
                <span className="text-xs text-muted-foreground">
                  {daysUntil(job.deadline) > 0 ? `${daysUntil(job.deadline)}d left` : "Closing soon"}
                </span>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" asChild className="text-primary">
                    <Link to={`/internship/${job._id}`}>Details</Link>
                  </Button>
                  {job.hasApplied ? (
                    <Button size="sm" variant="outline" disabled>Applied ✓</Button>
                  ) : (
                    <Button size="sm" onClick={() => handleApply(job._id)}>Apply</Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
