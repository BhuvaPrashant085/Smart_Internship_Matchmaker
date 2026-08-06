import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { X, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

// ── Page header ──────────────────────────────────────────────────────────────

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

// ── Stat card ────────────────────────────────────────────────────────────────

const TONES = {
  default: "bg-muted/60 text-muted-foreground",
  primary: "bg-primary/10 text-primary",
  teal: "bg-teal-500/10 text-teal-600",
  amber: "bg-amber-500/10 text-amber-600",
  rose: "bg-rose-500/10 text-rose-600",
  emerald: "bg-emerald-500/10 text-emerald-600",
} as const;

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon: LucideIcon;
  tone?: keyof typeof TONES;
}) {
  return (
    <div className="card-lift rounded-xl border border-border/70 bg-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight">{value}</p>
          {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        </div>
        <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", TONES[tone])}>
          <Icon className="size-5" />
        </div>
      </div>
    </div>
  );
}

// ── Status badge ─────────────────────────────────────────────────────────────

const STATUS_STYLES: Record<string, string> = {
  applied: "bg-slate-100 text-slate-600 border-slate-200",
  shortlisted: "bg-indigo-50 text-indigo-600 border-indigo-200",
  interview_requested: "bg-amber-50 text-amber-700 border-amber-200",
  interview_confirmed: "bg-teal-50 text-teal-700 border-teal-200",
  selected: "bg-emerald-50 text-emerald-700 border-emerald-200",
  waitlisted: "bg-orange-50 text-orange-700 border-orange-200",
  rejected: "bg-rose-50 text-rose-600 border-rose-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  confirmed: "bg-teal-50 text-teal-700 border-teal-200",
  completed: "bg-slate-100 text-slate-600 border-slate-200",
  cancelled: "bg-rose-50 text-rose-600 border-rose-200",
  open: "bg-emerald-50 text-emerald-700 border-emerald-200",
  closed: "bg-slate-100 text-slate-600 border-slate-200",
  recommended: "bg-indigo-50 text-indigo-600 border-indigo-200",
  not_recommended: "bg-slate-100 text-slate-500 border-slate-200",
};

const STATUS_LABELS: Record<string, string> = {
  applied: "Applied",
  shortlisted: "Shortlisted",
  interview_requested: "Interview requested",
  interview_confirmed: "Interview confirmed",
  selected: "Selected",
  waitlisted: "Waitlisted",
  rejected: "Rejected",
  pending: "Pending",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
  open: "Open",
  closed: "Closed",
  recommended: "Recommended",
  not_recommended: "Not recommended",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge
      variant="outline"
      className={cn("font-medium capitalize", STATUS_STYLES[status] ?? "bg-slate-100 text-slate-600 border-slate-200")}
    >
      {STATUS_LABELS[status] ?? status.replace(/_/g, " ")}
    </Badge>
  );
}

// ── Match score ──────────────────────────────────────────────────────────────

export function matchTone(score: number | null | undefined): string {
  if (score == null) return "bg-slate-100 text-slate-500 border-slate-200";
  if (score >= 80) return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (score >= 65) return "bg-indigo-50 text-indigo-600 border-indigo-200";
  if (score >= 50) return "bg-amber-50 text-amber-700 border-amber-200";
  return "bg-slate-100 text-slate-500 border-slate-200";
}

export function MatchBadge({ score, className }: { score: number | null | undefined; className?: string }) {
  if (score == null) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-bold tabular-nums",
        matchTone(score),
        className,
      )}
    >
      {score}% match
    </span>
  );
}

export function ScoreRing({
  score,
  size = 52,
  stroke = 5,
}: {
  score: number | null | undefined;
  size?: number;
  stroke?: number;
}) {
  if (score == null) {
    return (
      <div
        className="flex items-center justify-center rounded-full bg-muted text-muted-foreground"
        style={{ width: size, height: size }}
      >
        <span className="text-[10px] font-semibold">—</span>
      </div>
    );
  }
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const color = score >= 80 ? "#059669" : score >= 65 ? "#4f46e5" : score >= 50 ? "#d97706" : "#94a3b8";
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-border" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * score) / 100}
          style={{ transition: "stroke-dashoffset 0.6s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-xs font-bold tabular-nums" style={{ color }}>
          {score}
        </span>
      </div>
    </div>
  );
}

// ── Skill chips ──────────────────────────────────────────────────────────────

export function SkillChips({
  skills,
  onRemove,
  className,
  empty = "No skills added yet.",
}: {
  skills: string[];
  onRemove?: (skill: string) => void;
  className?: string;
  empty?: string;
}) {
  if (skills.length === 0) {
    return <p className="text-sm text-muted-foreground">{empty}</p>;
  }
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {skills.map((s) => (
        <span
          key={s}
          className="group inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2.5 py-1 text-xs font-medium text-foreground"
        >
          {s}
          {onRemove && (
            <button
              onClick={() => onRemove(s)}
              className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
            >
              <X className="size-3" />
            </button>
          )}
        </span>
      ))}
    </div>
  );
}

// ── Empty state ──────────────────────────────────────────────────────────────

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
}: {
  icon: LucideIcon;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
      <div className="flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <Icon className="size-6" />
      </div>
      <h3 className="mt-4 text-sm font-semibold">{title}</h3>
      {body && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

// ── Small labeled value row ──────────────────────────────────────────────────

export function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5">
      <span className="text-[13px] text-muted-foreground">{label}</span>
      <span className="text-right text-[13px] font-medium">{children}</span>
    </div>
  );
}
