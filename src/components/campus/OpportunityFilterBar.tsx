import React from "react";
import type { FilterState, StudentProfile } from "../../types/campus";
import { FILTER_OPTIONS } from "../../constants/campus";
import { WisprVoicePill } from "../common/WisprVoicePill";
import { sounds } from "../../services/soundEffectsService";

interface OpportunityFilterBarProps {
  filters: FilterState;
  onFilterChange: (updated: Partial<FilterState>) => void;
  profile: StudentProfile;
  totalCount: number;
  filteredCount: number;
  savedCount?: number;
  onTriggerTinyFishScan: () => void;
  isScanningLive: boolean;
  onOpenInstantAlerts?: () => void;
  onSelectDemoPersona?: (persona: "fresher-design" | "intern-swe" | "senior-design") => void;
}

export const OpportunityFilterBar: React.FC<OpportunityFilterBarProps> = ({
  filters,
  onFilterChange,
  profile,
  totalCount,
  filteredCount,
  savedCount = 0,
  onTriggerTinyFishScan,
  isScanningLive,
  onOpenInstantAlerts,
  onSelectDemoPersona
}) => {
  const firstName = profile.name.split(" ")[0];

  return (
    <div style={{ display: "grid", gap: "var(--s-4)", marginBottom: "var(--s-6)" }}>
      {/* Autonomous Personalized Radar Console (image-1.png & changes3.0 fix) */}
      <div className="composer">
        {/* Top Autonomous Header Row */}
        <div className="radar-composer-head">
          <div className="radar-composer-meta">
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span className="live-pulse-dot" />
              <span className="t-label kick" style={{ color: "var(--violet)" }}>Live Autonomous Radar</span>
              <span className="badge violet">Tailored for {firstName}</span>
            </div>
            <h2 className="ph" style={{ marginTop: 4, marginBottom: 2 }}>
              <b>Curated for {profile.targetRole || "Product Designer"}.</b> {profile.preferredLocation || "Remote"}
            </h2>
            <p className="dim" style={{ fontSize: "0.875rem" }}>
              Tailored to your skills and verified role preference. Ghost jobs and senior postings pruned automatically.
            </p>
          </div>

          {/* Action Tools: Instant Alerts & Primary High-Impact Live Web Scanner */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            {onOpenInstantAlerts && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onOpenInstantAlerts}
                title="Get real-time 15-minute alerts via Telegram & Email when new matching listings open"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  borderColor: "rgba(91, 71, 224, 0.3)",
                  color: "var(--violet)",
                  fontWeight: 600,
                  fontSize: "0.8125rem",
                  height: 38
                }}
              >
                <svg className="ic ic-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                <span>15-Min Instant Alerts</span>
              </button>
            )}

            <button
              type="button"
              className={`btn btn-primary scan-btn-hero ${isScanningLive ? "is-scanning" : ""}`}
              onClick={onTriggerTinyFishScan}
              disabled={isScanningLive}
              title="Scan live web for new unexpired student listings"
            >
              <div className="scan-icon-wrap">
                <svg className="ic ic-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                </svg>
              </div>
              <span>{isScanningLive ? "Scanning live web..." : "Scan live web"}</span>
            </button>
          </div>
        </div>

        {/* Filter & Matching Controls Row */}
        <div className="composer-tools" style={{ borderTop: "1px solid var(--line)", paddingTop: 14 }}>
          {/* Direct Role Fit Toggle Pill */}
          <button
            type="button"
            className="pill sm pill-interactive"
            aria-pressed={filters.onlyEligible}
            onClick={() => onFilterChange({ onlyEligible: !filters.onlyEligible })}
            title="Filter to listings matching your target role and design skills"
          >
            <svg className="ic ic-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
            <span>Target Role Match</span>
          </button>

          {/* Remote Mode Pill */}
          <button
            type="button"
            className="pill sm pill-interactive"
            aria-pressed={filters.location === "Remote"}
            onClick={() => onFilterChange({ location: filters.location === "Remote" ? "All" : "Remote" })}
          >
            <span>Remote</span>
          </button>

          {/* Category Filter Pills */}
          {FILTER_OPTIONS.CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className="pill sm pill-interactive"
              aria-pressed={filters.category === cat}
              onClick={() => onFilterChange({ category: cat })}
            >
              <span>{cat}</span>
            </button>
          ))}

          <span className="grow" />

          {/* Optional Sleek Keyword Filter Pill with Wispr Voice Flow */}
          <div className="keyword-filter-wrap">
            <svg className="ic ic-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="11" cy="11" r="6.5" />
              <path d="M16 16l4.5 4.5" strokeLinecap="round" />
            </svg>
            <input
              type="text"
              className="keyword-input"
              placeholder="Filter by skill or company..."
              value={filters.searchQuery}
              onChange={(e) => onFilterChange({ searchQuery: e.target.value })}
              aria-label="Filter listings by skill or company"
            />
            {filters.searchQuery ? (
              <button
                type="button"
                className="clear-keyword-btn"
                onClick={() => {
                  sounds.playTap();
                  onFilterChange({ searchQuery: "" });
                }}
                title="Clear filter"
                aria-label="Clear keyword filter"
              >
                ✕
              </button>
            ) : (
              <WisprVoicePill
                onTranscript={(spoken) => {
                  onFilterChange({ searchQuery: spoken });
                }}
                label=""
                size="sm"
                iconOnly
                title="Speak to filter opportunities (Wispr Flow)"
              />
            )}
          </div>
        </div>
      </div>

      {/* Results Status & Behavioral Goal-Gradient / Persona Switcher Row */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "var(--s-3)", paddingInline: 4 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span className="t-label">Radar Status:</span>
          <span className="badge ok">
            ✓ Curated Golden Dataset · Direct ATS
          </span>
          {onSelectDemoPersona && (
            <div style={{ display: "inline-flex", alignItems: "center", gap: 4, marginLeft: 4 }} role="group" aria-label="Demo persona switcher">
              <span className="t-small dim" style={{ marginRight: 2 }}>Demo Persona:</span>
              <button
                type="button"
                className="pill sm pill-interactive"
                aria-pressed={profile.targetRole === "Product Designer" && profile.experienceLevel === "Intern / Fresher"}
                onClick={() => onSelectDemoPersona("fresher-design")}
                title="Switch to Fresher Product Designer persona"
              >
                Designer (Fresher)
              </button>
              <button
                type="button"
                className="pill sm pill-interactive"
                aria-pressed={profile.targetRole === "Software Engineer"}
                onClick={() => onSelectDemoPersona("intern-swe")}
                title="Switch to Software Engineer Intern persona"
              >
                SWE (Intern)
              </button>
              <button
                type="button"
                className="pill sm pill-interactive"
                aria-pressed={profile.experienceLevel === "Senior (5+ yrs)"}
                onClick={() => onSelectDemoPersona("senior-design")}
                title="Switch to Senior Product Designer persona"
              >
                Senior Designer
              </button>
            </div>
          )}
        </div>

        <span className="t-small dim">
          Showing <b>{filteredCount}</b> of {totalCount} verified &middot; <b>{savedCount}</b> tracked
        </span>
      </div>
    </div>
  );
};
