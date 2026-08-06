import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScoreRing, MatchBadge } from "@/components/shared";
import { formatStipend, formatDate } from "@/lib/format";
import { motion } from "framer-motion";
import { useQuery } from "convex/react";
import {
  ArrowRight, Building2, CalendarCheck, FileText, GraduationCap, MapPin,
  Sparkles, Target, UploadCloud, Users, Briefcase, BrainCircuit, Award,
} from "lucide-react";
import { Link } from "react-router";

const STEPS = [
  {
    icon: GraduationCap,
    title: "Create your student profile",
    body: "Tell us about your education, skills, and what you're looking for — it takes about five minutes.",
  },
  {
    icon: UploadCloud,
    title: "Upload your resume",
    body: "Drop in your PDF. Our engine extracts your skills and shows you exactly what it found.",
  },
  {
    icon: BrainCircuit,
    title: "Get AI-matched internships",
    body: "Every open posting is scored against your profile and ranked from best to worst fit.",
  },
  {
    icon: CalendarCheck,
    title: "Apply & interview",
    body: "Apply with one click, request interview slots, and track every stage in your dashboard.",
  },
  {
    icon: Award,
    title: "Get selected & onboard",
    body: "Receive your offer letter in the portal, confirm, and join the company's intern roster.",
  },
];

const SECTORS = [
  { name: "IT & Software", icon: Briefcase, tint: "bg-indigo-50 text-indigo-600", posts: 10 },
  { name: "Finance & Accounting", icon: Target, tint: "bg-emerald-50 text-emerald-600", posts: 10 },
  { name: "Healthcare", icon: Building2, tint: "bg-teal-50 text-teal-600", posts: 10 },
  { name: "Marketing & Operations", icon: Users, tint: "bg-amber-50 text-amber-600", posts: 10 },
];

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" as const } },
};

