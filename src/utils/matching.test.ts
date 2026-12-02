import { describe, it, expect } from "vitest";
import { evaluateProfileMatch } from "./matching";
import type { OpportunityListing, StudentProfile } from "../types/campus";

const baseProfile: StudentProfile = {
  name: "Satyam Manik",
  targetRole: "Product Designer",
  preferredLocation: "Remote",
  skills: ["Figma", "Design Systems", "UI/UX Design", "Prototyping"],
  college: "NID",
  degree: "B.Des",
  branch: "Interaction Design",
  yearOfStudy: "3rd Year",
  graduationBatch: "2027",
  cgpa: 8.8
};

const makeOpp = (overrides: Partial<OpportunityListing>): OpportunityListing => ({
  id: "opp-1",
  title: "Product Designer",
  company: "Acme",
  logoLetter: "AC",
  logoBg: "#E7EDFC",
  location: "India (Remote)",
  workplaceType: "Remote",
  category: "Internship",
  stipend: "₹1,00,000 / month",
  degreesEligible: ["Open to All Talents"],
  yearsEligible: ["Early Career"],
  batchesEligible: ["2027"],
  allowedBranches: ["Design"],
  skills: ["Figma", "Design Systems"],
  deadline: "2026-12-25T23:59:59Z",
  verifiedDate: "2026-12-02T09:00:00Z",
  verifiedBy: "TinyFish",
  directApplyUrl: "https://jobs.lever.co/acme/12345678-1234-1234-1234-123456789012",
  sourcePlatform: "Lever ATS",
  description: "Design product interfaces.",
  eligibilityHighlights: ["Remote India"],
  selectionStages: ["Portfolio Review"],
  trustScore: 99,
  ...overrides
});

describe("Unified Profile Matching Engine", () => {
  it("matches a Remote Product Designer role for a Remote Product Designer profile", () => {
    const opp = makeOpp({ title: "Product Designer", workplaceType: "Remote" });
    const res = evaluateProfileMatch(opp, baseProfile);
    expect(res.isFit).toBe(true);
    expect(res.matchesRole).toBe(true);
    expect(res.matchesLocation).toBe(true);
  });

  it("does NOT falsely match a Remote Software Engineer role for a Product Designer profile", () => {
    const opp = makeOpp({
      title: "Software Engineer - India",
      workplaceType: "Remote",
      skills: ["TypeScript", "React", "Go"]
    });
    const res = evaluateProfileMatch(opp, baseProfile);
    expect(res.isFit).toBe(false);
    expect(res.matchesRole).toBe(false);
  });

  it("does NOT falsely match a Product Manager role via 'product' prefix for Product Designer", () => {
    const opp = makeOpp({
      title: "Product Manager",
      workplaceType: "Remote",
      skills: ["Roadmapping", "SQL", "Analytics"]
    });
    const res = evaluateProfileMatch(opp, baseProfile);
    expect(res.isFit).toBe(false);
    expect(res.matchesRole).toBe(false);
  });

  it("enforces Remote location preference when preferredLocation is Remote", () => {
    const opp = makeOpp({
      title: "Product Designer",
      workplaceType: "In-Office",
      location: "San Francisco, CA",
      remoteIndiaStatus: undefined
    });
    const res = evaluateProfileMatch(opp, baseProfile);
    expect(res.matchesLocation).toBe(false);
    expect(res.isFit).toBe(false);
  });

  it("does NOT falsely match a Frontend Engineer with Figma/UI skills for a Product Designer profile", () => {
    const opp = makeOpp({
      title: "Frontend Engineer (India/Remote)",
      workplaceType: "Remote",
      skills: ["React", "TypeScript", "Figma", "UI/UX Design"]
    });
    const res = evaluateProfileMatch(opp, baseProfile);
    expect(res.isFit).toBe(false);
    expect(res.matchesRole).toBe(false);
  });

  it("matches Frontend Engineer for a Software Engineer profile", () => {
    const engProfile: StudentProfile = {
      ...baseProfile,
      targetRole: "Software Engineer",
      skills: ["TypeScript", "React", "Node.js"]
    };
    const opp = makeOpp({
      title: "Frontend Engineer (India/Remote)",
      workplaceType: "Remote",
      skills: ["React", "TypeScript"]
    });
    const res = evaluateProfileMatch(opp, engProfile);
    expect(res.isFit).toBe(true);
    expect(res.matchesRole).toBe(true);
  });

  it("NEVER matches Senior, Lead, or Director roles for an Intern / Fresher profile", () => {
    const fresherProfile: StudentProfile = {
      ...baseProfile,
      experienceLevel: "Intern / Fresher"
    };
    const srOpp = makeOpp({ title: "Sr Product Designer" });
    const leadOpp = makeOpp({ title: "Lead Product Designer" });
    const dirOpp = makeOpp({ title: "Director, Product Experience & Design - India" });

    expect(evaluateProfileMatch(srOpp, fresherProfile).isFit).toBe(false);
    expect(evaluateProfileMatch(leadOpp, fresherProfile).isFit).toBe(false);
    expect(evaluateProfileMatch(dirOpp, fresherProfile).isFit).toBe(false);
  });
});
