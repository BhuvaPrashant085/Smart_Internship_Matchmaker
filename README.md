# Smart Internship Matchmaker

**PM Internship Scheme — AI Smart Allocation Engine**

An internal web app that connects students with internship openings and uses a
self-hosted AI matching pipeline to rank the best candidate–posting pairs. One
project, three portals:

| Portal    | Audience          | What you can do                                                               |
| --------- | ----------------- | ---------------------------------------------------------------------------- |
| Student   | Candidates        | Build a profile, upload a resume, browse & apply, request interviews, accept offers |
| Company   | HR / recruiters   | Post internships, review AI-ranked applicants, shortlist, manage interviews, record feedback, build the roster |
| Admin     | Scheme operators  | Run the allocation engine, view analytics, manage users & postings, export reports |

---

## Quick start

```bash
bun install          # install dependencies
bunx convex dev --once   # generate Convex types (requires the project's Convex deployment to be linked)
bun run dev          # start the dev server
```

1. Open the app and sign in with any email (a one-time code is emailed to you).
2. On the auth page, pick the **Student** tab and sign up — you'll land in the
   5-step registration wizard, then your dashboard.
3. Pick the **Company** tab to register a company and post internships.
4. Sign in as `admin@smartmatch.app` with the **Admin** tab (provisioned admin
   emails come from the `ADMIN_EMAILS` env var, default `admin@smartmatch.app`).
5. In the **Admin → Allocation engine** tab, hit **Load demo data** to seed
   40 internships, 4 companies, 4 candidates, applications, interviews, and a
   full allocation run — then press **Run allocation engine** to re-score.

> Demo data is fully local. No external job boards are integrated.

---

## How the AI matching works

The engine lives in `src/convex/matching.ts` (pure TypeScript) and mirrors the
original spec's five-step pipeline:

1. **Resume text extraction** — PDFs are parsed *in the browser* with
   `pdfjs-dist` (`src/lib/resume-parser.ts`), the self-hosted stand-in for
   pdfplumber. The raw text is stored on the candidate profile.
2. **Skill extraction** — `extractSkills()` scans the resume text (and
   candidate-entered skills) against a local gazetteer of ~200 skills
   (`src/convex/data/skills.json`, ESCO-inspired, covering IT, finance,
   healthcare, and soft skills). The candidate confirms the extracted chips.
3. **Semantic matching** — `computeSemanticScore()` converts profile and
   posting texts into TF-IDF vectors (IDF computed over the corpus of live
   postings) and returns cosine similarity, the self-hosted equivalent of the
   sentence-transformers step. No model downloads, no network calls.
4. **Final weighted score** — `computeFinalScore()` blends five signals
   (weights in `src/convex/constants.ts`):

   | Signal   | Weight |
   | -------- | ------ |
   | Semantic similarity | 40% |
   | Skill coverage      | 30% |
   | Location preference | 15% |
   | Sector preference   | 10% |
   | Duration fit        | 5%  |

   Rounded to a whole percentage and clamped to 0–100.
5. **Ranking** — postings are ranked for a candidate (AI-recommended) and
   candidates for a posting (AI-ranked applicants) by score, descending.

Scores are shown everywhere: candidate dashboard & browse cards, the
internship detail page (with the full signal breakdown), the industry
applicant table, and the admin allocation log. The **Run allocation engine**
mutation scores every candidate × open posting, writes an `allocationLogs`
row per pair, and refreshes stored application scores.

---

## Project structure

```
src/
  convex/                  # Backend (Convex): schema, functions, matching engine
    data/skills.json       #   ESCO-inspired skills gazetteer (~200 skills)
    matching.ts            #   AI engine: extraction, TF-IDF cosine, weighted score
    constants.ts           #   Sectors, locations, durations, weights, labels
    schema.ts              #   users, candidateProfiles, industryProfiles,
                           #   internships, applications, interviews,
                           #   allocationLogs, notifications, messages
    seed.ts                #   Demo-data seeding (40 internships, companies, etc.)
    onboarding.ts          #   Role claiming after sign-in (student/company/admin)
    profiles.ts internships.ts applications.ts interviews.ts
    messages.ts notifications.ts allocations.ts admin.ts helpers.ts
  pages/
    Landing.tsx            # Public landing page
    Auth.tsx               # Login/register with role tabs
    RegisterCandidate.tsx  # 5-step wizard: Basic → Education → Skills → Prefs → Resume
    RegisterIndustry.tsx   # Company registration
    candidate/             # Student portal (Overview, Browse, Applications, Interviews, Messages, Profile)
    industry/              # Company portal (Postings, Applicants, Interviews, Roster, Messages, Profile)
    admin/                 # Admin portal (Analytics, Engine, Manage, Reports)
    InternshipDetail.tsx   # Detail view with skill-gap breakdown & match signals
  components/
    portal-shell.tsx       # Sidebar layout (light for students, navy for company/admin)
    resume-uploader.tsx    # Drag-and-drop PDF upload → AI-extracted skill chips
    dialogs.tsx            # Interview request, slot confirm/reschedule, feedback, post internship
    shared.tsx star-rating.tsx role-guard.tsx
```

---

## Data model

| Table               | Purpose                                                            |
| ------------------- | ------------------------------------------------------------------ |
| `users`             | Auth user + portal `role` (candidate / industry / admin)           |
| `candidateProfiles` | Basic info, education, skills, preferences, resume text & extracted skills, completeness |
| `industryProfiles`  | Company name, sector, location, about                              |
| `internships`       | Title, sector, required skills, seats, duration, location, stipend, deadline |
| `applications`      | candidate × internship, status pipeline: applied → shortlisted → interview_requested → interview_confirmed → selected / waitlisted / rejected |
| `interviews`        | Mode, proposed/confirmed slots, meeting link, ratings, HR notes, decision |
| `allocationLogs`    | AI engine output: candidate, internship, match score, breakdown, run time |
| `notifications`     | In-app updates (shortlist, offer, interview confirmations, …)      |
| `messages`          | Candidate ↔ company threads per application                        |

---

## Notes on the original brief

The brief specified Django + DRF, spaCy, sentence-transformers, pdfplumber,
Chart.js and Docker. This workspace is a Vite + React + TypeScript + Convex
project, so each piece was mapped to an equivalent that runs here:

| Original spec      | Implemented as                                       |
| ------------------ | ---------------------------------------------------- |
| Django + DRF       | Convex functions (queries/mutations) + React client  |
| PostgreSQL/SQLite  | Convex (managed document DB)                         |
| spaCy PhraseMatcher| Gazetteer phrase matching over `data/skills.json`    |
| sentence-transformers | TF-IDF + cosine similarity (self-hosted, no models) |
| scikit-learn       | Plain TypeScript weighted scoring                     |
| pdfplumber         | Client-side `pdfjs-dist` text extraction              |
| Chart.js           | Recharts (via the shadcn chart components)            |
| Docker / Nginx     | N/A — hosted on the Freebuff/Vly platform             |

Version 1 scope is exactly the brief: match candidates to internships, with
students as the primary users. Payments/checkout are intentionally out of
scope (nothing in the scheme involves payment).
