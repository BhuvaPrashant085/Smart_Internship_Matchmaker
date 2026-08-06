import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { LOCATIONS, SECTORS } from "./constants";
import { requireRole, requireUser } from "./helpers";
import { computeMatch, internshipText, MatchResult } from "./matching";

// ── Public ───────────────────────────────────────────────────────────────────

export const featuredInternships = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query("internships")
      .withIndex("by_status", (q) => q.eq("status", "open"))
      .order("desc")
      .take(args.limit ?? 6);
    return rows.map((r) => ({
      _id: r._id,
      title: r.title,
      sector: r.sector,
      location: r.location,
      stipend: r.stipend,
      duration: r.duration,
      seats: r.seats,
      companyName: r.companyName,
      deadline: r.deadline,
    }));
  },
});

// ── Browse (candidate) ───────────────────────────────────────────────────────

export const listInternships = query({
  args: {
    search: v.optional(v.string()),
    sector: v.optional(v.string()),
    location: v.optional(v.string()),
    minStipend: v.optional(v.number()),
    onlyOpen: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);

    let rows = await ctx.db.query("internships").collect();
    if (args.onlyOpen !== false) {
      rows = rows.filter((r) => r.status === "open" && r.deadline > Date.now());
    }
    if (args.sector) rows = rows.filter((r) => r.sector === args.sector);
    if (args.location) rows = rows.filter((r) => r.location === args.location);
    if (args.minStipend != null) rows = rows.filter((r) => r.stipend >= args.minStipend!);
    if (args.search) {
      const q = args.search.toLowerCase();
      rows = rows.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.companyName.toLowerCase().includes(q) ||
          r.requiredSkills.some((s) => s.toLowerCase().includes(q)),
      );
    }

    // Corpus for IDF weights = every internship's text.
    const corpus = rows.map(internshipText);

    const candidateProfile = await ctx.db
      .query("candidateProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    const applied = await ctx.db
      .query("applications")
      .withIndex("by_candidate", (q) => q.eq("candidateId", userId))
      .collect();
    const appliedSet = new Set(applied.map((a) => a.internshipId));

    const results = rows.map((internship) => {
      const match: MatchResult | null = candidateProfile
        ? computeMatch(candidateProfile, internship, corpus)
        : null;
      return {
        _id: internship._id,
        title: internship.title,
        sector: internship.sector,
        location: internship.location,
        stipend: internship.stipend,
        duration: internship.duration,
        seats: internship.seats,
        deadline: internship.deadline,
        companyName: internship.companyName,
        description: internship.description,
        requiredSkills: internship.requiredSkills,
        matchScore: match?.score ?? null,
        matchLevel: match?.level ?? null,
        hasApplied: appliedSet.has(internship._id),
      };
    });

    return results.sort(
      (a, b) => (b.matchScore ?? -1) - (a.matchScore ?? -1),
    );
  },
});

export const getInternship = query({
  args: { id: v.id("internships") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const internship = await ctx.db.get(args.id);
    if (!internship) return null;

    const candidateProfile = await ctx.db
      .query("candidateProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    const all = await ctx.db.query("internships").collect();
    const corpus = all.map(internshipText);
    const match = candidateProfile
      ? computeMatch(candidateProfile, internship, corpus)
      : null;

    const myApp = await ctx.db
      .query("applications")
      .withIndex("by_candidate", (q) => q.eq("candidateId", userId))
      .filter((q) => q.eq(q.field("internshipId"), args.id))
      .first();

    const applicants = await ctx.db
      .query("applications")
      .withIndex("by_internship", (q) => q.eq("internshipId", args.id))
      .collect();

    return {
      ...internship,
      matchScore: match?.score ?? null,
      matchLevel: match?.level ?? null,
      matchedSkills: match?.matchedSkills ?? [],
      missingSkills: match?.missingSkills ?? [],
      breakdown: match?.breakdown ?? null,
      myApplicationId: myApp?._id ?? null,
      myApplicationStatus: myApp?.status ?? null,
      applicantCount: applicants.length,
      seatsFilled: applicants.filter(
        (a) => a.status === "selected" && a.offerAccepted !== false,
      ).length,
    };
  },
});

// ── Industry side ────────────────────────────────────────────────────────────

export const myInternships = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireRole(ctx, "industry");
    const rows = await ctx.db
      .query("internships")
      .withIndex("by_postedBy", (q) => q.eq("postedBy", userId))
      .order("desc")
      .take(100);

    const withCounts = await Promise.all(
      rows.map(async (internship) => {
        const apps = await ctx.db
          .query("applications")
          .withIndex("by_internship", (q) => q.eq("internshipId", internship._id))
          .collect();
        return {
          ...internship,
          applicantsCount: apps.length,
          selectedCount: apps.filter((a) => a.status === "selected").length,
          seatsFilled: apps.filter(
            (a) => a.status === "selected" && a.offerAccepted !== false,
          ).length,
        };
      }),
    );
    return withCounts;
  },
});

