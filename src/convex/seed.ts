import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { requireUser } from "./helpers";
import { computeMatch, internshipText } from "./matching";
import { APPLICATION_STATUS } from "./schema";

interface SeedInternship {
  title: string;
  sector: string;
  requiredSkills: string[];
  seats: number;
  duration: string;
  location: string;
  stipend: number;
  description: string;
}

const IT_INTERNSHIPS: SeedInternship[] = [
  { title: "Full-Stack Development Intern", sector: "IT", requiredSkills: ["React", "Node.js", "JavaScript", "TypeScript", "SQL"], seats: 4, duration: "3 months", location: "Ahmedabad", stipend: 15000, description: "Build and ship features across our React + Node platform, from API design to polished UI. You'll pair with senior engineers, write tests, and see your work reach real users." },
  { title: "Python Automation & Data Intern", sector: "IT", requiredSkills: ["Python", "SQL", "Pandas", "Docker", "Linux"], seats: 3, duration: "4 months", location: "Surat", stipend: 12000, description: "Automate internal workflows and build data pipelines. Strong Python fundamentals and curiosity about clean, testable code are essential." },
  { title: "Machine Learning Intern", sector: "IT", requiredSkills: ["Python", "Machine Learning", "Pandas", "NumPy", "Scikit-learn", "Statistics"], seats: 2, duration: "6 months", location: "Ahmedabad", stipend: 20000, description: "Work on production ML models for demand forecasting. You'll clean data, train and evaluate models, and present results to stakeholders." },
  { title: "DevOps / Cloud Intern", sector: "IT", requiredSkills: ["Linux", "Docker", "Kubernetes", "AWS", "CI/CD", "Git"], seats: 2, duration: "4 months", location: "Rajkot", stipend: 16000, description: "Help harden our deployment pipelines, monitor production systems, and automate infrastructure with Terraform and Kubernetes." },
  { title: "React Frontend Intern", sector: "IT", requiredSkills: ["React", "JavaScript", "TypeScript", "CSS", "HTML"], seats: 5, duration: "3 months", location: "Vadodara", stipend: 10000, description: "Turn design specs into accessible, responsive React components. A strong eye for detail and a portfolio you can share is a plus." },
  { title: "Cybersecurity Analyst Intern", sector: "IT", requiredSkills: ["Cybersecurity", "Networking", "Linux", "Penetration Testing", "Information Security"], seats: 2, duration: "6 months", location: "Ahmedabad", stipend: 18000, description: "Assist our security team with vulnerability assessments, monitoring, and incident response. An interest in ethical hacking and a security mindset is key." },
  { title: "Backend Engineering Intern (Java)", sector: "IT", requiredSkills: ["Java", "Spring Boot", "SQL", "REST APIs", "Microservices"], seats: 3, duration: "4 months", location: "Surat", stipend: 14000, description: "Design REST APIs and microservices on Spring Boot. You'll learn code review culture and get deep exposure to database design." },
  { title: "Data Engineering Intern", sector: "IT", requiredSkills: ["Python", "SQL", "Big Data", "Spark", "ETL", "MongoDB"], seats: 2, duration: "6 months", location: "Vadodara", stipend: 17000, description: "Build and maintain ETL pipelines that power our analytics dashboards. Exposure to Spark, MongoDB, and cloud data warehouses." },
  { title: "Mobile App Development Intern", sector: "IT", requiredSkills: ["React Native", "JavaScript", "Mobile Development", "REST APIs"], seats: 3, duration: "3 months", location: "Rajkot", stipend: 11000, description: "Develop features for our cross-platform mobile apps using React Native. Ship to the app store and iterate based on user feedback." },
  { title: "QA Automation Intern", sector: "IT", requiredSkills: ["Testing", "Jest", "Selenium", "Cypress", "JavaScript"], seats: 4, duration: "3 months", location: "Ahmedabad", stipend: 9000, description: "Own test automation for our web products. Write unit and E2E tests, and champion quality across the engineering team." },
];

