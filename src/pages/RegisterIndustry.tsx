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
import { LOCATIONS, SECTORS } from "@/convex/constants";
import { useMutation, useQuery } from "convex/react";
import { Building2 } from "lucide-react";
import { useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { toast } from "sonner";

export default function RegisterIndustry() {
  const { isLoading, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const profile = useQuery(api.profiles.getMyIndustryProfile);
  const updateProfile = useMutation(api.profiles.updateIndustryProfile);

  const [companyName, setCompanyName] = useState("");
  const [industry, setIndustry] = useState("");
  const [location, setLocation] = useState("");
  const [website, setWebsite] = useState("");
  const [about, setAbout] = useState("");
  const [saving, setSaving] = useState(false);

  if (!isLoading && isAuthenticated && user?.role && user.role !== "industry") {
    return <Navigate to={user.role === "candidate" ? "/candidate" : "/admin"} replace />;
  }
  if (!isLoading && profile && profile.companyName) {
    return <Navigate to="/industry" replace />;
  }
  if (isLoading || profile === undefined) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <Spinner className="size-6 text-primary" />
      </main>
    );
  }

  const save = async () => {
    if (!companyName.trim()) {
      toast.error("Company name is required.");
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        companyName,
        industry: industry || undefined,
        location: location || undefined,
        website: website || undefined,
        about: about || undefined,
      });
      toast.success("Company profile saved — you can now post internships.");
      navigate("/industry", { replace: true });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border/60 bg-card/70">
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-sm font-extrabold text-primary-foreground">M</div>
            <div className="leading-tight">
              <p className="text-sm font-bold tracking-tight">Company registration</p>
              <p className="text-[11px] text-muted-foreground">Smart Internship Matchmaker</p>
            </div>
          </div>
          <Building2 className="size-5 text-muted-foreground" />
        </div>
      </header>

      <div className="mx-auto w-full max-w-2xl flex-1 px-4 py-10">
        <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-sm sm:p-8">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Register your company</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Your company profile appears on every posting and to every applicant.
            </p>
          </div>
          <div className="mt-6 grid gap-5">
            <div className="grid gap-2">
              <Label htmlFor="ri-name">Company name *</Label>
              <Input id="ri-name" placeholder="e.g. NexaSoft Technologies" value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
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
              <Label htmlFor="ri-website">Website (optional)</Label>
              <Input id="ri-website" type="url" placeholder="https://example.com" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="ri-about">About the company (optional)</Label>
              <Textarea id="ri-about" placeholder="What does your company do? What should interns expect?" value={about} onChange={(e) => setAbout(e.target.value)} />
            </div>
          </div>
          <div className="mt-8 flex justify-end">
            <Button onClick={save} disabled={saving} className="px-6">
              {saving ? <Spinner className="mr-2 size-4" /> : <Building2 className="mr-2 size-4" />}
              Save & open dashboard
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}