export const createInternship = mutation({
  args: {
    title: v.string(),
    sector: v.string(),
    requiredSkills: v.array(v.string()),
    seats: v.number(),
    duration: v.string(),
    location: v.string(),
    stipend: v.number(),
    description: v.string(),
    deadline: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await requireRole(ctx, "industry");
    const profile = await ctx.db
      .query("industryProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    if (!profile || !profile.companyName) {
      throw new Error("Complete your company profile before posting internships.");
    }
    if (!args.title.trim()) throw new Error("Title is required.");
    if (!SECTORS.includes(args.sector as any)) throw new Error("Pick a valid sector.");
    if (!LOCATIONS.includes(args.location as any)) throw new Error("Pick a valid location.");
    if (args.seats < 1) throw new Error("At least one seat is required.");
    if (args.stipend < 0) throw new Error("Stipend cannot be negative.");
    if (args.deadline <= Date.now()) throw new Error("Deadline must be in the future.");
    if (args.requiredSkills.length === 0) {
      throw new Error("Add at least one required skill.");
    }

    return await ctx.db.insert("internships", {
      title: args.title.trim(),
      sector: args.sector,
      requiredSkills: [...new Set(args.requiredSkills)],
      seats: args.seats,
      duration: args.duration,
      location: args.location,
      stipend: args.stipend,
      description: args.description.trim(),
      deadline: args.deadline,
      status: "open",
      postedBy: userId,
      companyName: profile.companyName,
      createdAt: Date.now(),
    });
  },
});

export const closeInternship = mutation({
  args: { id: v.id("internships") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const internship = await ctx.db.get(args.id);
    if (!internship) throw new Error("Internship not found.");
    const user = await ctx.db.get(userId);
    const isOwner = internship.postedBy === userId;
    const isAdmin = user?.role === "admin";
    if (!isOwner && !isAdmin) throw new Error("Not allowed.");
    await ctx.db.patch(args.id, { status: "closed" });
    return { ok: true };
  },
});

/** AI-ranked applicants for a posting (Step 5: rank by match_score desc). */
export const applicantsForInternship = query({
  args: { internshipId: v.id("internships") },
  handler: async (ctx, args) => {
    const userId = await requireRole(ctx, "industry");
    const internship = await ctx.db.get(args.internshipId);
    if (!internship) throw new Error("Internship not found.");
    if (internship.postedBy !== userId) throw new Error("Not your internship.");

    const apps = await ctx.db
      .query("applications")
      .withIndex("by_internship", (q) => q.eq("internshipId", args.internshipId))
      .collect();

    const rows = await Promise.all(
      apps.map(async (app) => {
        const profile = await ctx.db
          .query("candidateProfiles")
          .withIndex("by_user", (q) => q.eq("userId", app.candidateId))
          .first();
        const user = await ctx.db.get(app.candidateId);
        const interview = await ctx.db
          .query("interviews")
          .withIndex("by_application", (q) => q.eq("applicationId", app._id))
          .first();
        return {
          applicationId: app._id,
          candidateId: app.candidateId,
          candidateName: profile?.fullName ?? user?.name ?? "Unnamed candidate",
          email: user?.email ?? null,
          phone: profile?.phone ?? null,
          city: profile?.city ?? null,
          education: profile?.education ?? null,
          skills: profile?.skills ?? [],
          extractedSkills: profile?.extractedSkills ?? [],
          profileComplete: profile?.profileComplete ?? 0,
          status: app.status,
          matchScore: app.matchScore,
          appliedAt: app.appliedAt,
          interviewId: interview?._id ?? null,
          interviewStatus: interview?.status ?? null,
          offerAccepted: app.offerAccepted ?? null,
        };
      }),
    );

    return rows.sort((a, b) => b.matchScore - a.matchScore);
  },
});

/** AI-recommended internships for the signed-in candidate (Step 5: ranking). */
export const recommendedForCandidate = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const profile = await ctx.db
      .query("candidateProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    if (!profile) return [];

    const open = (await ctx.db.query("internships").collect()).filter(
      (r) => r.status === "open" && r.deadline > Date.now(),
    );
    const applied = await ctx.db
      .query("applications")
      .withIndex("by_candidate", (q) => q.eq("candidateId", userId))
      .collect();
    const appliedSet = new Set(applied.map((a) => a.internshipId));
    const corpus = open.map(internshipText);

    const scored = open
      .filter((r) => !appliedSet.has(r._id))
      .map((r) => ({ internship: r, match: computeMatch(profile, r, corpus) }))
      .sort((a, b) => b.match.score - a.match.score)
      .slice(0, args.limit ?? 6);

    return scored.map(({ internship, match }) => ({
      _id: internship._id,
      title: internship.title,
      sector: internship.sector,
      location: internship.location,
      stipend: internship.stipend,
      duration: internship.duration,
      seats: internship.seats,
      deadline: internship.deadline,
      companyName: internship.companyName,
      matchScore: match.score,
      matchLevel: match.level,
      matchedSkills: match.matchedSkills,
      missingSkills: match.missingSkills,
    }));
  },
});