const FINANCE_INTERNSHIPS: SeedInternship[] = [
  { title: "Financial Analyst Intern", sector: "Finance", requiredSkills: ["Excel", "Financial Modeling", "Financial Analysis", "Accounting", "Forecasting"], seats: 3, duration: "4 months", location: "Ahmedabad", stipend: 13000, description: "Support the investment team with financial models, company research, and valuation memos. Strong Excel and an analytical mindset are a must." },
  { title: "Equity Research Intern", sector: "Finance", requiredSkills: ["Equity Research", "Financial Modeling", "Valuation", "Excel", "Report Writing"], seats: 2, duration: "6 months", location: "Surat", stipend: 15000, description: "Research listed companies across sectors, build valuation models, and contribute to client-facing research notes." },
  { title: "Accounts & Tally Intern", sector: "Finance", requiredSkills: ["Accounting", "Tally", "Excel", "Bookkeeping", "GST"], seats: 4, duration: "3 months", location: "Rajkot", stipend: 8000, description: "Assist the accounts team with bookkeeping, GST filings, and monthly reconciliations using Tally and Excel." },
  { title: "Risk & Compliance Intern", sector: "Finance", requiredSkills: ["Risk Management", "Compliance", "KYC", "AML", "Auditing"], seats: 2, duration: "4 months", location: "Vadodara", stipend: 12000, description: "Help build risk frameworks and ensure regulatory compliance across lending products. Attention to detail is critical." },
  { title: "Investment Banking Analyst Intern", sector: "Finance", requiredSkills: ["Financial Modeling", "Valuation", "Due Diligence", "Excel", "Presentation Skills"], seats: 2, duration: "6 months", location: "Ahmedabad", stipend: 22000, description: "Support deal teams with financial modelling, due diligence, and pitch materials for M&A and fundraising transactions." },
  { title: "Internal Audit Intern", sector: "Finance", requiredSkills: ["Internal Audit", "Auditing", "Accounting", "Excel", "Report Writing"], seats: 3, duration: "3 months", location: "Surat", stipend: 10000, description: "Assist with process audits, control testing, and audit documentation across business units." },
  { title: "Treasury & Cash Management Intern", sector: "Finance", requiredSkills: ["Banking", "Financial Analysis", "Excel", "Forecasting", "Risk Management"], seats: 2, duration: "4 months", location: "Rajkot", stipend: 11000, description: "Support treasury operations — daily cash positioning, fund transfers, and short-term investment decisions." },
  { title: "Taxation Intern", sector: "Finance", requiredSkills: ["Taxation", "GST", "Accounting", "Compliance", "Excel"], seats: 3, duration: "3 months", location: "Vadodara", stipend: 9000, description: "Assist with tax returns, GST reconciliations, and compliance tracking under the guidance of our tax experts." },
  { title: "Portfolio Management Intern", sector: "Finance", requiredSkills: ["Portfolio Management", "Investment Analysis", "Valuation", "Excel", "Statistics"], seats: 2, duration: "6 months", location: "Ahmedabad", stipend: 18000, description: "Support portfolio managers with asset allocation research, performance attribution, and client reporting." },
  { title: "Payroll & HR Finance Intern", sector: "Finance", requiredSkills: ["Payroll", "Payroll Processing", "Excel", "Bookkeeping", "Compliance"], seats: 2, duration: "3 months", location: "Surat", stipend: 8500, description: "Learn payroll processing end-to-end — salary structuring, statutory deductions, and payroll audits." },
];

