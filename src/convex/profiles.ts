import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireUser } from "./helpers";
import { profileCompleteness } from "./matching";

// ── Candidate profile ────────────────────────────────────────────────────────

export const getMyCandidateProfile = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUser(ctx);
    return await ctx.db
      .query("candidateProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
  },
});

export const updateCandidateProfile = mutation({
  args: {
    fullName: v.optional(v.string()),
    phone: v.optional(v.string()),
    city: v.optional(v.string()),
    education: v.optional(
      v.object({
        degree: v.optional(v.string()),
        institution: v.optional(v.string()),
        graduationYear: v.optional(v.number()),
        cgpa: v.optional(v.number()),
      }),
    ),
    skills: v.array(v.string()),
    preferredSectors: v.array(v.string()),
    preferredLocation: v.optional(v.string()),
    preferredDuration: v.optional(v.string()),
    availableFrom: v.optional(v.string()),
    bio: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const existing = await ctx.db
      .query("candidateProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    if (!existing) throw new Error("Candidate profile not found.");

    const next = {
      fullName: args.fullName,
      phone: args.phone,
      city: args.city,
      education: args.education,
      skills: args.skills,
      preferredSectors: args.preferredSectors,
      preferredLocation: args.preferredLocation,
      preferredDuration: args.preferredDuration,
      availableFrom: args.availableFrom,
      bio: args.bio,
    };

    // Keep resume-extracted skills in the pool even if the manual list changes.
    const extractedSkills = existing.extractedSkills ?? [];
    const mergedSkills = [...new Set([...args.skills, ...extractedSkills])];

    const completeness = profileCompleteness({ ...existing, ...next, skills: mergedSkills });

    await ctx.db.patch(existing._id, {
      ...next,
      skills: mergedSkills,
      profileComplete: completeness.pct,
      updatedAt: Date.now(),
    });

    if (args.fullName) {
      await ctx.db.patch(userId, { name: args.fullName });
    }
    return { ok: true, profileComplete: completeness.pct };
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireUser(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

/** Persist the parsed resume + AI-extracted skills (already confirmed client-side). */
export const saveResume = mutation({
  args: {
    storageId: v.id("_storage"),
    fileName: v.string(),
    resumeText: v.string(),
    extractedSkills: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const existing = await ctx.db
      .query("candidateProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    if (!existing) throw new Error("Candidate profile not found.");

    const merged = [...new Set([...existing.skills, ...args.extractedSkills])];
    const completeness = profileCompleteness({
      ...existing,
      resumeText: args.resumeText,
      skills: merged,
    });

    await ctx.db.patch(existing._id, {
      resumeStorageId: args.storageId,
      resumeFileName: args.fileName,
      resumeText: args.resumeText,
      extractedSkills: args.extractedSkills,
      skills: merged,
      profileComplete: completeness.pct,
      updatedAt: Date.now(),
    });
    return { ok: true, profileComplete: completeness.pct };
  },
});

/** Update only the confirmed extracted-skills list (confirmable chips). */
export const confirmExtractedSkills = mutation({
  args: { extractedSkills: v.array(v.string()) },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const existing = await ctx.db
      .query("candidateProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    if (!existing) throw new Error("Candidate profile not found.");
    const merged = [...new Set([...existing.skills, ...args.extractedSkills])];
    await ctx.db.patch(existing._id, {
      extractedSkills: args.extractedSkills,
      skills: merged,
      updatedAt: Date.now(),
    });
    return { ok: true };
  },
});

// ── Industry profile ─────────────────────────────────────────────────────────

export const getMyIndustryProfile = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUser(ctx);
    return await ctx.db
      .query("industryProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
  },
});

export const updateIndustryProfile = mutation({
  args: {
    companyName: v.string(),
    industry: v.optional(v.string()),
    location: v.optional(v.string()),
    website: v.optional(v.string()),
    about: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    if (!args.companyName.trim()) {
      throw new Error("Company name is required.");
    }
    const existing = await ctx.db
      .query("industryProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    if (!existing) throw new Error("Company profile not found.");

    await ctx.db.patch(existing._id, {
      companyName: args.companyName.trim(),
      industry: args.industry,
      location: args.location,
      website: args.website,
      about: args.about,
      updatedAt: Date.now(),
    });
    await ctx.db.patch(userId, { name: args.companyName.trim() });
    return { ok: true };
  },
});
