import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import {
  Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { useMutation } from "convex/react";
import {
  ArrowRight, Briefcase, Building2, Loader2, Mail, ShieldCheck, UserX,
} from "lucide-react";
import { Suspense, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";

type RoleTab = "candidate" | "industry" | "admin";

const ROLE_TABS: { id: RoleTab; label: string; icon: typeof Briefcase; blurb: string }[] = [
  { id: "candidate", label: "Student", icon: Briefcase, blurb: "Find & apply to internships" },
  { id: "industry", label: "Company", icon: Building2, blurb: "Post roles & hire interns" },
  { id: "admin", label: "Admin", icon: ShieldCheck, blurb: "Run the allocation engine" },
];

const ROLE_HOME: Record<RoleTab, string> = {
  candidate: "/candidate",
  industry: "/industry",
  admin: "/admin",
};

function resolveReturnTo(returnTo: string | null, role: RoleTab): string {
  if (returnTo?.startsWith("/") && !returnTo.startsWith("//")) return returnTo;
  return ROLE_HOME[role];
}

function Auth() {
  const { isLoading: authLoading, isAuthenticated, signIn } = useAuth();
  const claimRole = useMutation(api.onboarding.claimRole);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get("returnTo");

  const [role, setRole] = useState<RoleTab>(
    searchParams.get("role") === "industry" || searchParams.get("role") === "admin"
      ? (searchParams.get("role") as RoleTab)
      : "candidate",
  );
  const [step, setStep] = useState<"signIn" | { email: string }>("signIn");
  const [otp, setOtp] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);
  const claimedRef = useRef(false);

  // After a successful sign-in, claim the selected portal role and route to the
  // correct destination (honouring ?returnTo from RequireAuth).
  useEffect(() => {
    if (!authLoading && isAuthenticated && !claimedRef.current) {
      claimedRef.current = true;
      setClaiming(true);
      void (async () => {
        try {
          const res = await claimRole({ role });
          if (!res.granted) {
            setRoleError(res.reason ?? "This role is not available for your account.");
            setClaiming(false);
            claimedRef.current = false; // allow retry with another role
            return;
          }
          // Roles are sticky: navigate to the portal matching the actual role
          // (handles a returning user who picked a different tab).
          const destRole = (res.role ?? role) as RoleTab;
          const home = resolveReturnTo(returnTo, destRole);
          navigate(home, { replace: true });
        } catch (e) {
          console.error(e);
          setRoleError("Something went wrong while setting up your portal.");
          setClaiming(false);
          claimedRef.current = false;
        }
      })();
    }
  }, [authLoading, isAuthenticated, role, claimRole, navigate, returnTo]);

  const handleEmailSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setError(null);
    setRoleError(null);
    try {
      const formData = new FormData(event.currentTarget);
      await signIn("email-otp", formData);
      setStep({ email: formData.get("email") as string });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to send the verification code. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setError(null);
    setRoleError(null);
    try {
      const formData = new FormData(event.currentTarget);
      await signIn("email-otp", formData);
      // Navigation happens in the effect above once auth is confirmed.
    } catch {
      setError("The verification code you entered is incorrect.");
      setOtp("");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setIsLoading(true);
    setError(null);
    setRoleError(null);
    try {
      await signIn("anonymous");
    } catch {
      setError("Could not sign in as guest. Please try email instead.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <div className="hero-grid pointer-events-none absolute inset-0" />
      <div className="relative w-full max-w-md">
        <Link to="/" className="mb-6 flex items-center justify-center gap-2.5">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-sm font-extrabold text-primary-foreground">
            M
          </div>
          <div className="leading-tight">
            <p className="text-sm font-bold tracking-tight">Smart Internship Matchmaker</p>
            <p className="text-[11px] text-muted-foreground">PM Internship Scheme</p>
          </div>
        </Link>

        <Card className="border-border/70 shadow-xl shadow-slate-900/5">
          {step === "signIn" ? (
            <>
              <CardHeader className="text-center">
                <CardTitle className="text-xl tracking-tight">Sign in or create an account</CardTitle>
                <CardDescription>Choose your portal, then verify your email.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-5">
                {/* Role tabs */}
                <div className="grid grid-cols-3 gap-2">
                  {ROLE_TABS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setRole(tab.id)}
                      className={cn(
                        "rounded-xl border p-2.5 text-center transition-all",
                        role === tab.id
                          ? "border-primary bg-primary/5 shadow-sm"
                          : "border-border hover:border-primary/40 hover:bg-muted/50",
                      )}
                    >
                      <tab.icon
                        className={cn(
                          "mx-auto size-4.5",
                          role === tab.id ? "text-primary" : "text-muted-foreground",
                        )}
                      />
                      <p className={cn("mt-1 text-xs font-bold", role === tab.id ? "text-primary" : "")}>
                        {tab.label}
                      </p>
                      <p className="mt-0.5 hidden text-[10px] leading-tight text-muted-foreground sm:block">
                        {tab.blurb}
                      </p>
                    </button>
                  ))}
                </div>
                {roleError && (
                  <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-[13px] text-amber-800">
                    {roleError}
                  </div>
                )}
                <form onSubmit={handleEmailSubmit} className="grid gap-3">
                  <div className="relative">
                    <Mail className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                    <Input
                      name="email"
                      placeholder="name@example.com"
                      type="email"
                      className="pl-9"
                      disabled={isLoading}
                      required
                    />
                  </div>
                  {error && <p className="text-sm text-destructive">{error}</p>}
                  <Button type="submit" disabled={isLoading} className="w-full">
                    {isLoading ? <Loader2 className="mr-2 size-4 animate-spin" /> : <ArrowRight className="mr-2 size-4" />}
                    {role === "candidate" ? "Continue as Student" : role === "industry" ? "Continue as Company" : "Continue as Admin"}
                  </Button>
                </form>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-card px-2 text-muted-foreground">or</span>
                  </div>
                </div>

                <div className="grid gap-2">
                  <Button type="button" variant="outline" disabled className="w-full">
                    <svg className="mr-2 size-4" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z" />
                    </svg>
                    Continue with Google
                    <span className="ml-1 text-[10px] text-muted-foreground">(coming soon)</span>
                  </Button>
                  <Button type="button" variant="outline" onClick={handleGuestLogin} disabled={isLoading} className="w-full">
                    <UserX className="mr-2 size-4" />
                    Continue as guest
                  </Button>
                </div>
              </CardContent>
            </>
          ) : (
            <>
              <CardHeader className="mt-4 text-center">
                <CardTitle>Check your email</CardTitle>
                <CardDescription>We sent a verification code to {step.email}</CardDescription>
              </CardHeader>
              <form onSubmit={handleOtpSubmit}>
                <CardContent className="pb-4">
                  <input type="hidden" name="email" value={step.email} />
                  <input type="hidden" name="code" value={otp} />
                  <div className="flex justify-center">
                    <InputOTP
                      value={otp}
                      onChange={setOtp}
                      maxLength={6}
                      disabled={isLoading}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && otp.length === 6 && !isLoading) {
                          const form = (e.target as HTMLElement).closest("form");
                          form?.requestSubmit();
                        }
                      }}
                    >
                      <InputOTPGroup>
                        {Array.from({ length: 6 }).map((_, index) => (
                          <InputOTPSlot key={index} index={index} />
                        ))}
                      </InputOTPGroup>
                    </InputOTP>
                  </div>
                  {error && <p className="mt-2 text-center text-sm text-destructive">{error}</p>}
                  {claiming && (
                    <p className="mt-3 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                      <Spinner className="size-4" /> Setting up your {role} portal…
                    </p>
                  )}
                  <p className="mt-4 text-center text-sm text-muted-foreground">
                    Didn't receive a code?{" "}
                    <Button variant="link" className="h-auto p-0" onClick={() => setStep("signIn")}>
                      Try again
                    </Button>
                  </p>
                </CardContent>
                <CardFooter className="flex-col gap-2">
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading || otp.length !== 6}
                  >
                    {isLoading ? (
                      <Loader2 className="mr-2 size-4 animate-spin" />
                    ) : (
                      <ArrowRight className="mr-2 size-4" />
                    )}
                    Verify & continue
                  </Button>
                </CardFooter>
              </form>
            </>
          )}
        </Card>
        <p className="mt-5 text-center text-xs leading-5 text-muted-foreground">
          Admin access is provisioned by the scheme administrator.
          <br />
          By continuing you agree to the scheme's internal usage policy.
        </p>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense>
      <Auth />
    </Suspense>
  );
}
