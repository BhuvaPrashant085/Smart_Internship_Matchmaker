import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query, MutationCtx, QueryCtx } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { Role, ROLES } from "./schema";

// ── Auth helpers ─────────────────────────────────────────────────────────────

export async function requireUser(ctx: QueryCtx | MutationCtx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) throw new Error("You must be signed in to do that.");
  return userId;
}

export async function requireRole(ctx: QueryCtx | MutationCtx, role: Role) {
  const userId = await requireUser(ctx);
  const user = await ctx.db.get(userId);
  if (!user) throw new Error("Account not found.");
  if (user.role !== role) {
    throw new Error(`This action requires the ${role} role.`);
  }
  return userId;
}

export async function getUserRole(ctx: QueryCtx | MutationCtx) {
  const userId = await requireUser(ctx);
  const user = await ctx.db.get(userId);
  return { userId, role: user?.role ?? null, user };
}

/** Admin emails are provisioned via the ADMIN_EMAILS environment variable. */
export function isAdminEmail(email: string | undefined): boolean {
  if (!email) return false;
  const list = (process.env.ADMIN_EMAILS ?? "admin@smartmatch.app")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase());
}

export async function createNotification(
  ctx: MutationCtx,
  userId: Id<"users">,
  kind: string,
  title: string,
  body: string,
) {
  await ctx.db.insert("notifications", {
    userId,
    kind,
    title,
    body,
    read: false,
    createdAt: Date.now(),
  });
}

// ── Public queries used across the app ───────────────────────────────────────

export const getRole = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    const user = await ctx.db.get(userId);
    return { role: user?.role ?? null, email: user?.email ?? null };
  },
});

export const isAdmin = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return false;
    const user = await ctx.db.get(userId);
    return user?.role === ROLES.ADMIN;
  },
});

export const currentUserEmail = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    const user = await ctx.db.get(userId);
    return user?.email ?? null;
  },
});

// Re-exported so `api.helpers.v` isn't needed; keeps imports tidy elsewhere.
export const helpersSchema = {
  roleValidator: v.union(
    v.literal(ROLES.ADMIN),
    v.literal(ROLES.CANDIDATE),
    v.literal(ROLES.INDUSTRY),
  ),
};