const HEALTHCARE_INTERNSHIPS: SeedInternship[] = [
  { title: "Clinical Research Intern", sector: "Healthcare", requiredSkills: ["Clinical Research", "Medical Terminology", "Data Analysis", "Report Writing", "Documentation"], seats: 3, duration: "6 months", location: "Ahmedabad", stipend: 14000, description: "Support clinical trial coordination, data collection, and documentation under ICH-GCP guidelines." },
  { title: "Pharmacovigilance Intern", sector: "Healthcare", requiredSkills: ["Pharmacovigilance", "Pharmacology", "Medical Terminology", "Documentation", "Data Entry"], seats: 3, duration: "4 months", location: "Surat", stipend: 12000, description: "Assist with adverse-event case processing, safety database entries, and regulatory submissions." },
  { title: "Medical Coding Intern", sector: "Healthcare", requiredSkills: ["Medical Coding", "Medical Terminology", "Attention to Detail", "Healthcare Administration"], seats: 4, duration: "3 months", location: "Rajkot", stipend: 10000, description: "Learn ICD/CPT coding for hospital billing and claims. Prior coursework in medical coding is preferred." },
  { title: "Health Informatics Intern", sector: "Healthcare", requiredSkills: ["Health Informatics", "SQL", "Data Analysis", "EHR", "Healthcare Administration"], seats: 2, duration: "6 months", location: "Vadodara", stipend: 15000, description: "Help digitize and analyze patient data flows, improve EHR workflows, and build dashboards for hospital operations." },
  { title: "Public Health Research Intern", sector: "Healthcare", requiredSkills: ["Public Health", "Epidemiology", "Biostatistics", "Research Skills", "Report Writing"], seats: 3, duration: "4 months", location: "Ahmedabad", stipend: 11000, description: "Support community health surveys, data analysis, and policy briefs with our public health research cell." },
  { title: "Laboratory Science Intern", sector: "Healthcare", requiredSkills: ["Laboratory Skills", "Biotechnology", "Quality Control", "Documentation"], seats: 2, duration: "3 months", location: "Surat", stipend: 9000, description: "Hands-on training in diagnostic lab workflows, sample handling, and quality control documentation." },
  { title: "Bioinformatics Intern", sector: "Healthcare", requiredSkills: ["Bioinformatics", "Python", "Statistics", "Data Analysis", "Genetics"], seats: 2, duration: "6 months", location: "Vadodara", stipend: 16000, description: "Analyze genomic datasets and build reproducible analysis pipelines with our computational biology team." },
  { title: "Medical Writing Intern", sector: "Healthcare", requiredSkills: ["Medical Writing", "Technical Writing", "Clinical Research", "Research Skills"], seats: 2, duration: "4 months", location: "Rajkot", stipend: 12000, description: "Draft regulatory documents, patient education material, and scientific summaries with our medical affairs team." },
  { title: "Regulatory Affairs Intern", sector: "Healthcare", requiredSkills: ["Regulatory Affairs", "Documentation", "Compliance", "Pharmacology"], seats: 2, duration: "6 months", location: "Ahmedabad", stipend: 13000, description: "Track regulatory requirements, prepare dossiers, and coordinate submissions for medical products." },
  { title: "Healthcare Operations Intern", sector: "Healthcare", requiredSkills: ["Healthcare Administration", "Operations Management", "Excel", "Customer Service", "Communication"], seats: 3, duration: "3 months", location: "Surat", stipend: 10000, description: "Optimize clinic workflows, patient scheduling, and front-office operations across our network of clinics." },
];

