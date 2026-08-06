import { api } from "@/convex/_generated/api2";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { ResumeUploader } from "@/components/resume-uploader";
import { SkillChips, ScoreRing } from "@/components/shared";
import { DURATIONS, LOCATIONS, SECTORS } from "@/convex/constants";
import { profileCompleteness, SKILLS } from "@/convex/matching";
import { useMutation, useQuery } from "convex/react";
import { Check, CheckCircle2, FileText, Save, Search, XCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

import type { Doc } from "@/convex/_generated/dataModel";

export function Profile() {
  const profile = useQuery(api.profiles.getMyCandidateProfile);
  if (!profile) return null;
  return <EditForm key={profile._id} profile={profile} />;
}

function EditForm({ profile }: { profile: Doc<"candidateProfiles"> }) {
  const update = useMutation(api.profiles.updateCandidateProfile);
  const confirmExtracted = useMutation(api.profiles.confirmExtractedSkills);

  const [fullName, setFullName] = useState(profile?.fullName ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [city, setCity] = useState(profile?.city ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [degree, setDegree] = useState(profile?.education?.degree ?? "");
  const [institution, setInstitution] = useState(profile?.education?.institution ?? "");
  const [gradYear, setGradYear] = useState(profile?.education?.graduationYear?.toString() ?? "");
  const [cgpa, setCgpa] = useState(profile?.education?.cgpa?.toString() ?? "");
  const [skills, setSkills] = useState<string[]>(profile?.skills ?? []);
  const [sectors, setSectors] = useState<string[]>(profile?.preferredSectors ?? []);
  const [prefLocation, setPrefLocation] = useState(profile?.preferredLocation ?? "");
  const [prefDuration, setPrefDuration] = useState(profile?.preferredDuration ?? "");
  const [skillQuery, setSkillQuery] = useState("");
  const [saving, setSaving] = useState(false);

  const { pct, items } = profileCompleteness(profile ?? {});

  const filteredSkills = useMemo(() => {
    const q = skillQuery.toLowerCase();
    return SKILLS.filter((s) => s.toLowerCase().includes(q) && !skills.includes(s)).slice(0, 30);
  }, [skillQuery, skills]);

  const save = async () => {
    setSaving(true);
    try {
      await update({
        fullName: fullName || undefined,
        phone: phone || undefined,
        city: city || undefined,
        bio: bio || undefined,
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
      });
      toast.success("Profile updated — match scores refresh automatically.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  };

  const toggleSkill = (s: string) =>
    setSkills((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  const toggleSector = (s: string) =>
    setSectors((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));

  const removeExtracted = async (skill: string) => {
    const next = (profile?.extractedSkills ?? []).filter((s) => s !== skill);
    await confirmExtracted({ extractedSkills: next });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      {/* Sidebar: completeness + resume */}
      <div className="space-y-5">
        <div className="rounded-xl border border-border/70 bg-card p-5">
          <div className="flex items-center gap-4">
            <ScoreRing score={pct} size={64} />
            <div>
              <p className="text-sm font-bold">Profile strength</p>
              <p className="text-xs text-muted-foreground">{pct}% complete</p>
            </div>
          </div>
          <Progress value={pct} className="mt-4 h-1.5" />
          <div className="mt-4 grid gap-2">
            {items.map((item) => (
              <span key={item.key} className="flex items-start gap-1.5 text-xs text-muted-foreground">
                {item.complete ? (
                  <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />
                ) : (
                  <XCircle className="mt-0.5 size-3.5 shrink-0 text-slate-300" />
                )}
                {item.label}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border/70 bg-card p-5">
          <div className="flex items-center gap-2">
            <FileText className="size-4 text-primary" />
            <p className="text-sm font-bold">Resume</p>
          </div>
          <div className="mt-3">
            <ResumeUploader existingFileName={profile?.resumeFileName ?? null} />
          </div>
          {profile?.extractedSkills && profile.extractedSkills.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                AI-extracted skills ({profile.extractedSkills.length})
              </p>
              <SkillChips skills={profile.extractedSkills} onRemove={(s) => void removeExtracted(s)} />
            </div>
          )}
        </div>
      </div>

      {/* Editor */}
      <div className="space-y-5">
        <div className="rounded-xl border border-border/70 bg-card p-6">
          <h3 className="text-base font-bold tracking-tight">Basic info</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="pf-name">Full name</Label>
              <Input id="pf-name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="pf-phone">Phone</Label>
              <Input id="pf-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="pf-city">City</Label>
              <Input id="pf-city" value={city} onChange={(e) => setCity(e.target.value)} />
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="pf-bio">Short intro</Label>
              <Textarea id="pf-bio" value={bio} onChange={(e) => setBio(e.target.value)} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border/70 bg-card p-6">
          <h3 className="text-base font-bold tracking-tight">Education</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="pf-degree">Degree</Label>
              <Input id="pf-degree" value={degree} onChange={(e) => setDegree(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="pf-institution">Institution</Label>
              <Input id="pf-institution" value={institution} onChange={(e) => setInstitution(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="pf-year">Graduation year</Label>
              <Input id="pf-year" type="number" value={gradYear} onChange={(e) => setGradYear(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="pf-cgpa">CGPA</Label>
              <Input id="pf-cgpa" type="number" step={0.1} value={cgpa} onChange={(e) => setCgpa(e.target.value)} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border/70 bg-card p-6">
          <h3 className="text-base font-bold tracking-tight">Skills</h3>
          <div className="relative mt-4">
            <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input className="pl-9" placeholder="Search the skill catalogue…" value={skillQuery} onChange={(e) => setSkillQuery(e.target.value)} />
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {skills.map((s) => (
              <button key={s} onClick={() => toggleSkill(s)} className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                <Check className="size-3" /> {s}
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {filteredSkills.map((s) => (
              <button key={s} onClick={() => toggleSkill(s)} className="rounded-full border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground hover:border-primary/50 hover:text-primary">
                + {s}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border/70 bg-card p-6">
          <h3 className="text-base font-bold tracking-tight">Preferences</h3>
          <div className="mt-4 grid gap-4">
            <div className="grid gap-2">
              <Label>Preferred sectors</Label>
              <div className="flex flex-wrap gap-2">
                {SECTORS.map((s) => (
                  <button
                    key={s}
                    onClick={() => toggleSector(s)}
                    className={cn(
                      "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                      sectors.includes(s) ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-primary/40",
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label>Preferred location</Label>
                <Select value={prefLocation} onValueChange={setPrefLocation}>
                  <SelectTrigger><SelectValue placeholder="Any city" /></SelectTrigger>
                  <SelectContent>
                    {LOCATIONS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Preferred duration</Label>
                <Select value={prefDuration} onValueChange={setPrefDuration}>
                  <SelectTrigger><SelectValue placeholder="Any duration" /></SelectTrigger>
                  <SelectContent>
                    {DURATIONS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <Button onClick={save} disabled={saving} className="px-8">
            {saving ? <Spinner className="mr-2 size-4" /> : <Save className="mr-2 size-4" />}
            Save changes
          </Button>
        </div>
      </div>
    </div>
  );
}
