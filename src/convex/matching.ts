// ─────────────────────────────────────────────────────────────────────────────
// Smart Internship Matchmaker — AI matching engine (pure TypeScript)
//
// Faithful, self-hosted adaptation of the spec's Python pipeline:
//   Step 1  Resume text extraction   → client-side PDF parsing (pdfjs-dist),
//                                      stored as candidateProfile.resumeText
//   Step 2  Skill extraction         → extractSkills() scans text against the
//                                      local skills.json gazetteer (~200 skills)
//   Step 3  Semantic matching        → TF-IDF vectors + cosine similarity,
//                                      the self-hosted equivalent of the
//                                      sentence-transformers step
//   Step 4  Final score              → weighted formula (MATCH_WEIGHTS)
//   Step 5  Ranking                 → sort by match_score descending
//
// This module is pure (no Convex imports) so both the backend functions and
// the client UI can share it.
// ─────────────────────────────────────────────────────────────────────────────

import skills from "./data/skills.json";
import { MATCH_WEIGHTS } from "./constants";

export { skills };
export const SKILLS: string[] = skills;

export const SECTOR_WEIGHT = MATCH_WEIGHTS.sector;

const STOPWORDS = new Set([
  "the", "and", "for", "with", "you", "will", "our", "your", "this", "that",
  "are", "have", "has", "had", "was", "were", "can", "should", "would", "could",
  "from", "into", "about", "over", "under", "also", "plus", "including", "etc",
  "must", "need", "prefer", "preferred", "ability", "able", "work", "working",
  "intern", "internship", "interns", "candidate", "candidates", "role", "position",
  "responsibilities", "requirements", "requirement", "qualifications", "company",
  "good", "great", "strong", "experience", "join", "looking", "seek", "seeking",
]);

// ── Step 2: Skill extraction ────────────────────────────────────────────────

function normalize(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Scan raw text against the skills gazetteer and return canonical skill names. */
export function extractSkills(text: string, extra: string[] = []): string[] {
  const haystack = `${text}\n${extra.join("\n")}`.toLowerCase();
  const found = new Set<string>();
  for (const skill of SKILLS) {
    if (haystack.includes(skill.toLowerCase())) {
      found.add(skill);
    }
  }
  // Multi-word skills first so phrases aren't double-counted later; keep a
  // stable, sensible order.
  return [...found].sort((a, b) => {
    const diff = b.split(" ").length - a.split(" ").length;
    return diff !== 0 ? diff : a.localeCompare(b);
  });
}

// ── Step 3: Semantic matching (TF-IDF + cosine) ─────────────────────────────

function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[a-z][a-z0-9+#.\-]{1,}/g) ?? []).filter(
    (t) => t.length > 2 && !STOPWORDS.has(t),
  );
}

function buildIdf(corpus: string[]): Map<string, number> {
  const df = new Map<string, number>();
  for (const doc of corpus) {
    const seen = new Set(tokenize(doc));
    for (const term of seen) {
      df.set(term, (df.get(term) ?? 0) + 1);
    }
  }
  const n = Math.max(corpus.length, 1);
  const idf = new Map<string, number>();
  for (const [term, count] of df) {
    idf.set(term, Math.log((n + 1) / (count + 1)) + 1);
  }
  return idf;
}

function vectorize(
  text: string,
  vocab: string[],
  idf: Map<string, number>,
): Map<string, number> {
  const tf = new Map<string, number>();
  for (const term of tokenize(text)) {
    if (vocab.includes(term)) {
      tf.set(term, (tf.get(term) ?? 0) + 1);
    }
  }
  const vec = new Map<string, number>();
  const total = Math.max([...tf.values()].reduce((a, b) => a + b, 0), 1);
  for (const [term, count] of tf) {
    vec.set(term, (count / total) * (idf.get(term) ?? 1));
  }
  return vec;
}

