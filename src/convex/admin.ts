import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireRole } from "./helpers";

export const adminStats = query({
  args: {},
  handler: async (ctx) => {
    await requireRole(ctx, "admin");

    const candidates = await ctx.db.query("candidateProfiles").collect();
    const industries = await ctx.db.query("industryProfiles").collect();
    const internships = await ctx.db.query("internships").collect();
    const applications = await ctx.db.query("applications").collect();
    const interviews = await ctx.db.query("interviews").collect();
    const logs = await ctx.db.query("allocationLogs").collect();

    const openInternships = internships.filter((i) => i.status === "open");
    const byStatus: Record<string, number> = {};
    for (const a of applications) byStatus[a.status] = (byStatus[a.status] ?? 0) + 1;
    const byInterviewStatus: Record<string, number> = {};
    for (const i of interviews) {
      byInterviewStatus[i.status] = (byInterviewStatus[i.status] ?? 0) + 1;
    }

    const placements = applications.filter(
      (a) => a.status === "selected" && a.offerAccepted !== false,
    );

    const sectorDistribution: Record<string, number> = {};
    for (const i of openInternships) {
      sectorDistribution[i.sector] = (sectorDistribution[i.sector] ?? 0) + 1;
    }
    const locationDistribution: Record<string, number> = {};
    for (const i of openInternships) {
      locationDistribution[i.location] = (locationDistribution[i.location] ?? 0) + 1;
    }

    const seatsTotal = openInternships.reduce((s, i) => s + i.seats, 0);
    const seatsFilled = internships.reduce(
      (s, i) =>
        s +
        applications.filter(
          (a) => a.internshipId === i._id && a.status === "selected" && a.offerAccepted !== false,
        ).length,
      0,
    );

    return {
      candidateCount: candidates.length,
      industryCount: industries.filter((i) => i.companyName).length,
      internshipCount: internships.length,
      openInternshipCount: openInternships.length,
      applicationCount: applications.length,
      placementCount: placements.length,
      seatsTotal,
      seatsFilled,
      byStatus,
      byInterviewStatus,
      sectorDistribution,
      locationDistribution,
      avgMatchScore:
        logs.length > 0
          ? Math.round(logs.reduce((s, l) => s + l.matchScore, 0) / logs.length)
          : null,
      lastEngineRun: logs.length > 0 ? Math.max(...logs.map((l) => l.runAt)) : null,
    };
  },
});

export const listUsers = query({
  args: {},
  handler: async (ctx) => {
    await requireRole(ctx, "admin");
    const users = await ctx.db.query("users").take(300);
    type UserRow = {
      _id: string;
      name: string | null;
      email: string | null;
      role: string | null;
      createdAt: number | null;
      profileComplete?: number;
      fullName?: string | null;
      companyName?: string | null;
    };
    const rows: UserRow[] = [];
    for (const u of users) {
      const base: UserRow = {
        _id: u._id,
        name: u.name ?? null,
        email: u.email ?? null,
        role: u.role ?? null,
        createdAt: (u as any)._creationTime ?? null,
      };
      if (u.role === "candidate") {
        const p = await ctx.db
          .query("candidateProfiles")
          .withIndex("by_user", (q) => q.eq("userId", u._id))
          .first();
        rows.push({ ...base, profileComplete: p?.profileComplete ?? 0, fullName: p?.fullName ?? null });
      } else if (u.role === "industry") {
        const p = await ctx.db
          .query("industryProfiles")
          .withIndex("by_user", (q) => q.eq("userId", u._id))
          .first();
        rows.push({ ...base, companyName: p?.companyName ?? null });
      } else {
        rows.push(base);
      }
    }
    return rows;
  },
});

export const updateUserRole = mutation({
  args: {
    userId: v.id("users"),
    role: v.union(v.literal("admin"), v.literal("candidate"), v.literal("industry")),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, "admin");
    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("User not found.");

    await ctx.db.patch(args.userId, { role: args.role });

    if (args.role === "candidate") {
      const existing = await ctx.db
        .query("candidateProfiles")
        .withIndex("by_user", (q) => q.eq("userId", args.userId))
        .first();
      if (!existing) {
        await ctx.db.insert("candidateProfiles", {
          userId: args.userId,
          skills: [],
          preferredSectors: [],
          extractedSkills: [],
          profileComplete: 0,
          updatedAt: Date.now(),
        });
      }
    }
    if (args.role === "industry") {
      const existing = await ctx.db
        .query("industryProfiles")
        .withIndex("by_user", (q) => q.eq("userId", args.userId))
        .first();
      if (!existing) {
        await ctx.db.insert("industryProfiles", {
          userId: args.userId,
          companyName: "",
          updatedAt: Date.now(),
        });
      }
    }
    return { ok: true };
  },
});

export const deleteInternship = mutation({
  args: { id: v.id("internships") },
  handler: async (ctx, args) => {
    await requireRole(ctx, "admin");
    const apps = await ctx.db
      .query("applications")
      .withIndex("by_internship", (q) => q.eq("internshipId", args.id))
      .collect();
    for (const a of apps) {
      const interviews = await ctx.db
        .query("interviews")
        .withIndex("by_application", (q) => q.eq("applicationId", a._id))
        .collect();
      for (const i of interviews) await ctx.db.delete(i._id);
      await ctx.db.delete(a._id);
    }
    await ctx.db.delete(args.id);
    return { ok: true };
  },
});

// ── CSV export sources ───────────────────────────────────────────────────────

export const exportInternships = query({
  args: {},
  handler: async (ctx) => {
    await requireRole(ctx, "admin");
    const rows = await ctx.db.query("internships").order("desc").take(500);
    return await Promise.all(
      rows.map(async (i) => {
        const apps = await ctx.db
          .query("applications")
          .withIndex("by_internship", (q) => q.eq("internshipId", i._id))
          .collect();
        return {
          _id: i._id,
          title: i.title,
          company: i.companyName,
          sector: i.sector,
          location: i.location,
          stipend: i.stipend,
          duration: i.duration,
          seats: i.seats,
          deadline: i.deadline,
          status: i.status,
          applicants: apps.length,
          selected: apps.filter((a) => a.status === "selected").length,
        };
      }),
    );
  },
});
