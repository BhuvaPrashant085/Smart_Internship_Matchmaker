import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { ResumeUploader } from "@/components/resume-uploader";
import { DURATIONS, LOCATIONS, SECTORS } from "@/convex/constants";
import { SKILLS } from "@/convex/matching";
import { cn } from "@/lib/utils";
import { useMutation, useQuery } from "convex/react";
import { Check, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { toast } from "sonner";

const STEPS = ["Basic info", "Education", "Skills", "Preferences", "Resume"];

export default function RegisterCandidate() {
  const { isLoading, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const profile = useQuery(api.profiles.getMyCandidateProfile);
  const updateProfile = useMutation(api.profiles.updateCandidateProfile);

  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  // Step 1 — basic
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [bio, setBio] = useState("");
  // Step 2 — education
  const [degree, setDegree] = useState("");
  const [institution, setInstitution] = useState("");
  const [gradYear, setGradYear] = useState("");
  const [cgpa, setCgpa] = useState("");
  // Step 3 — skills
  const [skills, setSkills] = useState<string[]>([]);
  const [skillQuery, setSkillQuery] = useState("");
  // Step 4 — preferences
  const [sectors, setSectors] = useState<string[]>([]);
  const [prefLocation, setPrefLocation] = useState("");
  const [prefDuration, setPrefDuration] = useState("");
  // Step 5 — resume
  const [resumeSaved, setResumeSaved] = useState(false);

  const filteredSkills = useMemo(() => {
    const q = skillQuery.toLowerCase();
    return SKILLS.filter((s) => s.toLowerCase().includes(q) && !skills.includes(s)).slice(0, 40);
  }, [skillQuery, skills]);

  if (!isLoading && isAuthenticated && user?.role && user.role !== "candidate") {
    return <Navigate to={user.role === "industry" ? "/industry" : "/admin"} replace />;
  }
  if (!isLoading && profile && profile.profileComplete >= 60) {
    return <Navigate to="/candidate" replace />;
  }
  if (isLoading || profile === undefined) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <Spinner className="size-6 text-primary" />
      </main>
    );
  }

  const canContinue = (() => {
    switch (step) {
      case 0:
        return fullName.trim().length > 0 && phone.trim().length > 0 && city.trim().length > 0;
      case 1:
        return degree.trim().length > 0 && institution.trim().length > 0;
      case 2:
        return skills.length >= 1;
      case 3:
        return sectors.length > 0 && Boolean(prefLocation) && Boolean(prefDuration);
      case 4:
        return true; // resume optional to continue, encouraged
      default:
        return true;
    }
  })();

  const finish = async () => {
    setSaving(true);
    try {
      await updateProfile({
        fullName,
        phone,
        city,
        education: {
          degree: degree || undefined,
          institution: institution || undefined,
          graduationYear: gradYear ? Number(gradYear) : undefined,
          cgpa: cgpa ? Number(cgpa) : undefined,
        },
        skills,
        preferredSectors: sectors,
        preferredLocation: prefLocation || undefined,
        preferredDuration: prefDuration || undefined,
        bio: bio || undefined,
      });
      toast.success("Profile saved — your dashboard is ready.");
      navigate("/candidate", { replace: true });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  };

  const toggleSkill = (s: string) =>
    setSkills((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  const toggleSector = (s: string) =>
    setSectors((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));

  return (
    <main className="flex min-h-screen flex-col bg-background">
      {/* Header */}
      <header className="border-b border-border/60 bg-card/70">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-sm font-extrabold text-primary-foreground">M</div>
            <div className="leading-tight">
              <p className="text-sm font-bold tracking-tight">Student registration</p>
              <p className="text-[11px] text-muted-foreground">Smart Internship Matchmaker</p>
            </div>
          </div>
          <span className="text-xs font-semibold text-muted-foreground">Step {step + 1} of 5</span>
        </div>
      </header>

      <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        {/* Progress indicator */}
        <div className="mb-2 flex items-center gap-1.5">
          {STEPS.map((label, i) => (
            <div key={label} className="flex-1">
              <div
                className={cn(
                  "h-1.5 rounded-full transition-colors",
                  i <= step ? "bg-primary" : "bg-border",
                )}
              />
              <p
                className={cn(
                  "mt-1.5 hidden text-[10px] font-semibold sm:block",
                  i === step ? "text-primary" : "text-muted-foreground",
                )}
              >
                {label}
              </p>
            </div>
          ))}
        </div>
        <div className="mb-6 h-1 w-full overflow-hidden rounded-full bg-border">
          <div
            className="h-full rounded-full bg-primary transition-all duration-500"
            style={{ width: `${((step + 1) / 5) * 100}%` }}
          />
        </div>

        <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-sm sm:p-8">
          {/* Step 1 — Basic info */}
          {step === 0 && (
            <div className="grid gap-5">
              <div>
                <h2 className="text-lg font-bold tracking-tight">Tell us about yourself</h2>
                <p className="mt-1 text-sm text-muted-foreground">These details go on your applications.</p>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="rc-name">Full name *</Label>
                <Input id="rc-name" placeholder="e.g. Priya Sharma" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="rc-phone">Phone *</Label>
                  <Input id="rc-phone" placeholder="+91 98XXX XXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="rc-city">City *</Label>
                  <Input id="rc-city" placeholder="e.g. Ahmedabad" value={city} onChange={(e) => setCity(e.target.value)} />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="rc-bio">Short intro (optional)</Label>
                <Textarea id="rc-bio" placeholder="One or two lines about your background and goals…" value={bio} onChange={(e) => setBio(e.target.value)} />
              </div>
            </div>
          )}

          {/* Step 2 — Education */}
          {step === 1 && (
            <div className="grid gap-5">
              <div>
                <h2 className="text-lg font-bold tracking-tight">Education</h2>
                <p className="mt-1 text-sm text-muted-foreground">Your current or most recent qualification.</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="rc-degree">Degree *</Label>
                  <Input id="rc-degree" placeholder="e.g. B.Tech Computer Science" value={degree} onChange={(e) => setDegree(e.target.value)} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="rc-institution">Institution *</Label>
                  <Input id="rc-institution" placeholder="e.g. Nirma University" value={institution} onChange={(e) => setInstitution(e.target.value)} />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="rc-year">Graduation year</Label>
                  <Input id="rc-year" type="number" min={2000} max={2035} placeholder="2026" value={gradYear} onChange={(e) => setGradYear(e.target.value)} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="rc-cgpa">CGPA / percentage</Label>
                  <Input id="rc-cgpa" type="number" min={0} max={10} step={0.1} placeholder="8.5" value={cgpa} onChange={(e) => setCgpa(e.target.value)} />
                </div>
              </div>
            </div>
          )}

          {/* Step 3 — Skills */}
          {step === 2 && (
            <div className="grid gap-5">
              <div>
                <h2 className="text-lg font-bold tracking-tight">Your skills</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Pick from the scheme's skill catalogue — these drive your AI match scores.
                </p>
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                <Input className="pl-9" placeholder="Search skills (e.g. Python, Excel, Teamwork)…" value={skillQuery} onChange={(e) => setSkillQuery(e.target.value)} />
              </div>
              <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-border p-3">
                {skills.length === 0 && (
                  <p className="px-1 py-1 text-xs text-muted-foreground">Selected skills appear here — add at least one to continue.</p>
                )}
                {skills.map((s) => (
                  <button key={s} onClick={() => toggleSkill(s)} className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                    <Check className="size-3" /> {s}
                  </button>
                ))}
              </div>
              <div className="flex max-h-56 flex-wrap gap-1.5 overflow-y-auto">
                {filteredSkills.map((s) => (
                  <button key={s} onClick={() => toggleSkill(s)} className="rounded-full border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary">
                    + {s}
                  </button>
                ))}
                {filteredSkills.length === 0 && (
                  <p className="text-xs text-muted-foreground">No more matching skills.</p>
                )}
              </div>
            </div>
          )}

          {/* Step 4 — Preferences */}
          {step === 3 && (
            <div className="grid gap-5">
              <div>
                <h2 className="text-lg font-bold tracking-tight">Your preferences</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  We weight location, sector, and duration when scoring internships.
                </p>
              </div>
              <div className="grid gap-2">
                <Label>Preferred sectors *</Label>
                <div className="flex flex-wrap gap-2">
                  {SECTORS.map((s) => (
                    <button
                      key={s}
                      onClick={() => toggleSector(s)}
                      className={cn(
                        "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                        sectors.includes(s)
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border hover:border-primary/40",
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label>Preferred location *</Label>
                  <Select value={prefLocation} onValueChange={setPrefLocation}>
                    <SelectTrigger><SelectValue placeholder="Select a city" /></SelectTrigger>
                    <SelectContent>
                      {LOCATIONS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Preferred duration *</Label>
                  <Select value={prefDuration} onValueChange={setPrefDuration}>
                    <SelectTrigger><SelectValue placeholder="Select duration" /></SelectTrigger>
                    <SelectContent>
                      {DURATIONS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          )}

          {/* Step 5 — Resume */}
          {step === 4 && (
            <div className="grid gap-5">
              <div>
                <h2 className="text-lg font-bold tracking-tight">Upload your resume</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  We extract your skills automatically so you don't have to retype them.
                </p>
              </div>
              <ResumeUploader
                existingFileName={profile?.resumeFileName ?? null}
                onSaved={() => setResumeSaved(true)}
              />
              {resumeSaved ? (
                <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-600">
                  <Check className="size-4" /> Resume saved and skills confirmed.
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  You can also finish now and upload your resume later from your profile.
                </p>
              )}
            </div>
          )}

          {/* Nav buttons */}
          <div className="mt-8 flex items-center justify-between border-t border-border/60 pt-5">
            <Button
              variant="ghost"
              disabled={step === 0}
              onClick={() => setStep((s) => s - 1)}
            >
              <ChevronLeft className="mr-1.5 size-4" /> Back
            </Button>
            {step < 4 ? (
              <Button disabled={!canContinue} onClick={() => setStep((s) => s + 1)}>
                Continue <ChevronRight className="ml-1.5 size-4" />
              </Button>
            ) : (
              <Button onClick={finish} disabled={saving}>
                {saving ? <Spinner className="mr-2 size-4" /> : <Check className="mr-2 size-4" />}
                Finish & open dashboard
              </Button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
