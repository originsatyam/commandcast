import type { OpportunityListing, StudentProfile } from "../types/campus";

export interface ProfileMatchResult {
  isFit: boolean;
  matchesRole: boolean;
  matchesSkills: boolean;
  matchesLocation: boolean;
  matchesSeniority: boolean;
  matchedSkills: string[];
  score: number;
}

const DESIGN_ROLE_RE = /\b(design|designer|ui\/ux|ui|ux|figma|interaction|visual|brand|product design)\b/i;
const ENG_ROLE_RE = /\b(engineer|developer|swe|software|frontend|front-end|backend|back-end|full[- ]?stack|platform|security|systems|oss)\b/i;
const GENERIC_ROLE_STOP_WORDS = new Set(["sr", "sr.", "senior", "junior", "jr", "lead", "principal", "staff", "intern", "product", "associate", "head", "director"]);

const SENIOR_TITLE_RE = /\b(sr\.?|senior|lead|principal|staff|director|head|vp|manager|architect|iii|ii)\b/i;
const JUNIOR_TITLE_RE = /\b(intern|internship|junior|jr\.?|fresher|entry|associate|trainee|graduate|apprentice)\b/i;

const KNOWN_INDIAN_COMPANIES = new Set([
  "cred", "meesho", "groww", "razorpay", "swiggy", "zomato", "phonepe", "zepto",
  "fampay", "smallcase", "slice", "jupiter", "khatabook", "postman", "browserstack",
  "chargebee", "freshworks", "signoz", "zerodha", "hasura", "nykaa", "paytm",
  "ola", "urban company", "dream11", "sharechat", "cars24", "spinny", "plum", "sprinto", "atlan"
]);

/**
 * Classifies job seniority strictly from title and category.
 */
export function detectJobSeniority(opp: OpportunityListing): "junior" | "mid" | "senior" {
  if (SENIOR_TITLE_RE.test(opp.title)) {
    return "senior";
  }
  if (JUNIOR_TITLE_RE.test(opp.title) || opp.category === "Internship" || opp.category === "New Grad") {
    return "junior";
  }
  return "mid";
}

/**
 * Detects whether an opportunity is from an Indian company (not a foreign company with an India remote branch).
 */
export function isIndianCompany(opp: OpportunityListing): boolean {
  const companyLower = opp.company.toLowerCase().trim();
  if (KNOWN_INDIAN_COMPANIES.has(companyLower)) {
    return true;
  }

  const locLower = opp.location.toLowerCase();
  const isIndianCity = /\b(bengaluru|bangalore|mumbai|delhi|ncr|gurgaon|gurugram|noida|hyderabad|pune|chennai|kolkata)\b/i.test(locLower);
  const isForeignCorpHint = /\b(us|usa|united states|california|san francisco|new york|europe|uk|london|colorado|austin|texas)\b/i.test(
    `${opp.description} ${opp.remoteIndiaDetails?.proofNotes || ""} ${opp.remoteIndiaDetails?.timezoneOverlap || ""}`
  );

  if (isIndianCity && !isForeignCorpHint) {
    return true;
  }

  return false;
}

/**
 * Evaluates whether an opportunity matches a candidate's role, skills, seniority, and location.
 * Used as the single source of truth across Feed Filtering, Card "Fits you" badges, and Profile Match Counters.
 */
export function evaluateProfileMatch(
  opp: OpportunityListing,
  profile: StudentProfile
): ProfileMatchResult {
  const targetRole = (profile.targetRole || "Product Designer").trim();
  const titleLower = opp.title.toLowerCase();

  // 1. Role matching (domain-aware, never reduces "Product Designer" to "product")
  let matchesRole = false;
  if (DESIGN_ROLE_RE.test(targetRole)) {
    matchesRole = DESIGN_ROLE_RE.test(titleLower);
  } else if (ENG_ROLE_RE.test(targetRole)) {
    matchesRole = ENG_ROLE_RE.test(titleLower);
  } else {
    const meaningfulTokens = targetRole
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length > 2 && !GENERIC_ROLE_STOP_WORDS.has(t));
    matchesRole =
      meaningfulTokens.length > 0
        ? meaningfulTokens.some((token) => titleLower.includes(token))
        : titleLower.includes(targetRole.toLowerCase());
  }

  // 2. Seniority matching (CRITICAL: Freshers/Interns/Juniors must NEVER match Senior/Director/Lead roles)
  const jobSeniority = detectJobSeniority(opp);
  const candidateLevel = profile.experienceLevel || (
    profile.yearOfStudy && /1st|2nd|3rd|final/i.test(profile.yearOfStudy)
      ? "Intern / Fresher"
      : "Junior (0-2 yrs)"
  );
  const isCandidateJuniorOrFresher =
    candidateLevel === "Intern / Fresher" || candidateLevel === "Junior (0-2 yrs)";

  const matchesSeniority = isCandidateJuniorOrFresher
    ? jobSeniority !== "senior"
    : true;

  // 3. Skill matching (exact case-insensitive or substring match)
  const userSkills = (profile.skills || []).map((s) => s.trim().toLowerCase()).filter(Boolean);
  const matchedSkills = opp.skills.filter((oppSkill) => {
    const oppLower = oppSkill.toLowerCase();
    return userSkills.some((us) => us === oppLower || oppLower.includes(us) || us.includes(oppLower));
  });
  const matchesSkills = matchedSkills.length > 0;

  // 4. Location matching
  const prefLoc = (profile.preferredLocation || "Remote").trim().toLowerCase();
  let matchesLocation = true;
  if (prefLoc === "remote") {
    matchesLocation =
      opp.workplaceType === "Remote" ||
      opp.location.toLowerCase().includes("remote") ||
      opp.remoteIndiaStatus === "india-eligible" ||
      opp.remoteIndiaStatus === "worldwide-remote";
  } else if (prefLoc && prefLoc !== "all") {
    matchesLocation =
      opp.location.toLowerCase().includes(prefLoc) ||
      opp.workplaceType === "Remote";
  }

  // 5. Composite fit & score
  // Prevent cross-discipline false positives (e.g., Frontend Engineer with Figma skills should NOT match Product Designer)
  const isPureEngRoleForDesignTarget =
    DESIGN_ROLE_RE.test(targetRole) && ENG_ROLE_RE.test(titleLower) && !DESIGN_ROLE_RE.test(titleLower);
  const isPureDesignRoleForEngTarget =
    ENG_ROLE_RE.test(targetRole) && DESIGN_ROLE_RE.test(titleLower) && !ENG_ROLE_RE.test(titleLower);

  const hasDomainFit =
    !isPureEngRoleForDesignTarget &&
    !isPureDesignRoleForEngTarget &&
    (matchesRole || matchedSkills.length >= 2 || (matchesSkills && DESIGN_ROLE_RE.test(targetRole) && !ENG_ROLE_RE.test(titleLower)));

  const isFit = hasDomainFit && matchesLocation && matchesSeniority;

  let score = 0;
  if (matchesRole) score += 45;
  score += Math.min(30, matchedSkills.length * 10);
  if (matchesLocation) score += 15;
  if (matchesSeniority) score += 10;

  return {
    isFit,
    matchesRole,
    matchesSkills,
    matchesLocation,
    matchesSeniority,
    matchedSkills,
    score: Math.min(100, score)
  };
}