const OTHER_INTERNSHIPS: SeedInternship[] = [
  { title: "Digital Marketing Intern", sector: "Other", requiredSkills: ["Digital Marketing", "SEO", "Social Media Marketing", "Google Analytics", "Content Marketing"], seats: 5, duration: "3 months", location: "Ahmedabad", stipend: 8000, description: "Run campaigns across SEO, social, and email. You'll own analytics reporting and learn growth marketing end-to-end." },
  { title: "HR & Talent Acquisition Intern", sector: "Other", requiredSkills: ["Human Resources", "Recruitment", "Talent Acquisition", "Communication", "Excel"], seats: 3, duration: "4 months", location: "Surat", stipend: 9000, description: "Own the full recruitment loop — sourcing, screening, scheduling interviews, and improving our hiring experience." },
  { title: "Supply Chain Intern", sector: "Other", requiredSkills: ["Supply Chain", "Logistics", "Inventory Management", "Excel", "Data Analysis"], seats: 3, duration: "4 months", location: "Rajkot", stipend: 10000, description: "Analyze inventory movement, optimize reorder points, and support warehouse operations with data." },
  { title: "UI/UX Design Intern", sector: "Other", requiredSkills: ["UI/UX Design", "Figma", "Wireframing", "Prototyping", "User Research"], seats: 3, duration: "3 months", location: "Vadodara", stipend: 12000, description: "Design intuitive interfaces for our consumer apps. A portfolio showing user-centered thinking is essential." },
  { title: "Content Writing Intern", sector: "Other", requiredSkills: ["Content Writing", "Copywriting", "SEO", "Communication", "Written Communication"], seats: 4, duration: "3 months", location: "Ahmedabad", stipend: 7000, description: "Write crisp, engaging content for our blog, product, and social channels. Strong English fundamentals required." },
  { title: "Operations & Project Intern", sector: "Other", requiredSkills: ["Operations Management", "Project Management", "Excel", "Communication", "Problem Solving"], seats: 3, duration: "4 months", location: "Surat", stipend: 9500, description: "Support cross-functional projects — track milestones, coordinate teams, and keep operations humming." },
  { title: "Business Development Intern", sector: "Other", requiredSkills: ["Business Development", "Sales", "Negotiation", "Communication", "CRM"], seats: 3, duration: "6 months", location: "Rajkot", stipend: 11000, description: "Source and qualify enterprise leads, support proposals, and build our CRM pipeline." },
  { title: "Product Management Intern", sector: "Other", requiredSkills: ["Product Management", "Roadmapping", "User Research", "Data Analysis", "Communication"], seats: 2, duration: "6 months", location: "Vadodara", stipend: 15000, description: "Work with engineering and design to define features, write specs, and measure impact." },
  { title: "Market Research Intern", sector: "Other", requiredSkills: ["Market Research", "Data Analysis", "Excel", "Report Writing", "Analytical Skills"], seats: 3, duration: "3 months", location: "Ahmedabad", stipend: 8500, description: "Conduct competitor and consumer research, build market maps, and turn findings into recommendations." },
  { title: "Graphic Design Intern", sector: "Other", requiredSkills: ["Adobe Photoshop", "Adobe Illustrator", "Canva", "Creativity", "Brand Management"], seats: 3, duration: "3 months", location: "Surat", stipend: 7500, description: "Design social creatives, brand assets, and campaign collateral. A design portfolio is required." },
];

const ALL_INTERNSHIPS = [
  ...IT_INTERNSHIPS,
  ...FINANCE_INTERNSHIPS,
  ...HEALTHCARE_INTERNSHIPS,
  ...OTHER_INTERNSHIPS,
];

