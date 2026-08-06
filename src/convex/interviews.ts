import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { createNotification, requireRole, requireUser } from "./helpers";
import { APPLICATION_STATUS } from "./schema";

// ── Candidate requests an interview ──────────────────────────────────────────

export const requestInterview = mutation({
  args: {
    applicationId: v.id("applications"),
    mode: v.union(v.literal("online"), v.literal("in_person"), v.literal("phone")),
    proposedDate: v.number(),
    timeSlot: v.string(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await requireRole(ctx, "candidate");
    const app = await ctx.db.get(args.applicationId);
    if (!app || app.candidateId !== userId) throw new Error("Application not found.");

    await ctx.db.patch(app._id, {
      status: APPLICATION_STATUS.INTERVIEW_REQUESTED,
      updatedAt: Date.now(),
    });

    const existing = await ctx.db
      .query("interviews")
      .withIndex("by_application", (q) => q.eq("applicationId", app._id))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        mode: args.mode,
        proposedDate: args.proposedDate,
        timeSlot: args.timeSlot,
        notes: args.notes,
        status: "pending",
      });
    } else {
      await ctx.db.insert("interviews", {
        applicationId: app._id,
        mode: args.mode,
        proposedDate: args.proposedDate,
        timeSlot: args.timeSlot,
        notes: args.notes,
        status: "pending",
        createdAt: Date.now(),
      });
    }

    const internship = await ctx.db.get(app.internshipId);
    if (internship) {
      const profile = await ctx.db
        .query("candidateProfiles")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .first();
      await createNotification(
        ctx,
        internship.postedBy,
        "interview_request",
        "Interview slot requested",
        `${profile?.fullName ?? "A candidate"} requested a ${args.mode.replace("_", " ")} interview for “${internship.title}”.`,
      );
    }
    return { ok: true };
  },
});

// ── Industry confirms / reschedules / rejects ────────────────────────────────

export const confirmInterview = mutation({
  args: {
    interviewId: v.id("interviews"),
    confirmedAt: v.number(),
    timeSlot: v.string(),
    meetingLink: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await requireRole(ctx, "industry");
    const interview = await ctx.db.get(args.interviewId);
    if (!interview) throw new Error("Interview not found.");
    const app = await ctx.db.get(interview.applicationId);
    if (!app) throw new Error("Application not found.");
    const internship = await ctx.db.get(app.internshipId);
    if (!internship || internship.postedBy !== userId) throw new Error("Not allowed.");

    await ctx.db.patch(interview._id, {
      status: "confirmed",
      confirmedAt: args.confirmedAt,
      timeSlot: args.timeSlot,
      meetingLink: args.meetingLink,
    });
    await ctx.db.patch(app._id, {
      status: APPLICATION_STATUS.INTERVIEW_CONFIRMED,
      updatedAt: Date.now(),
    });

    await createNotification(
      ctx,
      app.candidateId,
      "interview_confirmed",
      "Interview confirmed ✅",
      `Your ${interview.mode.replace("_", " ")} interview for “${internship.title}” is confirmed for ${new Date(args.confirmedAt).toLocaleDateString()} (${args.timeSlot}).`,
    );
    return { ok: true };
  },
});

