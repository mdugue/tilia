export type SanitySeverity = "error" | "warning" | "info";

/** All codes, in the order used for sorting and filter chips. */
export const SANITY_CODES = [
  "cycle_in_ancestry",
  "birth_after_death",
  "event_before_birth",
  "event_after_death",
  "baptism_before_birth",
  "burial_before_death",
  "child_before_parent_birth",
  "child_after_mother_death",
  "child_after_father_death",
  "marriage_before_birth",
  "marriage_after_death",
  "parent_too_young",
  "mother_too_old",
  "father_too_old",
  "marriage_too_young",
  "age_over_limit",
  "sibling_too_close",
  "too_many_biological_parents",
  "duplicate_family",
  "media_files_missing",
  "probably_dead_no_death",
  "partner_age_gap",
  "duplicate_candidate",
  "no_sources",
  "event_no_source",
] as const;

export type SanityCode = (typeof SANITY_CODES)[number];

export const SANITY_SEVERITIES: Record<SanityCode, SanitySeverity> = {
  age_over_limit: "warning",
  baptism_before_birth: "error",
  birth_after_death: "error",
  burial_before_death: "error",
  child_after_father_death: "error",
  child_after_mother_death: "error",
  child_before_parent_birth: "error",
  cycle_in_ancestry: "error",
  duplicate_candidate: "info",
  duplicate_family: "warning",
  event_after_death: "warning",
  event_before_birth: "error",
  event_no_source: "info",
  father_too_old: "warning",
  marriage_after_death: "error",
  marriage_before_birth: "error",
  marriage_too_young: "warning",
  media_files_missing: "warning",
  mother_too_old: "warning",
  no_sources: "info",
  parent_too_young: "warning",
  partner_age_gap: "info",
  probably_dead_no_death: "info",
  sibling_too_close: "warning",
  too_many_biological_parents: "warning",
};

export interface SanityIssue {
  /** Stable across runs: the code plus the involved ids. */
  id: string;
  code: SanityCode;
  severity: SanitySeverity;
  /** Primary person first. */
  personIds: string[];
  familyId?: string;
  eventId?: string;
  /** Numbers / keys needed to render the message. */
  params: Record<string, string | number>;
}

export interface SanityOptions {
  /** Default 14. */
  minMarriageAge?: number;
  /** Default 13. */
  minParentAge?: number;
  /** Default 55. */
  maxMotherAge?: number;
  /** Default 80. */
  maxFatherAge?: number;
  /** Default 110. */
  maxAge?: number;
  /** Partners' age gap (years) reported as info. Default 30. */
  maxPartnerAgeGap?: number;
  /** "Today" as Julian Day Number; defaults to the current date. */
  todayJdn?: number;
  /** Report `no_sources` / `event_no_source`. Default true. */
  includeMissingSources?: boolean;
  /** Report `duplicate_candidate`. Default true. */
  includeDuplicates?: boolean;
}