const CANDIDATES = [
  {
    name: "Priya Sharma",
    email: "priya.sharma@example.com",
    fullName: "Priya Sharma",
    phone: "+91 98765 43210",
    city: "Ahmedabad",
    degree: "B.Tech Computer Science",
    institution: "Nirma University",
    year: 2026,
    cgpa: 8.7,
    skills: ["Python", "React", "JavaScript", "Machine Learning", "Pandas", "SQL", "Docker"],
    extractedSkills: ["Python", "React", "Machine Learning", "Pandas", "Statistics", "Communication", "Problem Solving"],
    sectors: ["IT"],
    location: "Ahmedabad",
    duration: "6 months",
    bio: "Final-year CS student passionate about ML and building products that scale.",
  },
  {
    name: "Rohan Patel",
    email: "rohan.patel@example.com",
    fullName: "Rohan Patel",
    phone: "+91 98250 11223",
    city: "Surat",
    degree: "MBA Finance",
    institution: "Gujarat University",
    year: 2026,
    cgpa: 8.2,
    skills: ["Excel", "Financial Modeling", "Accounting", "Valuation", "Financial Analysis", "Report Writing"],
    extractedSkills: ["Excel", "Financial Modeling", "Financial Analysis", "Accounting", "Valuation", "Report Writing", "Analytical Skills"],
    sectors: ["Finance"],
    location: "Surat",
    duration: "4 months",
    bio: "MBA candidate focused on equity research and corporate finance.",
  },
  {
    name: "Aisha Khan",
    email: "aisha.khan@example.com",
    fullName: "Aisha Khan",
    phone: "+91 97240 55678",
    city: "Rajkot",
    degree: "B.Pharm",
    institution: "Saurashtra University",
    year: 2025,
    cgpa: 8.9,
    skills: ["Pharmacology", "Clinical Research", "Medical Terminology", "Documentation", "Pharmacovigilance"],
    extractedSkills: ["Pharmacology", "Clinical Research", "Pharmacovigilance", "Medical Terminology", "Documentation", "Attention to Detail"],
    sectors: ["Healthcare"],
    location: "Rajkot",
    duration: "4 months",
    bio: "Pharmacy graduate with a strong interest in drug safety and clinical trials.",
  },
  {
    name: "Dev Mehta",
    email: "dev.mehta@example.com",
    fullName: "Dev Mehta",
    phone: "+91 90990 77889",
    city: "Vadodara",
    degree: "BBA Marketing",
    institution: "MS University",
    year: 2026,
    cgpa: 7.9,
    skills: ["Digital Marketing", "SEO", "Content Marketing", "Google Analytics", "Social Media Marketing", "Copywriting"],
    extractedSkills: ["Digital Marketing", "SEO", "Content Marketing", "Social Media Marketing", "Copywriting", "Communication"],
    sectors: ["Other"],
    location: "Vadodara",
    duration: "3 months",
    bio: "Marketing undergraduate who loves growth experiments and writing.",
  },
];

const INDUSTRIES = [
  { name: "NexaSoft Technologies", email: "hr@nexasoft.in", industry: "IT", location: "Ahmedabad", about: "A product engineering studio building SaaS for logistics companies across India." },
  { name: "Vertex Capital Advisors", email: "careers@vertexcapital.in", industry: "Finance", location: "Surat", about: "Boutique investment advisory serving family offices and growth-stage startups." },
  { name: "CareBridge Health Systems", email: "people@carebridge.in", industry: "Healthcare", location: "Rajkot", about: "Hospital network and clinical research organization with 12 centres in Gujarat." },
  { name: "Orbit Retail & Analytics", email: "talent@orbitretail.in", industry: "Other", location: "Vadodara", about: "Omnichannel retail group with a fast-growing data and marketing team." },
];

