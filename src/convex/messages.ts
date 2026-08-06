import { v } from "convex/values";
import { mutation, query, QueryCtx } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { createNotification, requireRole, requireUser } from "./helpers";

/** Both the candidate and the posting company can participate in a thread. */
async function assertParticipant(
  ctx: QueryCtx,
  userId: Id<"users">,
  applicationId: Id<"applications">,
) {
  const app = await ctx.db.get(applicationId);
  if (!app) throw new Error("Application not found.");
  if (app.candidateId === userId) return { app, isCandidate: true };
  const internship = await ctx.db.get(app.internshipId);
  if (internship && internship.postedBy === userId) return { app, isCandidate: false };
  throw new Error("Not a participant in this thread.");
}

export const sendMessage = mutation({
  args: {
    applicationId: v.id("applications"),
    body: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    if (!args.body.trim()) throw new Error("Message cannot be empty.");
    const { app, isCandidate } = await assertParticipant(ctx, userId, args.applicationId);

    await ctx.db.insert("messages", {
      applicationId: args.applicationId,
      senderId: userId,
      body: args.body.trim(),
      createdAt: Date.now(),
    });

    const internship = await ctx.db.get(app.internshipId);
    const other = isCandidate ? internship?.postedBy : app.candidateId;
    if (other) {
      const sender = await ctx.db.get(userId);
      await createNotification(
        ctx,
        other,
        "message",
        isCandidate ? "New message from a candidate" : "New message from the company",
        (sender?.name ?? "Someone") + ": " + args.body.slice(0, 90),
      );
    }
    return { ok: true };
  },
});

/** Threads visible to an industry user: one per application on their postings. */
export const industryThreads = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireRole(ctx, "industry");
    const internships = await ctx.db
      .query("internships")
      .withIndex("by_postedBy", (q) => q.eq("postedBy", userId))
      .collect();
    type Thread = {
      _id: string;
      internshipId: string;
      internshipTitle: string;
      companyName: string;
      candidateName: string;
      candidateId: string;
      status: string;
      lastMessage: { body: string; createdAt: number } | null;
    };
    const results: Thread[] = [];
    for (const internship of internships) {
      const apps = await ctx.db
        .query("applications")
        .withIndex("by_internship", (q) => q.eq("internshipId", internship._id))
        .collect();
      for (const app of apps) {
        const profile = await ctx.db
          .query("candidateProfiles")
          .withIndex("by_user", (q) => q.eq("userId", app.candidateId))
          .first();
        const lastMessage = await ctx.db
          .query("messages")
          .withIndex("by_application", (q) => q.eq("applicationId", app._id))
          .order("desc")
          .first();
        results.push({
          _id: app._id,
          internshipId: internship._id,
          internshipTitle: internship.title,
          companyName: internship.companyName,
          candidateName: profile?.fullName ?? "Candidate",
          candidateId: app.candidateId,
          status: app.status,
          lastMessage: lastMessage
            ? { body: lastMessage.body, createdAt: lastMessage.createdAt }
            : null,
        });
      }
    }
    return results.sort(
      (a, b) => (b.lastMessage?.createdAt ?? 0) - (a.lastMessage?.createdAt ?? 0),
    );
  },
});

export const listMessages = query({
  args: { applicationId: v.id("applications") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    await assertParticipant(ctx, userId, args.applicationId);
    const rows = await ctx.db
      .query("messages")
      .withIndex("by_application", (q) => q.eq("applicationId", args.applicationId))
      .order("asc")
      .collect();
    return await Promise.all(
      rows.map(async (m) => {
        const sender = await ctx.db.get(m.senderId);
        return {
          _id: m._id,
          body: m.body,
          createdAt: m.createdAt,
          senderId: m.senderId,
          senderName: sender?.name ?? "User",
          mine: m.senderId === userId,
        };
      }),
    );
  },
});