export default function Landing() {
  const { isAuthenticated, isLoading } = useAuth();
  const featured = useQuery(api.internships.featuredInternships, { limit: 6 });

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* ── Nav ─────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-sm font-extrabold text-primary-foreground">
              M
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold tracking-tight">Smart Internship Matchmaker</p>
              <p className="text-[11px] text-muted-foreground">PM Internship Scheme</p>
            </div>
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
            <a href="#how" className="transition-colors hover:text-foreground">How it works</a>
            <a href="#opportunities" className="transition-colors hover:text-foreground">Opportunities</a>
            <a href="#companies" className="transition-colors hover:text-foreground">For companies</a>
          </nav>
          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <Button asChild>
                <Link to="/candidate">Open dashboard <ArrowRight className="ml-1.5 size-4" /></Link>
              </Button>
            ) : (
              <>
                <Button variant="ghost" asChild className={isLoading ? "pointer-events-none opacity-50" : ""}>
                  <Link to="/auth">Sign in</Link>
                </Button>
                <Button asChild>
                  <Link to="/auth?role=candidate">Get started</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ── Hero ────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div className="hero-grid absolute inset-0" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:pb-28 lg:pt-24">
          <motion.div initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}>
            <motion.div variants={fadeUp}>
              <Badge variant="outline" className="gap-1.5 border-primary/25 bg-primary/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary">
                <Sparkles className="size-3.5" />
                AI Smart Allocation Engine
              </Badge>
            </motion.div>
            <motion.h1
              variants={fadeUp}
              className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.4rem]"
            >
              Find the internship
              <br />
              that <span className="text-primary">fits you</span> —
              <br />
              matched by AI.
            </motion.h1>
            <motion.p variants={fadeUp} className="mt-5 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
              Smart Internship Matchmaker connects students with vetted internship
              openings across Gujarat. Every posting is scored against your profile,
              so you always see your best-fit opportunities first.
            </motion.p>
            <motion.div variants={fadeUp} className="mt-8 flex flex-wrap items-center gap-3">
              <Button size="lg" className="gap-2 rounded-full px-6" asChild>
                <Link to="/auth?role=candidate">
                  Apply as a student <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="rounded-full px-6" asChild>
                <Link to="/auth?role=industry">
                  <Building2 className="size-4" /> Post an internship
                </Link>
              </Button>
            </motion.div>
            <motion.div variants={fadeUp} className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-muted-foreground">
              <span className="flex items-center gap-1.5"><CheckDot /> Free for students</span>
              <span className="flex items-center gap-1.5"><CheckDot /> No external job boards — all local</span>
              <span className="flex items-center gap-1.5"><CheckDot /> Transparent match scores</span>
            </motion.div>
          </motion.div>

          {/* Hero visual: match preview card */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.25 }}
            className="relative mx-auto w-full max-w-md"
          >
            <div className="absolute -inset-6 rounded-[2rem] bg-gradient-to-tr from-primary/10 via-transparent to-teal-400/10 blur-2xl" />
            <div className="relative rounded-2xl border border-border/70 bg-card p-6 shadow-xl shadow-slate-900/5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Recommended for you</p>
                  <p className="mt-1 text-lg font-bold tracking-tight">Machine Learning Intern</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[13px] text-muted-foreground">
                    <MapPin className="size-3.5" /> Ahmedabad · NexaSoft Technologies
                  </p>
                </div>
                <ScoreRing score={92} size={64} />
              </div>
              <div className="mt-5 flex flex-wrap gap-1.5">
                {["Python", "Machine Learning", "Pandas", "Scikit-learn"].map((s) => (
                  <span key={s} className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">{s}</span>
                ))}
                <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">+ 2 to build</span>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                {[
                  { v: "₹20k", l: "stipend" },
                  { v: "6 mo", l: "duration" },
                  { v: "2", l: "seats" },
                ].map((x) => (
                  <div key={x.l} className="rounded-lg bg-muted/60 py-2.5">
                    <p className="text-sm font-bold">{x.v}</p>
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{x.l}</p>
                  </div>
                ))}
              </div>
              <Button className="mt-5 w-full gap-2 rounded-full">
                Apply now <ArrowRight className="size-4" />
              </Button>
            </div>
            {/* floating chips */}
            <div className="absolute -left-4 top-10 hidden rounded-xl border border-border bg-card px-3 py-2 shadow-lg sm:block">
              <p className="text-[11px] text-muted-foreground">Resume parsed</p>
              <p className="flex items-center gap-1 text-xs font-semibold"><FileText className="size-3.5 text-primary" /> 18 skills extracted</p>
            </div>
            <div className="absolute -right-3 bottom-16 hidden rounded-xl border border-border bg-card px-3 py-2 shadow-lg sm:block">
              <p className="text-[11px] text-muted-foreground">Match quality</p>
              <p className="text-xs font-semibold text-emerald-600">Excellent fit</p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Stats strip ─────────────────────────────────────────────────── */}
      <section className="border-y border-border/60 bg-card/60">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 md:grid-cols-4">
          {[
            { v: "40+", l: "Live internships" },
            { v: "4", l: "Sectors covered" },
            { v: "4", l: "Cities in Gujarat" },
            { v: "~3s", l: "AI match time" },
          ].map((s) => (
            <div key={s.l} className="text-center">
              <p className="text-2xl font-extrabold tracking-tight text-primary">{s.v}</p>
              <p className="mt-0.5 text-[13px] text-muted-foreground">{s.l}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── How it works ────────────────────────────────────────────────── */}
      <section id="how" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">How it works</p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
            From application to offer, in five steps
          </h2>
          <p className="mt-3 text-muted-foreground">
            The entire journey — profile, matching, interviews, and onboarding — lives in one place.
          </p>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((step, i) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45, delay: i * 0.06 }}
              className="card-lift relative rounded-xl border border-border/70 bg-card p-5"
            >
              <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <step.icon className="size-5" />
              </div>
              <p className="mt-4 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Step {i + 1}</p>
              <h3 className="mt-1 text-sm font-bold">{step.title}</h3>
              <p className="mt-1.5 text-[13px] leading-5 text-muted-foreground">{step.body}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Featured internships ────────────────────────────────────────── */}
      <section id="opportunities" className="border-t border-border/60 bg-card/40 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">Live opportunities</p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight">Fresh openings, ranked for you</h2>
            </div>
            <Button variant="outline" asChild>
              <Link to="/auth?role=candidate">Browse all <ArrowRight className="ml-1.5 size-4" /></Link>
            </Button>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {(featured ?? []).map((job, i) => (
              <motion.div
                key={job._id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.4, delay: (i % 3) * 0.05 }}
                className="card-lift flex flex-col rounded-xl border border-border/70 bg-card p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Badge variant="outline" className="border-primary/25 bg-primary/5 text-[11px] font-semibold text-primary">
                      {job.sector}
                    </Badge>
                    <h3 className="mt-2 text-base font-bold tracking-tight">{job.title}</h3>
                    <p className="mt-0.5 text-[13px] text-muted-foreground">{job.companyName}</p>
                  </div>
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-sm font-extrabold">
                    {job.companyName.slice(0, 1)}
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
                  <span className="flex items-center gap-1"><MapPin className="size-3.5" /> {job.location}</span>
                  <span className="flex items-center gap-1"><Briefcase className="size-3.5" /> {job.duration}</span>
                  <span className="font-semibold text-foreground">{formatStipend(job.stipend)}</span>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3.5">
                  <span className="text-xs text-muted-foreground">Closes {formatDate(job.deadline)}</span>
                  <Button size="sm" variant="ghost" className="gap-1 text-primary" asChild>
                    <Link to="/auth?role=candidate">View <ArrowRight className="size-3.5" /></Link>
                  </Button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Sectors ─────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">Sectors</p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight">One scheme, every field</h2>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {SECTORS.map((s) => (
            <div key={s.name} className="card-lift rounded-xl border border-border/70 bg-card p-6 text-center">
              <div className={`mx-auto flex size-12 items-center justify-center rounded-xl ${s.tint}`}>
                <s.icon className="size-6" />
              </div>
              <h3 className="mt-4 text-sm font-bold">{s.name}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{s.posts} internships seeded</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Companies CTA ───────────────────────────────────────────────── */}
      <section id="companies" className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl bg-[#0e1a2e] px-6 py-14 text-center text-white sm:px-12">
          <div className="hero-grid absolute inset-0 opacity-40" />
          <div className="relative">
            <Badge className="border-white/20 bg-white/10 text-white">
              <Building2 className="mr-1.5 size-3.5" /> For companies
            </Badge>
            <h2 className="mx-auto mt-4 max-w-xl text-3xl font-extrabold tracking-tight">
              Post an internship and let the engine rank your applicants
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-300">
              Shortlist from AI-ranked applicants, run interviews, and onboard interns —
              with every seat tracked in a live roster.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button size="lg" className="rounded-full bg-white text-slate-900 hover:bg-slate-100" asChild>
                <Link to="/auth?role=industry">Post an internship <ArrowRight className="ml-1.5 size-4" /></Link>
              </Button>
              <Button size="lg" variant="outline" className="rounded-full border-white/25 bg-transparent text-white hover:bg-white/10" asChild>
                <Link to="/auth">Sign in</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="border-t border-border/60 bg-card/60">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-xs font-extrabold text-primary-foreground">M</div>
            <div className="leading-tight">
              <p className="text-sm font-bold">Smart Internship Matchmaker</p>
              <p className="text-[11px] text-muted-foreground">PM Internship Scheme · Internal tool</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Self-hosted AI matching · No external job boards · Built for our team
          </p>
        </div>
      </footer>
    </div>
  );
}

function CheckDot() {
  return <span className="flex size-4 items-center justify-center rounded-full bg-emerald-100 text-emerald-600"><span className="size-1.5 rounded-full bg-emerald-500" /></span>;
}
