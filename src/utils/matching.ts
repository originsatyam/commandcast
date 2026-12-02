import type { OpportunityListing, StudentProfile } from "../types/campus";

export interface ProfileMatchResult {
  isFit: boolean;
  matchesRole: boolean;
  matchesSkills: boolean;
  matchesLocation: boolean;
  matchedSkills: string[];
  score: number;
}

const DESIGN_ROLE_RE = /\b(design|designer|ui\/ux|ui|ux|figma|interaction|visual|brand|product design)\b/i;
const ENG_ROLE_RE = /\b(engineer|developer|swe|software|frontend|front-end|backend|back-end|full[- ]?stack|platform|security|systems|oss)\b/i;
const GENERIC_ROLE_STOP_WORDS = new Set(["sr", "sr.", "senior", "junior", "jr", "lead", "principal", "staff", "intern", "product", "associate", "head", "director"]);

/**
 * Evaluates whether an opportunity matches a candidate's role, skills, and location.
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

  // 2. Skill matching (exact case-insensitive or substring match)
  const userSkills = (profile.skills || []).map((s) => s.trim().toLowerCase()).filter(Boolean);
  const matchedSkills = opp.skills.filter((oppSkill) => {
    const oppLower = oppSkill.toLowerCase();
    return userSkills.some((us) => us === oppLower || oppLower.includes(us) || us.includes(oppLower));
  });
  const matchesSkills = matchedSkills.length > 0;

  // 3. Location matching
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

  // 4. Composite fit & score
  // Prevent cross-discipline false positives (e.g., Frontend Engineer with Figma skills should NOT match Product Designer)
  const isPureEngRoleForDesignTarget =
    DESIGN_ROLE_RE.test(targetRole) && ENG_ROLE_RE.test(titleLower) && !DESIGN_ROLE_RE.test(titleLower);
  const isPureDesignRoleForEngTarget =
    ENG_ROLE_RE.test(targetRole) && DESIGN_ROLE_RE.test(titleLower) && !ENG_ROLE_RE.test(titleLower);

  const hasDomainFit =
    !isPureEngRoleForDesignTarget &&
    !isPureDesignRoleForEngTarget &&
    (matchesRole || matchedSkills.length >= 2 || (matchesSkills && DESIGN_ROLE_RE.test(targetRole) && !ENG_ROLE_RE.test(titleLower)));
  const isFit = hasDomainFit && matchesLocation;

  let score = 0;
  if (matchesRole) score += 50;
  score += Math.min(35, matchedSkills.length * 12);
  if (matchesLocation) score += 15;

  return {
    isFit,
    matchesRole,
    matchesSkills,
    matchesLocation,
    matchedSkills,
    score: Math.min(100, score)
  };
}
