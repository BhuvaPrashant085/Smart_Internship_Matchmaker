import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { ROLES, Role } from "./schema";
import { getAuthUserId } from "@convex-dev/auth/server";
import { isAdminEmail } from "./helpers";

/**
 * Called right after a user signs in. Grants the portal role chosen on the
 * auth page (Student / Company / Admin) on first use, and creates the stub
 * profile record the registration flow completes.
 */
export const claimRole = mutation({
  args: {
    role: v.union(
      v.literal(ROLES.CANDIDATE),
      v.literal(ROLES.INDUSTRY),
      v.literal(ROLES.ADMIN),
    ),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return { granted: false, reason: "Sign-in required." };
    }
    const user = await ctx.db.get(userId);
    if (!user) {
      return { granted: false, reason: "Account not found." };
    }

    const role = args.role as Role;

    // Admin access is provisioned by the scheme administrator (ADMIN_EMAILS).
    if (role === ROLES.ADMIN && !isAdminEmail(user.email ?? undefined)) {
      return {
        granted: false,
        role: null,
        reason: "This email is not provisioned as a scheme administrator.",
      };
    }

    // Role is sticky once claimed.
    if (user.role && user.role !== role) {
      return {
        granted: true,
        role: user.role,
        reason: "Role already claimed.",
      };
    }

    if (!user.role) {
      await ctx.db.patch(userId, { role });
    }

    let profileExists = false;
    if (role === ROLES.CANDIDATE) {
      const existing = await ctx.db
        .query("candidateProfiles")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .first();
      if (!existing) {
        await ctx.db.insert("candidateProfiles", {
          userId,
          skills: [],
          preferredSectors: [],
          extractedSkills: [],
          profileComplete: 0,
          updatedAt: Date.now(),
        });
      } else {
        profileExists = true;
      }
    }
    if (role === ROLES.INDUSTRY) {
      const existing = await ctx.db
        .query("industryProfiles")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .first();
      if (!existing) {
        await ctx.db.insert("industryProfiles", {
          userId,
          companyName: "",
          updatedAt: Date.now(),
        });
      } else {
        profileExists = true;
      }
    }

    return { granted: true, role, profileExists };
  },
});