function cosine(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (const [term, w] of a) {
    na += w * w;
    if (b.has(term)) dot += w * (b.get(term) ?? 0);
  }
  for (const [, w] of b) nb += w * w;
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

/**
 * Cosine similarity between two texts. Pass the full corpus of posting texts
 * (or any larger set of documents) so IDF weights are meaningful.
 */
export function computeSemanticScore(
  a: string,
  b: string,
  corpus: string[] = [a, b],
): number {
  const all = [a, b, ...corpus];
  const idf = buildIdf(all);
  const vocab = [...new Set(all.flatMap(tokenize))];
  if (vocab.length === 0) return 0;
  const va = vectorize(a, vocab, idf);
  const vb = vectorize(b, vocab, idf);
  return cosine(va, vb);
}

// ── Text builders ───────────────────────────────────────────────────────────

export interface CandidateProfileLike {
  bio?: string;
  skills?: string[];
  extractedSkills?: string[];
  preferredSectors?: string[];
  preferredLocation?: string;
  preferredDuration?: string;
  education?: { degree?: string; institution?: string; major?: string };
}

export interface InternshipLike {
  title: string;
  sector: string;
  description: string;
  requiredSkills?: string[];
  location: string;
  duration: string;
}

export function profileText(p: CandidateProfileLike): string {
  return [
    p.bio ?? "",
    (p.skills ?? []).join(" "),
    (p.extractedSkills ?? []).join(" "),
    (p.preferredSectors ?? []).join(" "),
    p.preferredLocation ?? "",
    p.preferredDuration ?? "",
    p.education?.degree ?? "",
    p.education?.institution ?? "",
    p.education?.major ?? "",
  ].join(" ");
}

export function internshipText(i: InternshipLike): string {
  return [
    i.title,
    i.sector,
    i.description,
    (i.requiredSkills ?? []).join(" "),
    i.location,
    i.duration,
  ].join(" ");
}

// ── Step 4: Final weighted score ────────────────────────────────────────────

export interface MatchBreakdown {
  semantic: number; // 0..1
  skills: number; // 0..1
  location: number; // 0..1
  sector: number; // 0..1
  duration: number; // 0..1
}

export function computeSkillOverlap(
  required: string[],
  candidateSkills: string[],
): number {
  if (required.length === 0) return 0;
  const set = new Set(candidateSkills.map(normalize));
  const hit = required.filter((r) => set.has(normalize(r))).length;
  return hit / required.length;
}

export function computeFinalScore(b: MatchBreakdown): number {
  const raw =
    MATCH_WEIGHTS.semantic * b.semantic +
    MATCH_WEIGHTS.skills * b.skills +
    MATCH_WEIGHTS.location * b.location +
    MATCH_WEIGHTS.sector * b.sector +
    MATCH_WEIGHTS.duration * b.duration;
  return Math.max(0, Math.min(100, Math.round(raw * 100)));
}

export interface MatchResult {
  score: number;
  breakdown: MatchBreakdown;
  matchedSkills: string[];
  missingSkills: string[];
  level: "Excellent" | "Strong" | "Good" | "Fair";
}

export function computeMatch(
  profile: CandidateProfileLike,
  internship: InternshipLike,
  corpus: string[] = [],
): MatchResult {
  const candidateSkills = [
    ...new Set([...(profile.skills ?? []), ...(profile.extractedSkills ?? [])]),
  ];
  const required = internship.requiredSkills ?? [];
  const requiredSet = new Set(required.map(normalize));
  const matchedSkills = candidateSkills.filter((s) => requiredSet.has(normalize(s)));
  const missingSkills = required.filter((r) => !requiredSet.has(normalize(r)));
  const skillOverlap = computeSkillOverlap(required, candidateSkills);

  const semantic = computeSemanticScore(
    profileText(profile),
    internshipText(internship),
    corpus,
  );

  const prefLocation = normalize(profile.preferredLocation ?? "");
  const location = prefLocation
    ? prefLocation === normalize(internship.location)
      ? 1
      : 0
    : 0.5;

  const prefSectors = (profile.preferredSectors ?? []).map(normalize);
  const sector =
    prefSectors.length > 0
      ? prefSectors.includes(normalize(internship.sector))
        ? 1
        : 0
      : 0.5;

  const prefDuration = normalize(profile.preferredDuration ?? "");
  const duration = prefDuration
    ? prefDuration === normalize(internship.duration)
      ? 1
      : 0
    : 0.5;

  const breakdown: MatchBreakdown = {
    semantic,
    skills: skillOverlap,
    location,
    sector,
    duration,
  };

  const score = computeFinalScore(breakdown);
  const level =
    score >= 80 ? "Excellent" : score >= 65 ? "Strong" : score >= 50 ? "Good" : "Fair";

  return { score, breakdown, matchedSkills, missingSkills, level };
}

// ── Profile completeness ────────────────────────────────────────────────────

export interface CompletenessItem {
  key: string;
  label: string;
  complete: boolean;
}

export function profileCompleteness(
  p: CandidateProfileLike & {
    phone?: string;
    city?: string;
    resumeStorageId?: string;
    resumeText?: string;
  },
): { pct: number; items: CompletenessItem[] } {
  const items: CompletenessItem[] = [
    {
      key: "basic",
      label: "Basic details (name, phone, city)",
      complete: Boolean(p.bio || p.phone || p.city),
    },
    {
      key: "education",
      label: "Education details",
      complete: Boolean(p.education?.degree || p.education?.institution),
    },
    {
      key: "skills",
      label: "At least 3 skills listed",
      complete: (p.skills?.length ?? 0) + (p.extractedSkills?.length ?? 0) >= 3,
    },
    {
      key: "prefs",
      label: "Sector & location preferences",
      complete: (p.preferredSectors?.length ?? 0) > 0 && Boolean(p.preferredLocation),
    },
    {
      key: "resume",
      label: "Resume uploaded & parsed",
      complete: Boolean(p.resumeText),
    },
  ];
  const pct = Math.round(
    (items.filter((i) => i.complete).length / items.length) * 100,
  );
  return { pct, items };
}
