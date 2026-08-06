import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { Infer, v } from "convex/values";

// Portal roles — one project, three portals (Student / Company / Admin)
export const ROLES = {
  ADMIN: "admin",
  CANDIDATE: "candidate",
  INDUSTRY: "industry",
} as const;

export const roleValidator = v.union(
  v.literal(ROLES.ADMIN),
  v.literal(ROLES.CANDIDATE),
  v.literal(ROLES.INDUSTRY),
);
export type Role = Infer<typeof roleValidator>;

// Application lifecycle — mirrored on the industry side as the pipeline
// applied → shortlisted → interview_requested → interview_confirmed → decided
export const APPLICATION_STATUS = {
  APPLIED: "applied",
  SHORTLISTED: "shortlisted",
  INTERVIEW_REQUESTED: "interview_requested",
  INTERVIEW_CONFIRMED: "interview_confirmed",
  SELECTED: "selected",
  WAITLISTED: "waitlisted",
  REJECTED: "rejected",
} as const;
export const applicationStatusValidator = v.union(
  v.literal(APPLICATION_STATUS.APPLIED),
  v.literal(APPLICATION_STATUS.SHORTLISTED),
  v.literal(APPLICATION_STATUS.INTERVIEW_REQUESTED),
  v.literal(APPLICATION_STATUS.INTERVIEW_CONFIRMED),
  v.literal(APPLICATION_STATUS.SELECTED),
  v.literal(APPLICATION_STATUS.WAITLISTED),
  v.literal(APPLICATION_STATUS.REJECTED),
);

export const INTERVIEW_STATUS = {
  PENDING: "pending",
  CONFIRMED: "confirmed",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
} as const;

export const DECISION = {
  PENDING: "pending",
  SELECTED: "selected",
  WAITLISTED: "waitlisted",
  REJECTED: "rejected",
} as const;

export const MATCH_STATUS = {
  RECOMMENDED: "recommended",
  APPLIED: "applied",
  SHORTLISTED: "shortlisted",
  SELECTED: "selected",
  NOT_RECOMMENDED: "not_recommended",
} as const;

const schema = defineSchema(
  {
    // default auth tables using convex auth.
    ...authTables, // do not remove or modify

    // the users table is the default users table that is brought in by the authTables
    users: defineTable({
      name: v.optional(v.string()), // name of the user. do not remove
      image: v.optional(v.string()), // image of the user. do not remove
      email: v.optional(v.string()), // email of the user. do not remove
      emailVerificationTime: v.optional(v.number()), // email verification time. do not remove
      isAnonymous: v.optional(v.boolean()), // is the user anonymous. do not remove

      role: v.optional(roleValidator), // portal role: candidate | industry | admin
    }).index("email", ["email"]), // index for the email. do not remove or modify

    // ---------- Smart Internship Matchmaker ----------

    candidateProfiles: defineTable({
      userId: v.id("users"),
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
      resumeStorageId: v.optional(v.id("_storage")),
      resumeFileName: v.optional(v.string()),
      resumeText: v.optional(v.string()),
      // Normalized skills confirmed by the candidate (from resume extraction)
      extractedSkills: v.array(v.string()),
      // 0-100, derived from how many required fields are filled in
      profileComplete: v.number(),
      updatedAt: v.number(),
    }).index("by_user", ["userId"]),

    industryProfiles: defineTable({
      userId: v.id("users"),
      companyName: v.string(),
      industry: v.optional(v.string()),
      location: v.optional(v.string()),
      website: v.optional(v.string()),
      about: v.optional(v.string()),
      updatedAt: v.number(),
    }).index("by_user", ["userId"]),

    internships: defineTable({
      title: v.string(),
      sector: v.string(),
      requiredSkills: v.array(v.string()),
      seats: v.number(),
      duration: v.string(),
      location: v.string(),
      stipend: v.number(),
      description: v.string(),
      deadline: v.number(),
      status: v.union(v.literal("open"), v.literal("closed")),
      postedBy: v.id("users"),
      companyName: v.string(),
      createdAt: v.number(),
    }).index("by_status", ["status"]).index("by_postedBy", ["postedBy"]),

    applications: defineTable({
      candidateId: v.id("users"),
      internshipId: v.id("internships"),
      status: applicationStatusValidator,
      matchScore: v.number(),
      offerAccepted: v.optional(v.boolean()),
      appliedAt: v.number(),
      updatedAt: v.number(),
    }).index("by_candidate", ["candidateId"]).index("by_internship", ["internshipId"]),

    interviews: defineTable({
      applicationId: v.id("applications"),
      mode: v.union(v.literal("online"), v.literal("in_person"), v.literal("phone")),
      proposedDate: v.optional(v.number()),
      timeSlot: v.optional(v.string()),
      notes: v.optional(v.string()),
      status: v.union(
        v.literal("pending"),
        v.literal("confirmed"),
        v.literal("completed"),
        v.literal("cancelled"),
      ),
      confirmedAt: v.optional(v.number()),
      meetingLink: v.optional(v.string()),
      ratings: v.optional(
        v.object({
          technical: v.number(),
          communication: v.number(),
          problemSolving: v.number(),
          cultureFit: v.number(),
        }),
      ),
      hrNotes: v.optional(v.string()),
      decision: v.optional(
        v.union(
          v.literal("pending"),
          v.literal("selected"),
          v.literal("waitlisted"),
          v.literal("rejected"),
        ),
      ),
      decidedAt: v.optional(v.number()),
      createdAt: v.number(),
    }).index("by_application", ["applicationId"]),

    allocationLogs: defineTable({
      candidateId: v.id("users"),
      internshipId: v.id("internships"),
      matchScore: v.number(),
      status: v.union(
        v.literal("recommended"),
        v.literal("applied"),
        v.literal("shortlisted"),
        v.literal("selected"),
        v.literal("not_recommended"),
      ),
      details: v.optional(
        v.object({
          semantic: v.number(),
          skills: v.number(),
          location: v.number(),
          sector: v.number(),
          duration: v.number(),
        }),
      ),
      runAt: v.number(),
    }).index("by_candidate", ["candidateId"])
      .index("by_internship", ["internshipId"])
      .index("by_runAt", ["runAt"]),

    notifications: defineTable({
      userId: v.id("users"),
      kind: v.string(),
      title: v.string(),
      body: v.string(),
      read: v.boolean(),
      createdAt: v.number(),
    }).index("by_user", ["userId"]),

    messages: defineTable({
      applicationId: v.id("applications"),
      senderId: v.id("users"),
      body: v.string(),
      createdAt: v.number(),
    }).index("by_application", ["applicationId"]),
  },
  {
    schemaValidation: false,
  },
);

export default schema;
