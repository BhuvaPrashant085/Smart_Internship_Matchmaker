import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { EmptyState, StatusBadge } from "@/components/shared";
import { formatDate, formatStipend } from "@/lib/format";
import { useMutation, useQuery } from "convex/react";
import { Briefcase, Settings2, Trash2, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const ROLE_LABELS: Record<string, string> = {
  candidate: "Student",
  industry: "Company",
  admin: "Admin",
  "": "Unassigned",
};

export function Manage() {
  const users = useQuery(api.admin.listUsers);
  const internships = useQuery(api.admin.exportInternships);
  const [view, setView] = useState<"users" | "internships">("users");
  const updateRole = useMutation(api.admin.updateUserRole);
  const deleteInternship = useMutation(api.admin.deleteInternship);

  if (!users || !internships) return null;

  const changeRole = async (userId: string, role: string) => {
    try {
      await updateRole({ userId: userId as any, role: role as any });
      toast.success("Role updated.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not update role.");
    }
  };

  const remove = async (id: string, title: string) => {
    try {
      await deleteInternship({ id: id as any });
      toast.success(`Deleted “${title}” and its applications.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not delete.");
    }
  };

  return (
    <div className="grid gap-5">
      <div className="inline-flex w-fit gap-1 rounded-xl border border-border/70 bg-card p-1">
        {(["users", "internships"] as const).map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={
              view === v
                ? "rounded-lg bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground"
                : "rounded-lg px-4 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
            }
          >
            {v === "users" ? "Users" : "Internships"}
          </button>
        ))}
      </div>

      {view === "users" ? (
        <div className="overflow-hidden rounded-xl border border-border/70 bg-card">
          <div className="border-b border-border/60 px-5 py-3.5">
            <h3 className="flex items-center gap-2 text-sm font-bold tracking-tight">
              <Users className="size-4 text-primary" /> All users
            </h3>
          </div>
          {users.length === 0 ? (
            <EmptyState icon={Users} title="No users yet" body="Users appear here as they sign up." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border/50 text-[11px] uppercase tracking-wide text-muted-foreground">
                    <th className="px-5 py-2.5 font-semibold">User</th>
                    <th className="hidden px-5 py-2.5 font-semibold md:table-cell">Detail</th>
                    <th className="px-5 py-2.5 font-semibold">Role</th>
                    <th className="px-5 py-2.5 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {users.map((u) => (
                    <tr key={u._id} className="transition-colors hover:bg-muted/30">
                      <td className="px-5 py-3">
                        <p className="font-semibold">{u.name ?? "Unnamed user"}</p>
                        <p className="text-xs text-muted-foreground">{u.email ?? "no email"}</p>
                      </td>
                      <td className="hidden px-5 py-3 text-xs text-muted-foreground md:table-cell">
                        {u.role === "candidate" ? `Profile ${u.profileComplete}% complete` : u.role === "industry" ? (u.companyName as string) ?? "—" : "—"}
                      </td>
                      <td className="px-5 py-3">
                        <span className="text-xs font-semibold text-muted-foreground">{ROLE_LABELS[u.role ?? ""]}</span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Select value={u.role ?? ""} onValueChange={(v) => changeRole(u._id, v)}>
                          <SelectTrigger className="h-8 w-32 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="candidate">Student</SelectItem>
                            <SelectItem value="industry">Company</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border/70 bg-card">
          <div className="border-b border-border/60 px-5 py-3.5">
            <h3 className="flex items-center gap-2 text-sm font-bold tracking-tight">
              <Briefcase className="size-4 text-primary" /> All internships
            </h3>
          </div>
          {internships.length === 0 ? (
            <EmptyState icon={Briefcase} title="No internships" body="Seed demo data or wait for companies to post." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border/50 text-[11px] uppercase tracking-wide text-muted-foreground">
                    <th className="px-5 py-2.5 font-semibold">Internship</th>
                    <th className="hidden px-5 py-2.5 font-semibold md:table-cell">Company</th>
                    <th className="hidden px-5 py-2.5 font-semibold sm:table-cell">Sector / City</th>
                    <th className="px-5 py-2.5 font-semibold">Stipend</th>
                    <th className="px-5 py-2.5 font-semibold">Applicants</th>
                    <th className="px-5 py-2.5 font-semibold">Status</th>
                    <th className="px-5 py-2.5 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {internships.map((i) => (
                    <tr key={i.title + i.company} className="transition-colors hover:bg-muted/30">
                      <td className="px-5 py-3 font-semibold">{i.title}</td>
                      <td className="hidden px-5 py-3 text-muted-foreground md:table-cell">{i.company}</td>
                      <td className="hidden px-5 py-3 text-muted-foreground sm:table-cell">{i.sector} · {i.location}</td>
                      <td className="px-5 py-3">{formatStipend(i.stipend)}</td>
                      <td className="px-5 py-3 tabular-nums">{i.applicants} ({i.selected} selected)</td>
                      <td className="px-5 py-3"><StatusBadge status={i.status} /></td>
                      <td className="px-5 py-3 text-right">
                        <Button size="sm" variant="ghost" className="h-7 text-destructive" onClick={() => remove(i.title as never, i.title)}>
                          <Trash2 className="size-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
