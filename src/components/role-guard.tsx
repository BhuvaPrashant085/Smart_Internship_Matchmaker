import { useAuth } from "@/hooks/use-auth";
import { api } from "@/convex/_generated/api";
import { useQuery } from "convex/react";
import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";

export type PortalRole = "candidate" | "industry" | "admin";

function portalFor(role: string | null | undefined): string {
  if (role === "candidate") return "/candidate";
  if (role === "industry") return "/industry";
  if (role === "admin") return "/admin";
  return "/auth";
}

/**
 * Guards a portal route. Ensures the user has claimed the matching role and
 * completed the required profile before showing the portal.
 */
export function RoleRoute({
  role,
  children,
}: {
  role: PortalRole;
  children: ReactNode;
}) {
  const { isLoading, isAuthenticated, user } = useAuth();
  const location = useLocation();

  // Queries are called unconditionally (both are user-scoped and safe for any
  // role) so there are never conditional hook calls.
  const candidateProfile = useQuery(api.profiles.getMyCandidateProfile);
  const industryProfile = useQuery(api.profiles.getMyIndustryProfile);

  if (isLoading || candidateProfile === undefined || industryProfile === undefined) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </main>
    );
  }
  if (!isAuthenticated) return null; // RequireAuth handles the redirect

  const userRole = user?.role ?? null;
  if (!userRole) {
    return (
      <Navigate
        to={`/auth?returnTo=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  }
  if (userRole !== role) {
    return <Navigate to={portalFor(userRole)} replace />;
  }

  // Registration flow: claim the role on the auth page, then complete profile.
  if (role === "candidate" && !candidateProfile) {
    return <Navigate to="/register/candidate" replace />;
  }
  if (role === "industry" && !industryProfile) {
    return <Navigate to="/register/industry" replace />;
  }

  return <>{children}</>;
}