export const rescheduleInterview = mutation({
  args: {
    interviewId: v.id("interviews"),
    proposedDate: v.number(),
    timeSlot: v.string(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await requireRole(ctx, "industry");
    const interview = await ctx.db.get(args.interviewId);
    if (!interview) throw new Error("Interview not found.");
    const app = await ctx.db.get(interview.applicationId);
    if (!app) throw new Error("Application not found.");
    const internship = await ctx.db.get(app.internshipId);
    if (!internship || internship.postedBy !== userId) throw new Error("Not allowed.");

    await ctx.db.patch(interview._id, {
      status: "pending",
      proposedDate: args.proposedDate,
      timeSlot: args.timeSlot,
      notes: args.notes,
    });
    await ctx.db.patch(app._id, {
      status: APPLICATION_STATUS.INTERVIEW_REQUESTED,
      updatedAt: Date.now(),
    });

    await createNotification(
      ctx,
      app.candidateId,
      "interview_rescheduled",
      "Interview rescheduled",
      `Your interview for “${internship.title}” was moved to ${new Date(args.proposedDate).toLocaleDateString()} (${args.timeSlot}). Please confirm again.`,
    );
    return { ok: true };
  },
});

export const rejectInterview = mutation({
  args: { interviewId: v.id("interviews") },
  handler: async (ctx, args) => {
    const userId = await requireRole(ctx, "industry");
    const interview = await ctx.db.get(args.interviewId);
    if (!interview) throw new Error("Interview not found.");
    const app = await ctx.db.get(interview.applicationId);
    if (!app) throw new Error("Application not found.");
    const internship = await ctx.db.get(app.internshipId);
    if (!internship || internship.postedBy !== userId) throw new Error("Not allowed.");

    await ctx.db.patch(interview._id, { status: "cancelled" });
    await ctx.db.patch(app._id, {
      status: APPLICATION_STATUS.SHORTLISTED,
      updatedAt: Date.now(),
    });
    await createNotification(
      ctx,
      app.candidateId,
      "interview_cancelled",
      "Interview slot declined",
      `The team at ${internship.companyName} declined your proposed slot for “${internship.title}”. You can request a different time.`,
    );
    return { ok: true };
  },
});

// ── Post-interview feedback & final decision ─────────────────────────────────

export const completeInterviewWithDecision = mutation({
  args: {
    interviewId: v.id("interviews"),
    ratings: v.object({
      technical: v.number(),
      communication: v.number(),
      problemSolving: v.number(),
      cultureFit: v.number(),
    }),
    hrNotes: v.optional(v.string()),
    decision: v.union(
      v.literal("selected"),
      v.literal("waitlisted"),
      v.literal("rejected"),
    ),
  },
  handler: async (ctx, args) => {
    const userId = await requireRole(ctx, "industry");
    const interview = await ctx.db.get(args.interviewId);
    if (!interview) throw new Error("Interview not found.");
    const app = await ctx.db.get(interview.applicationId);
    if (!app) throw new Error("Application not found.");
    const internship = await ctx.db.get(app.internshipId);
    if (!internship || internship.postedBy !== userId) throw new Error("Not allowed.");

    const ratings = args.ratings;
    for (const val of Object.values(ratings)) {
      if (val < 0 || val > 5) throw new Error("Ratings must be between 0 and 5.");
    }

    await ctx.db.patch(interview._id, {
      status: "completed",
      ratings,
      hrNotes: args.hrNotes,
      decision: args.decision,
      decidedAt: Date.now(),
    });

    const appStatus =
      args.decision === "selected"
        ? APPLICATION_STATUS.SELECTED
        : args.decision === "waitlisted"
          ? APPLICATION_STATUS.WAITLISTED
          : APPLICATION_STATUS.REJECTED;
    await ctx.db.patch(app._id, { status: appStatus, updatedAt: Date.now() });

    if (args.decision === "selected") {
      await createNotification(
        ctx,
        app.candidateId,
        "offer",
        "Congratulations — you're selected! 🎉",
        `${internship.companyName} has selected you for “${internship.title}”. Review your offer letter in the portal and confirm to onboard.`,
      );
    } else {
      const label = args.decision === "waitlisted" ? "waitlisted" : "not selected";
      await createNotification(
        ctx,
        app.candidateId,
        "decision",
        "Interview outcome",
        `Your interview for “${internship.title}” is complete. You were ${label}.`,
      );
    }
    return { ok: true };
  },
});

// ── Candidate accepts / declines the offer ───────────────────────────────────

export const acceptOffer = mutation({
  args: { applicationId: v.id("applications") },
  handler: async (ctx, args) => {
    const userId = await requireRole(ctx, "candidate");
    const app = await ctx.db.get(args.applicationId);
    if (!app || app.candidateId !== userId) throw new Error("Application not found.");
    if (app.status !== APPLICATION_STATUS.SELECTED) {
      throw new Error("This application has no pending offer.");
    }
    await ctx.db.patch(app._id, {
      offerAccepted: true,
      status: APPLICATION_STATUS.SELECTED,
      updatedAt: Date.now(),
    });
    const internship = await ctx.db.get(app.internshipId);
    if (internship) {
      const profile = await ctx.db
        .query("candidateProfiles")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .first();
      await createNotification(
        ctx,
        internship.postedBy,
        "offer_accepted",
        "Offer accepted 🎉",
        `${profile?.fullName ?? "A candidate"} accepted the offer for “${internship.title}”.`,
      );
    }
    return { ok: true };
  },
});

export const declineOffer = mutation({
  args: { applicationId: v.id("applications") },
  handler: async (ctx, args) => {
    const userId = await requireRole(ctx, "candidate");
    const app = await ctx.db.get(args.applicationId);
    if (!app || app.candidateId !== userId) throw new Error("Application not found.");
    await ctx.db.patch(app._id, {
      offerAccepted: false,
      status: APPLICATION_STATUS.REJECTED,
      updatedAt: Date.now(),
    });
    return { ok: true };
  },
});

// ── Queries ──────────────────────────────────────────────────────────────────

export const listMyInterviews = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireRole(ctx, "candidate");
    const apps = await ctx.db
      .query("applications")
      .withIndex("by_candidate", (q) => q.eq("candidateId", userId))
      .collect();
    const results = await Promise.all(
      apps.map(async (app) => {
        const interview = await ctx.db
          .query("interviews")
          .withIndex("by_application", (q) => q.eq("applicationId", app._id))
          .first();
        if (!interview) return null;
        const internship = await ctx.db.get(app.internshipId);
        return {
          _id: interview._id,
          applicationId: app._id,
          internshipTitle: internship?.title ?? "Internship",
          companyName: internship?.companyName ?? "",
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
        };
      }),
    );
    return results.filter((x): x is NonNullable<typeof x> => Boolean(x));
  },
});

