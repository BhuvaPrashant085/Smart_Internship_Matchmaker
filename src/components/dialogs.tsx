import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { DURATIONS, INTERVIEW_MODES, LOCATIONS, SECTORS, TIME_SLOTS } from "@/convex/constants";
import { SKILLS } from "@/convex/matching";
import { Spinner } from "@/components/ui/spinner";
import { Check, Search } from "lucide-react";
import { toast } from "sonner";
import { useMutation } from "convex/react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

function todayStr() {
  return new Date().toISOString().split("T")[0];
}

function dateToTs(date: string, hour = 17): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d, hour, 0, 0).getTime();
}

// ── Candidate: request an interview slot ─────────────────────────────────────

export function InterviewRequestDialog({
  open,
  onOpenChange,
  applicationId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  applicationId: string;
}) {
  const request = useMutation(api.interviews.requestInterview);
  const [mode, setMode] = useState("online");
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!date || !slot) {
      toast.error("Pick a date and a time slot.");
      return;
    }
    setBusy(true);
    try {
      await request({
        applicationId: applicationId as any,
        mode: mode as any,
        proposedDate: dateToTs(date),
        timeSlot: slot,
        notes: notes || undefined,
      });
      toast.success("Interview request sent to the company.");
      onOpenChange(false);
      setDate("");
      setSlot("");
      setNotes("");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not send the request.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Request an interview</DialogTitle>
          <DialogDescription>
            Propose a mode, date and time that work for you. The company will confirm or
            suggest an alternative.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label>Interview mode</Label>
            <RadioGroup value={mode} onValueChange={setMode} className="flex gap-3">
              {INTERVIEW_MODES.map((m) => (
                <Label
                  key={m.value}
                  className={cn(
                    "flex-1 cursor-pointer rounded-lg border px-3 py-2.5 text-center text-sm font-medium transition-colors",
                    mode === m.value
                      ? "border-primary bg-primary/5 text-primary"
                      : "border-border hover:bg-muted/50",
                  )}
                >
                  <RadioGroupItem value={m.value} className="sr-only" />
                  {m.label}
                </Label>
              ))}
            </RadioGroup>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="iv-date">Preferred date</Label>
            <Input
              id="iv-date"
              type="date"
              min={todayStr()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label>Preferred time</Label>
            <Select value={slot} onValueChange={setSlot}>
              <SelectTrigger>
                <SelectValue placeholder="Select a time slot" />
              </SelectTrigger>
              <SelectContent>
                {TIME_SLOTS.map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="iv-notes">Cover note (optional)</Label>
            <Textarea
              id="iv-notes"
              placeholder="Anything the company should know — availability, portfolio link, etc."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={busy}>
            {busy && <Spinner className="mr-2 size-4" />}
            Send request
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Industry: confirm or reschedule a requested slot ─────────────────────────

export function MeetingConfirmDialog({
  open,
  onOpenChange,
  interviewId,
  mode,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  interviewId: string;
  mode: "confirm" | "reschedule";
}) {
  const confirm = useMutation(api.interviews.confirmInterview);
  const reschedule = useMutation(api.interviews.rescheduleInterview);
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("");
  const [link, setLink] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setDate("");
      setSlot("");
      setLink("");
      setNotes("");
    }
  }, [open]);

  const submit = async () => {
    if (!date || !slot) {
      toast.error("Pick a date and a time slot.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "confirm") {
        await confirm({
          interviewId: interviewId as any,
          confirmedAt: dateToTs(date, 10),
          timeSlot: slot,
          meetingLink: link.trim() || undefined,
        });
        toast.success("Interview confirmed — the candidate has been notified.");
      } else {
        await reschedule({
          interviewId: interviewId as any,
          proposedDate: dateToTs(date),
          timeSlot: slot,
          notes: notes.trim() || undefined,
        });
        toast.success("Reschedule sent — the candidate will confirm again.");
      }
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{mode === "confirm" ? "Confirm interview slot" : "Reschedule interview"}</DialogTitle>
          <DialogDescription>
            {mode === "confirm"
              ? "Lock in the meeting details. The candidate will see them immediately."
              : "Propose a new slot — the candidate will see it as a pending request."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label htmlFor="mc-date">Date</Label>
            <Input id="mc-date" type="date" min={todayStr()} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label>Time slot</Label>
            <Select value={slot} onValueChange={setSlot}>
              <SelectTrigger><SelectValue placeholder="Select a time slot" /></SelectTrigger>
              <SelectContent>
                {TIME_SLOTS.map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {mode === "confirm" && (
            <div className="grid gap-2">
              <Label htmlFor="mc-link">Meeting link (optional)</Label>
              <Input id="mc-link" placeholder="https://meet.example.com/…" value={link} onChange={(e) => setLink(e.target.value)} />
            </div>
          )}
          {mode === "reschedule" && (
            <div className="grid gap-2">
              <Label htmlFor="mc-notes">Note to candidate (optional)</Label>
              <Textarea id="mc-notes" placeholder="Why the change, any new details…" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={busy}>
            {busy && <Spinner className="mr-2 size-4" />}
            {mode === "confirm" ? "Confirm slot" : "Send new slot"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Industry: post-interview feedback & final decision ───────────────────────

export function FeedbackDialog({
  open,
  onOpenChange,
  interviewId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  interviewId: string;
}) {
  const complete = useMutation(api.interviews.completeInterviewWithDecision);
  const [ratings, setRatings] = useState<Record<string, number>>({
    technical: 0, communication: 0, problemSolving: 0, cultureFit: 0,
  });
  const [decision, setDecision] = useState("selected");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const overall = useMemo(() => {
    const vals = Object.values(ratings);
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  }, [ratings]);

  const submit = async () => {
    if (Object.values(ratings).some((v) => v === 0)) {
      toast.error("Rate all four dimensions before submitting.");
      return;
    }
    setBusy(true);
    try {
      await complete({
        interviewId: interviewId as any,
        ratings: ratings as any,
        hrNotes: notes.trim() || undefined,
        decision: decision as any,
      });
      toast.success(
        decision === "selected"
          ? "Offer sent — the candidate has been notified 🎉"
          : "Decision recorded and the candidate has been notified.",
      );
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save feedback.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Interview feedback & final decision</DialogTitle>
          <DialogDescription>
            Rate the candidate on four dimensions. The overall score is the average —
            it's shown to the candidate alongside your decision.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          {[
            { key: "technical", label: "Technical" },
            { key: "communication", label: "Communication" },
            { key: "problemSolving", label: "Problem-solving" },
            { key: "cultureFit", label: "Culture fit" },
          ].map((d) => (
            <div key={d.key} className="flex items-center justify-between gap-3">
              <span className="w-32 text-[13px] font-medium">{d.label}</span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRatings((r) => ({ ...r, [d.key]: n }))}
                    className={cn(
                      "flex size-8 items-center justify-center rounded-md border text-xs font-semibold transition-colors",
                      ratings[d.key] >= n
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border hover:bg-muted",
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className="flex items-center justify-between rounded-lg bg-muted/60 px-3 py-2">
            <span className="text-[13px] text-muted-foreground">Overall score</span>
            <span className="text-sm font-bold tabular-nums">{overall.toFixed(1)} / 5</span>
          </div>
          <div className="grid gap-2">
            <Label>Final decision</Label>
            <Select value={decision} onValueChange={setDecision}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="selected">Select & onboard</SelectItem>
                <SelectItem value="waitlisted">Add to waitlist</SelectItem>
                <SelectItem value="rejected">Reject</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="fd-notes">HR notes (optional)</Label>
            <Textarea id="fd-notes" placeholder="Strengths, concerns, next steps…" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={busy}>
            {busy && <Spinner className="mr-2 size-4" />}
            Submit decision
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Industry: post a new internship ──────────────────────────────────────────

export function PostInternshipDialog({
  open,
  onOpenChange,
  onPosted,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onPosted?: () => void;
}) {
  const create = useMutation(api.internships.createInternship);
  const [title, setTitle] = useState("");
  const [sector, setSector] = useState("");
  const [location, setLocation] = useState("");
  const [duration, setDuration] = useState("");
  const [stipend, setStipend] = useState("8000");
  const [seats, setSeats] = useState("2");
  const [deadline, setDeadline] = useState("");
  const [description, setDescription] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle(""); setSector(""); setLocation(""); setDuration("");
      setStipend("8000"); setSeats("2"); setDeadline("");
      setDescription(""); setSkills([]); setQuery("");
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    const all = q ? SKILLS.filter((s) => s.toLowerCase().includes(q)) : SKILLS;
    return all.filter((s) => !skills.includes(s)).slice(0, 30);
  }, [query, skills]);

  const toggleSkill = (s: string) =>
    setSkills((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));

  const submit = async () => {
    if (!title.trim() || !sector || !location || !duration || !deadline) {
      toast.error("Fill in the title, sector, location, duration and deadline.");
      return;
    }
    if (skills.length === 0) {
      toast.error("Add at least one required skill.");
      return;
    }
    setBusy(true);
    try {
      await create({
        title: title.trim(),
        sector,
        requiredSkills: skills,
        seats: Number(seats) || 1,
        duration,
        location,
        stipend: Number(stipend) || 0,
        description: description.trim(),
        deadline: dateToTs(deadline),
      });
      toast.success("Internship posted — it's live for candidates now.");
      onOpenChange(false);
      onPosted?.();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not post the internship.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Post a new internship</DialogTitle>
          <DialogDescription>
            Add a posting and the AI engine will start recommending the right candidates.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label htmlFor="pi-title">Title</Label>
            <Input id="pi-title" placeholder="e.g. Full-Stack Development Intern" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label>Sector</Label>
              <Select value={sector} onValueChange={setSector}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {SECTORS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Location</Label>
              <Select value={location} onValueChange={setLocation}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {LOCATIONS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="grid gap-2">
              <Label>Duration</Label>
              <Select value={duration} onValueChange={setDuration}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {DURATIONS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="pi-stipend">Stipend ₹/mo</Label>
              <Input id="pi-stipend" type="number" min={0} value={stipend} onChange={(e) => setStipend(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="pi-seats">Seats</Label>
              <Input id="pi-seats" type="number" min={1} max={20} value={seats} onChange={(e) => setSeats(e.target.value)} />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="pi-deadline">Application deadline</Label>
            <Input id="pi-deadline" type="date" min={todayStr()} value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label>Required skills</Label>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
              <Input className="pl-9" placeholder="Search skills (e.g. Python, React)…" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto rounded-lg border border-border p-2">
              {skills.length === 0 && <p className="px-1 py-1 text-xs text-muted-foreground">Selected skills appear here.</p>}
              {skills.map((s) => (
                <button key={s} onClick={() => toggleSkill(s)} className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                  <Check className="size-3" /> {s}
                </button>
              ))}
            </div>
            {filtered.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {filtered.map((s) => (
                  <button key={s} onClick={() => toggleSkill(s)} className="rounded-full border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary">
                    + {s}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="pi-desc">Description</Label>
            <Textarea id="pi-desc" placeholder="What will the intern do? What should they bring?" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={busy}>
            {busy && <Spinner className="mr-2 size-4" />}
            Publish posting
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