export const seedDemoData = mutation({
  args: { force: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    await requireUser(ctx);

    const existing = await ctx.db.query("internships").collect();
    if (existing.length > 0 && !args.force) {
      return { alreadySeeded: true, internships: existing.length };
    }

    const now = Date.now();

    // Admin
    const adminEmail = "admin@smartmatch.app";
    const existingAdmin = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", adminEmail))
      .first();
    if (!existingAdmin) {
      await ctx.db.insert("users", {
        name: "Scheme Administrator",
        email: adminEmail,
        role: "admin",
        emailVerificationTime: now,
      });
    }

    // Industries
    const industryUserIds: string[] = [];
    for (const ind of INDUSTRIES) {
      const existingUser = await ctx.db
        .query("users")
        .withIndex("email", (q) => q.eq("email", ind.email))
        .first();
      const userId = existingUser?._id ?? (await ctx.db.insert("users", {
        name: ind.name,
        email: ind.email,
        role: "industry",
        emailVerificationTime: now,
      })) as any;
      industryUserIds.push(userId);

      const profileExists = await ctx.db
        .query("industryProfiles")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .first();
      if (!profileExists) {
        await ctx.db.insert("industryProfiles", {
          userId,
          companyName: ind.name,
          industry: ind.industry,
          location: ind.location,
          about: ind.about,
          updatedAt: now,
        });
      }
    }

    // Candidates
    const candidateUserIds: string[] = [];
    for (const c of CANDIDATES) {
      const existingUser = await ctx.db
        .query("users")
        .withIndex("email", (q) => q.eq("email", c.email))
        .first();
      const userId = existingUser?._id ?? (await ctx.db.insert("users", {
        name: c.name,
        email: c.email,
        role: "candidate",
        emailVerificationTime: now,
      })) as any;
      candidateUserIds.push(userId);

      const profileExists = await ctx.db
        .query("candidateProfiles")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .first();
      if (!profileExists) {
        await ctx.db.insert("candidateProfiles", {
          userId,
          fullName: c.fullName,
          phone: c.phone,
          city: c.city,
          education: {
            degree: c.degree,
            institution: c.institution,
            graduationYear: c.year,
            cgpa: c.cgpa,
          },
          skills: c.skills,
          extractedSkills: c.extractedSkills,
          preferredSectors: c.sectors,
          preferredLocation: c.location,
          preferredDuration: c.duration,
          bio: c.bio,
          resumeText: `Resume of ${c.fullName}. ${c.bio} Skills: ${[...c.skills, ...c.extractedSkills].join(", ")}. Education: ${c.degree}, ${c.institution}, ${c.year}.`,
          profileComplete: 100,
          updatedAt: now,
        });
      }
    }

    // Internships
    const internshipIds: string[] = [];
    for (let i = 0; i < ALL_INTERNSHIPS.length; i++) {
      const spec = ALL_INTERNSHIPS[i];
      const company = industryUserIds[i % industryUserIds.length];
      const companyName = INDUSTRIES[i % industryUserIds.length].name;
      const id = await ctx.db.insert("internships", {
        title: spec.title,
        sector: spec.sector,
        requiredSkills: spec.requiredSkills,
        seats: spec.seats,
        duration: spec.duration,
        location: spec.location,
        stipend: spec.stipend,
        description: spec.description,
        deadline: now + (7 + (i % 35)) * 24 * 60 * 60 * 1000,
        status: "open",
        postedBy: company as any,
        companyName,
        createdAt: now - i * 60 * 60 * 1000,
      });
      internshipIds.push(id);
    }

    // Applications with a realistic status spread (candidate 0 gets the full pipeline)
    type AppStatus =
      | "applied" | "shortlisted" | "interview_requested" | "interview_confirmed"
      | "selected" | "waitlisted" | "rejected";
    const statusSpread: Array<{ candidate: number; internship: number; status: AppStatus; offerAccepted?: boolean }> = [
      // Priya — full journey through offer & roster
      { candidate: 0, internship: 0, status: APPLICATION_STATUS.SELECTED, offerAccepted: true },
      { candidate: 0, internship: 2, status: APPLICATION_STATUS.SELECTED },
      { candidate: 0, internship: 3, status: APPLICATION_STATUS.INTERVIEW_CONFIRMED },
      { candidate: 0, internship: 8, status: APPLICATION_STATUS.INTERVIEW_REQUESTED },
      { candidate: 0, internship: 5, status: APPLICATION_STATUS.SHORTLISTED },
      { candidate: 0, internship: 1, status: APPLICATION_STATUS.APPLIED },
      { candidate: 0, internship: 9, status: APPLICATION_STATUS.APPLIED },
      { candidate: 0, internship: 4, status: APPLICATION_STATUS.REJECTED },
      // Rohan — finance pipeline
      { candidate: 1, internship: 10, status: APPLICATION_STATUS.SELECTED, offerAccepted: true },
      { candidate: 1, internship: 11, status: APPLICATION_STATUS.INTERVIEW_CONFIRMED },
      { candidate: 1, internship: 12, status: APPLICATION_STATUS.SHORTLISTED },
      { candidate: 1, internship: 14, status: APPLICATION_STATUS.APPLIED },
      { candidate: 1, internship: 15, status: APPLICATION_STATUS.APPLIED },
      // Aisha — healthcare pipeline
      { candidate: 2, internship: 20, status: APPLICATION_STATUS.SELECTED, offerAccepted: true },
      { candidate: 2, internship: 21, status: APPLICATION_STATUS.INTERVIEW_REQUESTED },
      { candidate: 2, internship: 22, status: APPLICATION_STATUS.SHORTLISTED },
      { candidate: 2, internship: 24, status: APPLICATION_STATUS.APPLIED },
      { candidate: 2, internship: 26, status: APPLICATION_STATUS.REJECTED },
      // Dev — marketing pipeline
      { candidate: 3, internship: 30, status: APPLICATION_STATUS.INTERVIEW_CONFIRMED },
      { candidate: 3, internship: 31, status: APPLICATION_STATUS.SHORTLISTED },
      { candidate: 3, internship: 34, status: APPLICATION_STATUS.APPLIED },
      { candidate: 3, internship: 36, status: APPLICATION_STATUS.APPLIED },
      { candidate: 3, internship: 37, status: APPLICATION_STATUS.APPLIED },
    ];

    const applicationIds: Record<string, string> = {};
    for (const s of statusSpread) {
      const candidateId = candidateUserIds[s.candidate];
      const internshipId = internshipIds[s.internship];
      const profile = await ctx.db
        .query("candidateProfiles")
        .withIndex("by_user", (q) => q.eq("userId", candidateId as any))
        .first();
      const internship = (await ctx.db.get(internshipId as any)) as any;
      const match = computeMatch(profile as any, internship, []);
      const appId = await ctx.db.insert("applications", {
        candidateId: candidateId as any,
        internshipId: internshipId as any,
        status: s.status,
        matchScore: match.score,
        offerAccepted: s.offerAccepted,
        appliedAt: now - (5 + s.internship % 20) * 24 * 60 * 60 * 1000,
        updatedAt: now - (2 + s.internship % 8) * 24 * 60 * 60 * 1000,
      });
      applicationIds[`${s.candidate}:${s.internship}`] = appId;
    }

    // Interviews
    const mkInterview = async (
      appId: string,
      fields: Partial<{
        mode: string; proposedDate: number; timeSlot: string; notes: string;
        status: string; confirmedAt: number; meetingLink: string;
        ratings: { technical: number; communication: number; problemSolving: number; cultureFit: number };
        hrNotes: string; decision: string; decidedAt: number;
      }>,
    ) => {
      await ctx.db.insert("interviews", {
        applicationId: appId as any,
        mode: (fields.mode as any) ?? "online",
        proposedDate: fields.proposedDate,
        timeSlot: fields.timeSlot ?? "10:00 – 11:00",
        notes: fields.notes,
        status: (fields.status as any) ?? "pending",
        confirmedAt: fields.confirmedAt,
        meetingLink: fields.meetingLink,
        ratings: fields.ratings,
        hrNotes: fields.hrNotes,
        decision: (fields.decision as any),
        decidedAt: fields.decidedAt,
        createdAt: now - 4 * 24 * 60 * 60 * 1000,
      });
    };

    // Completed interview → selected (Priya, Full-Stack)
    await mkInterview(applicationIds["0:0"], {
      mode: "online", proposedDate: now - 10 * 86400000, status: "completed",
      confirmedAt: now - 10 * 86400000, meetingLink: "https://meet.example.com/priya-fs",
      ratings: { technical: 4.5, communication: 4, problemSolving: 4.5, cultureFit: 5 },
      hrNotes: "Excellent technical depth and great communication. Strong culture fit.",
      decision: "selected", decidedAt: now - 8 * 86400000,
    });
    // Confirmed upcoming (Priya, ML)
    await mkInterview(applicationIds["0:2"], {
      mode: "online", proposedDate: now + 2 * 86400000, status: "confirmed",
      confirmedAt: now, timeSlot: "15:00 – 16:00",
      meetingLink: "https://meet.example.com/priya-ml",
    });
    // Pending request (Priya, Mobile)
    await mkInterview(applicationIds["0:3"], {
      mode: "in_person", proposedDate: now + 4 * 86400000, timeSlot: "11:00 – 12:00",
      notes: "Prefer in-person at your Rajkot office.",
    });
    // Confirmed (Rohan, Equity Research)
    await mkInterview(applicationIds["1:11"], {
      mode: "phone", proposedDate: now + 3 * 86400000, status: "confirmed",
      confirmedAt: now, timeSlot: "14:00 – 15:00",
    });
    // Pending (Aisha, PV)
    await mkInterview(applicationIds["2:21"], {
      mode: "online", proposedDate: now + 5 * 86400000, timeSlot: "12:00 – 13:00",
      notes: "Morning slots preferred.",
    });
    // Confirmed (Dev, Digital Marketing)
    await mkInterview(applicationIds["3:30"], {
      mode: "online", proposedDate: now + 1 * 86400000, status: "confirmed",
      confirmedAt: now, timeSlot: "16:00 – 17:00",
      meetingLink: "https://meet.example.com/dev-dm",
    });

    // Messages
    const thread1 = applicationIds["0:0"];
    await ctx.db.insert("messages", {
      applicationId: thread1 as any, senderId: industryUserIds[0] as any,
      body: "Hi Priya! Welcome aboard — we'll share onboarding details next week. Great to have you on the Full-Stack team.",
      createdAt: now - 7 * 86400000,
    });
    await ctx.db.insert("messages", {
      applicationId: thread1 as any, senderId: candidateUserIds[0] as any,
      body: "Thank you! I'm really excited to join. Looking forward to the onboarding call.",
      createdAt: now - 6 * 86400000,
    });

    // Notifications
    const notify = async (userId: string, kind: string, title: string, body: string) => {
      await ctx.db.insert("notifications", {
        userId: userId as any, kind, title, body, read: false,
        createdAt: now - 1 * 86400000,
      });
    };
    await notify(candidateUserIds[0], "offer", "Congratulations — you're selected! 🎉", "NexaSoft Technologies selected you for “Full-Stack Development Intern”. Confirm your offer to onboard.");
    await notify(candidateUserIds[0], "shortlist", "You've been shortlisted! 🎉", "NexaSoft Technologies shortlisted you for “Machine Learning Intern”.");
    await notify(industryUserIds[0], "new_application", "New application received", "Priya Sharma applied to “Data Engineering Intern” with an 82% match.");
    await notify(candidateUserIds[1], "shortlist", "You've been shortlisted! 🎉", "Vertex Capital Advisors shortlisted you for “Accounts & Tally Intern”.");

    // Allocation log: one run for every candidate × internship
    const existingLogs = await ctx.db.query("allocationLogs").collect();
    await Promise.all(existingLogs.map((l) => ctx.db.delete(l._id)));
    const runAt = now;
    for (const candidateId of candidateUserIds) {
      const profile = await ctx.db
        .query("candidateProfiles")
        .withIndex("by_user", (q) => q.eq("userId", candidateId as any))
        .first();
      if (!profile) continue;
      for (const internshipId of internshipIds) {
        const internship = (await ctx.db.get(internshipId as any)) as any;
        if (!internship) continue;
        const match = computeMatch(profile as any, internship, []);
        await ctx.db.insert("allocationLogs", {
          candidateId: candidateId as any,
          internshipId: internshipId as any,
          matchScore: match.score,
          status: match.score >= 65 ? "recommended" : "not_recommended",
          details: match.breakdown,
          runAt,
        });
      }
    }

    return {
      alreadySeeded: false,
      internships: ALL_INTERNSHIPS.length,
      industries: industryUserIds.length,
      candidates: candidateUserIds.length,
      applications: statusSpread.length,
    };
  },
});
