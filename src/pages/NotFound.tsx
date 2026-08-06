import { Button } from "@/components/ui/button";
import { Compass } from "lucide-react";
import { Link } from "react-router";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Compass className="size-7" />
      </div>
      <p className="mt-6 text-sm font-bold uppercase tracking-[0.2em] text-primary">404</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight">This page wandered off</h1>
      <p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
        The page you're looking for doesn't exist — but the internship matchmaker is
        still here, matching students to opportunities.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link to="/">Back to home</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link to="/auth?role=candidate">Browse internships</Link>
        </Button>
      </div>
    </main>
  );
}