export const listForIndustry = query({
  args: { internshipId: v.optional(v.id("internships")) },
  handler: async (ctx, args) => {
    const userId = await requireRole(ctx, "industry");
    const internships = args.internshipId
      ? [await ctx.db.get(args.internshipId)].filter((x): x is NonNullable<typeof x> => Boolean(x))
      : await ctx.db
          .query("internships")
          .withIndex("by_postedBy", (q) => q.eq("postedBy", userId))
          .collect();

    type Row = {
      _id: string;
      applicationId: string;
      internshipId: string;
      internshipTitle: string;
      candidateName: string;
      mode: string;
      status: string;
      proposedDate: number | null;
      confirmedAt: number | null;
      timeSlot: string | null;
      meetingLink: string | null;
      notes: string | null;
      decision: string | null;
      matchScore: number;
    };
    const results: Row[] = [];
    for (const internship of internships) {
      const apps = await ctx.db
        .query("applications")
        .withIndex("by_internship", (q) => q.eq("internshipId", internship._id))
        .collect();
      for (const app of apps) {
        const interview = await ctx.db
          .query("interviews")
          .withIndex("by_application", (q) => q.eq("applicationId", app._id))
          .first();
        if (!interview) continue;
        const profile = await ctx.db
          .query("candidateProfiles")
          .withIndex("by_user", (q) => q.eq("userId", app.candidateId))
          .first();
        results.push({
          _id: interview._id,
          applicationId: app._id,
          internshipId: internship._id,
          internshipTitle: internship.title,
          candidateName: profile?.fullName ?? "Candidate",
          mode: interview.mode,
          status: interview.status,
          proposedDate: interview.proposedDate ?? null,
          confirmedAt: interview.confirmedAt ?? null,
          timeSlot: interview.timeSlot ?? null,
          meetingLink: interview.meetingLink ?? null,
          notes: interview.notes ?? null,
          decision: interview.decision ?? null,
          matchScore: app.matchScore,
        });
      }
    }
    return results;
  },
});
