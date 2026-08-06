import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { createNotification, requireRole } from "./helpers";
import { computeMatch, internshipText } from "./matching";
import { APPLICATION_STATUS } from "./schema";

/**
 * Runs the AI smart allocation engine across every candidate × open posting.
 * Writes a fresh AllocationLog for each pair (the "Recent AI Allocation Log"
 * surfaced in the Admin portal) and refreshes match scores on applications.
 */
export const runAllocationEngine = mutation({
  args: {},
  handler: async (ctx) => {
    const adminId = await requireRole(ctx, "admin");

    const candidates = await ctx.db.query("candidateProfiles").collect();
    const internships = (await ctx.db.query("internships").collect()).filter(
      (i) => i.status === "open" && i.deadline > Date.now(),
    );
    if (candidates.length === 0 || internships.length === 0) {
      throw new Error(
        "Nothing to allocate yet — seed demo data or wait for candidates and postings.",
      );
    }

    const corpus = internships.map(internshipText);
    const existingLogs = await ctx.db.query("allocationLogs").collect();
    await Promise.all(existingLogs.map((l) => ctx.db.delete(l._id)));

    // Applications map: internshipId -> status for score refresh
    const apps = await ctx.db.query("applications").collect();
    type AppStatus =
      | "applied" | "shortlisted" | "interview_requested" | "interview_confirmed"
      | "selected" | "waitlisted" | "rejected";
    const appStatusByPair = new Map<string, AppStatus>();
    for (const a of apps) {
      appStatusByPair.set(`${a.candidateId}:${a.internshipId}`, a.status as AppStatus);
    }

    const runAt = Date.now();
    let total = 0;
    let sum = 0;
    let top = 0;

    const CANDIDATE_CAP = 60; // keep a single run comfortably fast
    const slice = candidates.slice(0, CANDIDATE_CAP);

    for (const profile of slice) {
      for (const internship of internships) {
        const match = computeMatch(profile, internship, corpus);
        sum += match.score;
        total += 1;
        top = Math.max(top, match.score);

        const appliedStatus = appStatusByPair.get(`${profile.userId}:${internship._id}`);
        const status =
          appliedStatus === APPLICATION_STATUS.SELECTED
            ? "selected"
            : appliedStatus === APPLICATION_STATUS.SHORTLISTED
              ? "shortlisted"
              : appliedStatus === APPLICATION_STATUS.APPLIED ||
                  appliedStatus === APPLICATION_STATUS.INTERVIEW_REQUESTED ||
                  appliedStatus === APPLICATION_STATUS.INTERVIEW_CONFIRMED
                ? "applied"
                : match.score >= 65
                  ? "recommended"
                  : "not_recommended";

        await ctx.db.insert("allocationLogs", {
          candidateId: profile.userId,
          internshipId: internship._id,
          matchScore: match.score,
          status,
          details: match.breakdown,
          runAt,
        });

        // Refresh the score shown on the stored application, if any.
        if (appliedStatus) {
          const app = apps.find(
            (a) =>
              a.candidateId === profile.userId && a.internshipId === internship._id,
          );
          if (app) {
            await ctx.db.patch(app._id, { matchScore: match.score });
          }
        }
      }
    }

    await createNotification(
      ctx,
      adminId,
      "engine_run",
      "Allocation engine finished",
      `Scored ${total} candidate–posting pairs. Average match ${Math.round(sum / Math.max(total, 1))}%, best ${top}%.`,
    );

    return {
      ok: true,
      pairsScored: total,
      avgScore: total > 0 ? Math.round(sum / total) : 0,
      topScore: top,
      runAt,
      candidatesScored: slice.length,
    };
  },
});

export const allocationLogs = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    await requireRole(ctx, "admin");
    const rows = await ctx.db
      .query("allocationLogs")
      .withIndex("by_runAt", (q) => q.gt("runAt", 0))
      .order("desc")
      .take(args.limit ?? 200);

    return await Promise.all(
      rows.map(async (log) => {
        const candidate = await ctx.db
          .query("candidateProfiles")
          .withIndex("by_user", (q) => q.eq("userId", log.candidateId))
          .first();
        const internship = await ctx.db.get(log.internshipId);
        return {
          _id: log._id,
          candidateName: candidate?.fullName ?? "Candidate",
          internshipTitle: internship?.title ?? "Internship",
          companyName: internship?.companyName ?? "",
          sector: internship?.sector ?? "",
          matchScore: log.matchScore,
          status: log.status,
          details: log.details ?? null,
          runAt: log.runAt,
        };
      }),
    );
  },
});

export const engineStatus = query({
  args: {},
  handler: async (ctx) => {
    await requireRole(ctx, "admin");
    const rows = await ctx.db.query("allocationLogs").collect();
    if (rows.length === 0) {
      return { lastRunAt: null, pairs: 0, avgScore: 0, topScore: 0 };
    }
    const latest = rows.reduce((a, b) => (a.runAt > b.runAt ? a : b));
    return {
      lastRunAt: latest.runAt,
      pairs: rows.length,
      avgScore: Math.round(
        rows.reduce((s, r) => s + r.matchScore, 0) / rows.length,
      ),
      topScore: Math.max(...rows.map((r) => r.matchScore)),
    };
  },
});
