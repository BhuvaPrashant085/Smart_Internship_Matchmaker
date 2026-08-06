import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { timeAgo } from "@/lib/format";
import { useMutation, useQuery } from "convex/react";
import {
  Bell,
  CheckCheck,
  ChevronsUpDown,
  LogOut,
  Menu,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";

export interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
}

const ROLE_LABEL: Record<string, string> = {
  candidate: "Student",
  industry: "Company",
  admin: "Scheme Admin",
};

export function PortalShell({
  nav,
  active,
  onNavigate,
  title,
  subtitle,
  variant = "light",
  children,
  actions,
}: {
  nav: NavItem[];
  active: string;
  onNavigate: (id: string) => void;
  title: string;
  subtitle?: string;
  variant?: "light" | "navy";
  children: ReactNode;
  actions?: ReactNode;
}) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const notifications = useQuery(api.notifications.myNotifications, { limit: 20 });
  const unread = useQuery(api.notifications.unreadCount);
  const markAllRead = useMutation(api.notifications.markAllRead);
  const [bellOpen, setBellOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setBellOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const navy = variant === "navy";
  const unreadCount = unread ?? 0;

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const sidebar = (
    <div
      className={cn(
        "flex h-full flex-col",
        navy
          ? "bg-[#0e1a2e] text-slate-300"
          : "border-r border-border/70 bg-card text-foreground",
      )}
    >
      {/* Brand */}
      <button
        onClick={() => navigate("/")}
        className={cn(
          "flex items-center gap-3 px-5 py-5 text-left",
          navy ? "hover:bg-white/5" : "hover:bg-muted/50",
        )}
      >
        <div
          className={cn(
            "flex size-9 items-center justify-center rounded-xl text-sm font-extrabold",
            navy ? "bg-indigo-400/20 text-indigo-200" : "bg-primary/10 text-primary",
          )}
        >
          M
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold tracking-tight">Matchmaker</p>
          <p className={cn("truncate text-[11px]", navy ? "text-slate-400" : "text-muted-foreground")}>
            PM Internship Scheme
          </p>
        </div>
      </button>

      <div className={cn("mx-4 h-px", navy ? "bg-white/10" : "bg-border/70")} />

      {/* Nav */}
      <ScrollArea className="flex-1 px-3 py-4">
        <nav className="flex flex-col gap-1">
          {nav.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === active;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onNavigate(item.id);
                  setMobileOpen(false);
                }}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? navy
                      ? "bg-white/10 text-white"
                      : "bg-primary/10 text-primary"
                    : navy
                      ? "text-slate-300 hover:bg-white/5 hover:text-white"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                <Icon className="size-4.5 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </ScrollArea>

      {/* User footer */}
      <div className={cn("p-3", navy ? "border-t border-white/10" : "border-t border-border/70")}>
        <div
          className={cn(
            "flex items-center gap-3 rounded-xl px-3 py-2.5",
            navy ? "bg-white/5" : "bg-muted/50",
          )}
        >
          <div
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold",
              navy ? "bg-indigo-400/25 text-indigo-100" : "bg-primary/15 text-primary",
            )}
          >
            {(user?.name ?? "U").slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user?.name ?? "You"}</p>
            <p className={cn("truncate text-[11px]", navy ? "text-slate-400" : "text-muted-foreground")}>
              {ROLE_LABEL[user?.role ?? ""] ?? "Member"}
            </p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className={cn("size-8", navy ? "text-slate-300 hover:bg-white/10" : "")}
              >
                <ChevronsUpDown className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <button
                className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-sm text-destructive hover:bg-muted"
                onClick={handleSignOut}
              >
                <LogOut className="size-4" />
                Sign out
              </button>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 shadow-xl">{sidebar}</aside>
          <button
            className="absolute left-[19rem] top-4 rounded-full bg-white p-2 text-slate-700 shadow-lg"
            onClick={() => setMobileOpen(false)}
          >
            <X className="size-5" />
          </button>
        </div>
      )}

      <div className="lg:pl-64">
        {/* Topbar */}
        <header className="sticky top-0 z-20 border-b border-border/70 bg-background/85 backdrop-blur">
          <div className="flex items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <button
              className="rounded-lg border border-border p-2 lg:hidden"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="size-5" />
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-base font-bold tracking-tight sm:text-lg">{title}</h1>
              {subtitle && (
                <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
              )}
            </div>
            {actions}
            {/* Notifications */}
            <div className="relative" ref={bellRef}>
              <Button
                variant="outline"
                size="icon"
                className="relative"
                onClick={() => setBellOpen((v) => !v)}
              >
                <Bell className="size-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex size-4.5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </Button>
              {bellOpen && (
                <div className="absolute right-0 top-12 w-[22rem] overflow-hidden rounded-xl border border-border bg-card shadow-xl">
                  <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
                    <p className="text-sm font-semibold">Notifications</p>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 gap-1 text-xs"
                      onClick={() => markAllRead()}
                    >
                      <CheckCheck className="size-3.5" />
                      Mark all read
                    </Button>
                  </div>
                  <ScrollArea className="max-h-80">
                    {(notifications ?? []).length === 0 ? (
                      <div className="px-4 py-10 text-center text-sm text-muted-foreground">
                        No notifications yet.
                      </div>
                    ) : (
                      (notifications ?? []).map((n) => (
                        <div
                          key={n._id}
                          className={cn(
                            "border-b border-border/40 px-4 py-3 last:border-b-0",
                            !n.read && "bg-primary/[0.04]",
                          )}
                        >
                          <div className="flex items-start gap-2">
                            {!n.read && (
                              <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
                            )}
                            <div className="min-w-0">
                              <p className="text-[13px] font-semibold leading-snug">{n.title}</p>
                              <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                                {n.body}
                              </p>
                              <p className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground/70">
                                {timeAgo(n.createdAt)}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </ScrollArea>
                </div>
              )}
            </div>
            <div
              className={cn(
                "hidden size-9 items-center justify-center rounded-full text-sm font-bold sm:flex",
                "bg-primary/12 text-primary",
              )}
            >
              {(user?.name ?? "U").slice(0, 1).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}

export { ROLE_LABEL };
