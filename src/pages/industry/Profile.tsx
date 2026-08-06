import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { LOCATIONS, SECTORS } from "@/convex/constants";
import { useMutation, useQuery } from "convex/react";
import type { Doc } from "@/convex/_generated/dataModel";
import { Building2, Save } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function Profile() {
  const profile = useQuery(api.profiles.getMyIndustryProfile);
  if (!profile) return null;
  return <EditForm key={profile._id} profile={profile} />;
}

function EditForm({ profile }: { profile: Doc<"industryProfiles"> }) {
  const update = useMutation(api.profiles.updateIndustryProfile);

  const [companyName, setCompanyName] = useState(profile.companyName);
  const [industry, setIndustry] = useState(profile.industry ?? "");
  const [location, setLocation] = useState(profile.location ?? "");
  const [website, setWebsite] = useState(profile.website ?? "");
  const [about, setAbout] = useState(profile.about ?? "");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await update({
        companyName: companyName.trim() || profile.companyName,
        industry: industry || undefined,
        location: location || undefined,
        website: website || undefined,
        about: about || undefined,
      });
      toast.success("Company profile updated.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-xl border border-border/70 bg-card p-6 sm:p-8">
      <div className="flex items-center gap-2">
        <Building2 className="size-5 text-primary" />
        <h3 className="text-base font-bold tracking-tight">Company details</h3>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        This is how your company appears to candidates on every posting.
      </p>
      <div className="mt-6 grid gap-5">
        <div className="grid gap-2">
          <Label htmlFor="ip-name">Company name *</Label>
          <Input id="ip-name" value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label>Industry</Label>
            <Select value={industry} onValueChange={setIndustry}>
              <SelectTrigger><SelectValue placeholder="Select sector" /></SelectTrigger>
              <SelectContent>
                {SECTORS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label>HQ location</Label>
            <Select value={location} onValueChange={setLocation}>
              <SelectTrigger><SelectValue placeholder="Select city" /></SelectTrigger>
              <SelectContent>
                {LOCATIONS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="ip-website">Website</Label>
          <Input id="ip-website" type="url" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="ip-about">About the company</Label>
          <Textarea id="ip-about" value={about} onChange={(e) => setAbout(e.target.value)} />
        </div>
      </div>
      <div className="mt-8 flex justify-end">
        <Button onClick={save} disabled={saving} className="px-8">
          {saving ? <Spinner className="mr-2 size-4" /> : <Save className="mr-2 size-4" />}
          Save changes
        </Button>
      </div>
    </div>
  );
}
