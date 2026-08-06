import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { createNotification, requireRole, requireUser } from "./helpers";
import { computeMatch, internshipText } from "./matching";
import { APPLICATION_STATUS } from "./schema";

export const apply = mutation({
  args: { internshipId: v.id("internships") },
  handler: async (ctx, args) => {
    const userId = await requireRole(ctx, "candidate");
    const internship = await ctx.db.get(args.internshipId);
    if (!internship) throw new Error("Internship not found.");
    if (internship.status !== "open") throw new Error("This posting is closed.");
    if (internship.deadline < Date.now()) throw new Error("Application deadline has passed.");

    const duplicate = await ctx.db
      .query("applications")
      .withIndex("by_candidate", (q) => q.eq("candidateId", userId))
      .filter((q) => q.eq(q.field("internshipId"), args.internshipId))
      .first();
    if (duplicate) throw new Error("You have already applied to this internship.");

    const profile = await ctx.db
      .query("candidateProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    if (!profile) throw new Error("Complete your profile before applying.");

    const corpus = (await ctx.db.query("internships").collect()).map(internshipText);
    const match = computeMatch(profile, internship, corpus);

    const applicationId = await ctx.db.insert("applications", {
      candidateId: userId,
      internshipId: args.internshipId,
      status: APPLICATION_STATUS.APPLIED,
      matchScore: match.score,
      appliedAt: Date.now(),
      updatedAt: Date.now(),
    });

    const recruiter = await ctx.db.get(internship.postedBy);
    if (recruiter) {
      await createNotification(
        ctx,
        internship.postedBy,
        "new_application",
        "New application received",
        `${profile.fullName ?? "A candidate"} applied to “${internship.title}” with a ${match.score}% match.`,
      );
    }

    return { ok: true, applicationId, matchScore: match.score };
  },
});

export const myApplications = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireRole(ctx, "candidate");
    const rows = await ctx.db
      .query("applications")
      .withIndex("by_candidate", (q) => q.eq("candidateId", userId))
      .order("desc")
      .take(100);

    const results = await Promise.all(
      rows.map(async (app) => {
        const internship = await ctx.db.get(app.internshipId);
        const interview = await ctx.db
          .query("interviews")
          .withIndex("by_application", (q) => q.eq("applicationId", app._id))
          .first();
        const lastMessage = await ctx.db
          .query("messages")
          .withIndex("by_application", (q) => q.eq("applicationId", app._id))
          .order("desc")
          .first();
        return {
          _id: app._id,
          internship: internship
            ? {
                _id: internship._id,
                title: internship.title,
                companyName: internship.companyName,
                sector: internship.sector,
                location: internship.location,
                stipend: internship.stipend,
                duration: internship.duration,
              }
            : null,
          status: app.status,
          matchScore: app.matchScore,
          offerAccepted: app.offerAccepted ?? null,
          appliedAt: app.appliedAt,
          updatedAt: app.updatedAt,
          interview: interview
            ? {
                _id: interview._id,
                mode: interview.mode,
                status: interview.status,
                proposedDate: interview.proposedDate ?? null,
                confirmedAt: interview.confirmedAt ?? null,
                timeSlot: interview.timeSlot ?? null,
                meetingLink: interview.meetingLink ?? null,
                notes: interview.notes ?? null,
                ratings: interview.ratings ?? null,
                hrNotes: interview.hrNotes ?? null,
                decision: interview.decision ?? null,
              }
            : null,
          lastMessage: lastMessage ? { body: lastMessage.body, createdAt: lastMessage.createdAt } : null,
        };
      }),
    );
    return results;
  },
});

/** HR actions on an application: shortlist or reject. */
export const updateApplicationStatus = mutation({
  args: {
    applicationId: v.id("applications"),
    status: v.union(
      v.literal(APPLICATION_STATUS.SHORTLISTED),
      v.literal(APPLICATION_STATUS.REJECTED),
    ),
  },
  handler: async (ctx, args) => {
    const userId = await requireRole(ctx, "industry");
    const app = await ctx.db.get(args.applicationId);
    if (!app) throw new Error("Application not found.");
    const internship = await ctx.db.get(app.internshipId);
    if (!internship || internship.postedBy !== userId) {
      throw new Error("Not allowed to manage this application.");
    }

    await ctx.db.patch(app._id, { status: args.status, updatedAt: Date.now() });

    const profile = await ctx.db
      .query("candidateProfiles")
      .withIndex("by_user", (q) => q.eq("userId", app.candidateId))
      .first();

    if (args.status === APPLICATION_STATUS.SHORTLISTED) {
      await createNotification(
        ctx,
        app.candidateId,
        "shortlist",
        "You've been shortlisted! 🎉",
        `${internship.companyName} shortlisted you for “${internship.title}”. Request an interview slot to move forward.`,
      );
    } else {
      await createNotification(
        ctx,
        app.candidateId,
        "rejected",
        "Update on your application",
        `Your application for “${internship.title}” at ${internship.companyName} was not selected this time.`,
      );
    }

    return { ok: true };
  },
});
