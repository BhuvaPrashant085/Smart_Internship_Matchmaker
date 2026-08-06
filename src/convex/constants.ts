// Shared domain constants for the Smart Internship Matchmaker.
// Pure module — safe to import from both Convex functions and the client UI.

export const SECTORS = ["IT", "Finance", "Healthcare", "Other"] as const;

export const LOCATIONS = ["Ahmedabad", "Surat", "Rajkot", "Vadodara"] as const;

export const DURATIONS = ["2 months", "3 months", "4 months", "6 months"] as const;

export const INTERVIEW_MODES = [
  { value: "online", label: "Online" },
  { value: "in_person", label: "In-person" },
  { value: "phone", label: "Phone" },
] as const;

export const TIME_SLOTS = [
  "09:00 – 10:00",
  "10:00 – 11:00",
  "11:00 – 12:00",
  "12:00 – 13:00",
  "14:00 – 15:00",
  "15:00 – 16:00",
  "16:00 – 17:00",
  "17:00 – 18:00",
] as const;

// The weighted formula used by the AI engine to produce the final match
// percentage. Documented in README.md under "How the AI matching works".
export const MATCH_WEIGHTS = {
  semantic: 0.4, // TF-IDF cosine similarity between profile & posting text
  skills: 0.3, // fraction of required skills present in the candidate profile
  location: 0.15, // candidate preferred location vs posting location
  sector: 0.1, // candidate preferred sector vs posting sector
  duration: 0.05, // candidate preferred duration vs posting duration
} as const;

export const APPLICATION_STATUS_LABELS: Record<string, string> = {
  applied: "Applied",
  shortlisted: "Shortlisted",
  interview_requested: "Interview requested",
  interview_confirmed: "Interview confirmed",
  selected: "Selected",
  waitlisted: "Waitlisted",
  rejected: "Rejected",
};

export const INTERVIEW_STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const DECISION_LABELS: Record<string, string> = {
  pending: "Awaiting decision",
  selected: "Selected & onboarding",
  waitlisted: "Waitlisted",
  rejected: "Rejected",
};

export const RATING_DIMENSIONS = [
  { key: "technical", label: "Technical" },
  { key: "communication", label: "Communication" },
  { key: "problemSolving", label: "Problem-solving" },
  { key: "cultureFit", label: "Culture fit" },
] as const;

export type RatingDimension = (typeof RATING_DIMENSIONS)[number]["key"];
