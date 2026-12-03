import { normalizeName, SANITY_CODES } from "@urahn/core";
import type {
  SanityCode,
  SanityIssue,
  SanityOptions,
  SanitySeverity,
} from "@urahn/core";

export const SEVERITIES: readonly SanitySeverity[] = [
  "error",
  "warning",
  "info",
];

export type GroupMode = "severity" | "person";
export const GROUP_MODES: readonly GroupMode[] = ["severity", "person"];

export const THRESHOLD_KEYS = [
  "minMarriageAge",
  "minParentAge",
  "maxMotherAge",
  "maxFatherAge",
  "maxAge",
  "maxPartnerAgeGap",
] as const;

export type ThresholdKey = (typeof THRESHOLD_KEYS)[number];
export type Thresholds = Record<ThresholdKey, number>;

export const DEFAULT_THRESHOLDS: Thresholds = {
  maxAge: 110,
  maxFatherAge: 80,
  maxMotherAge: 55,
  maxPartnerAgeGap: 30,
  minMarriageAge: 14,
  minParentAge: 13,
};

/** Input limits; values outside are clamped. */
export const THRESHOLD_BOUNDS: Record<
  ThresholdKey,
  { min: number; max: number }
> = {
  maxAge: { max: 130, min: 60 },
  maxFatherAge: { max: 110, min: 40 },
  maxMotherAge: { max: 75, min: 35 },
  maxPartnerAgeGap: { max: 80, min: 5 },
  minMarriageAge: { max: 30, min: 8 },
  minParentAge: { max: 30, min: 8 },
};

export interface CheckPreferences {
  thresholds: Thresholds;
  includeMissingSources: boolean;
  includeDuplicates: boolean;
}

export const DEFAULT_PREFERENCES: CheckPreferences = {
  includeDuplicates: true,
  // Evidence coverage is a research aid, not a defect: opt-in.
  includeMissingSources: false,
  thresholds: DEFAULT_THRESHOLDS,
};

const clampThreshold = (key: ThresholdKey, value: unknown): number => {
  const { min, max } = THRESHOLD_BOUNDS[key];
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(min, Math.min(max, Math.round(value)))
    : DEFAULT_THRESHOLDS[key];
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** Repairs stored thresholds: unknown keys dropped, numbers clamped. */
export const normalizeThresholds = (stored: unknown): Thresholds => {
  const source = isRecord(stored) ? stored : {};
  const thresholds = { ...DEFAULT_THRESHOLDS };
  for (const key of THRESHOLD_KEYS) {
    thresholds[key] = clampThreshold(key, source[key]);
  }
  return thresholds;
};

export const toSanityOptions = (
  preferences: CheckPreferences
): SanityOptions => ({
  ...normalizeThresholds(preferences.thresholds),
  includeDuplicates: preferences.includeDuplicates,
  includeMissingSources: preferences.includeMissingSources,
});

export const countBySeverity = (
  issues: readonly SanityIssue[]
): Record<SanitySeverity, number> => {
  const counts: Record<SanitySeverity, number> = {
    error: 0,
    info: 0,
    warning: 0,
  };
  for (const issue of issues) {
    counts[issue.severity] += 1;
  }
  return counts;
};

/** Codes that occur, in the canonical order, with their counts. */
export const countByCode = (
  issues: readonly SanityIssue[]
): { code: SanityCode; count: number }[] => {
  const counts = new Map<SanityCode, number>();
  for (const issue of issues) {
    counts.set(issue.code, (counts.get(issue.code) ?? 0) + 1);
  }
  return SANITY_CODES.flatMap((code) => {
    const count = counts.get(code);
    return count === undefined ? [] : [{ code, count }];
  });
};

/** Hides ignored issues unless they are asked for. */
export const withoutIgnored = (
  issues: readonly SanityIssue[],
  ignored: ReadonlySet<string>,
  showIgnored: boolean
): SanityIssue[] =>
  showIgnored ? [...issues] : issues.filter((issue) => !ignored.has(issue.id));

export interface IssueFilter {
  /** Empty = every severity. */
  severities: readonly SanitySeverity[];
  /** Empty = every check. */
  codes: readonly SanityCode[];
  /** Matches the names of the involved persons, diacritic-insensitive. */
  text: string;
}

export const EMPTY_FILTER: IssueFilter = {
  codes: [],
  severities: [],
  text: "",
};

type NameOf = (personId: string) => string;

const matchesText = (
  issue: SanityIssue,
  query: string,
  nameOf: NameOf
): boolean =>
  query === "" ||
  issue.personIds.some((personId) =>
    normalizeName(nameOf(personId)).includes(query)
  );

export const filterIssues = (
  issues: readonly SanityIssue[],
  filter: IssueFilter,
  nameOf: NameOf
): SanityIssue[] => {
  const query = normalizeName(filter.text.trim());
  const severities = new Set(filter.severities);
  const codes = new Set(filter.codes);
  return issues.filter(
    (issue) =>
      (severities.size === 0 || severities.has(issue.severity)) &&
      (codes.size === 0 || codes.has(issue.code)) &&
      matchesText(issue, query, nameOf)
  );
};

export interface IssueGroup {
  key: string;
  /** Set when grouping by severity. */
  severity: SanitySeverity | null;
  /** Set when grouping by person; `null` for issues without a person. */
  personId: string | null;
  issues: SanityIssue[];
}

const CODE_ORDER = new Map<SanityCode, number>(
  SANITY_CODES.map((code, index) => [code, index])
);
const SEVERITY_ORDER = new Map<SanitySeverity, number>(
  SEVERITIES.map((severity, index) => [severity, index])
);

const rank = <T>(order: Map<T, number>, value: T): number =>
  order.get(value) ?? order.size;

const primaryName = (issue: SanityIssue, nameOf: NameOf): string => {
  const [personId] = issue.personIds;
  return personId === undefined ? "" : nameOf(personId);
};

const bySeverityThenCode = (a: SanityIssue, b: SanityIssue): number =>
  rank(SEVERITY_ORDER, a.severity) - rank(SEVERITY_ORDER, b.severity) ||
  rank(CODE_ORDER, a.code) - rank(CODE_ORDER, b.code);

const groupBySeverity = (
  issues: readonly SanityIssue[],
  nameOf: NameOf
): IssueGroup[] =>
  SEVERITIES.map((severity) => ({
    issues: issues
      .filter((issue) => issue.severity === severity)
      .toSorted(
        (a, b) =>
          bySeverityThenCode(a, b) ||
          primaryName(a, nameOf).localeCompare(primaryName(b, nameOf))
      ),
    key: `severity:${severity}`,
    personId: null,
    severity,
  })).filter((group) => group.issues.length > 0);

const worstRank = (group: IssueGroup): number =>
  Math.min(
    ...group.issues.map((issue) => rank(SEVERITY_ORDER, issue.severity))
  );

const groupByPerson = (
  issues: readonly SanityIssue[],
  nameOf: NameOf
): IssueGroup[] => {
  const groups = new Map<string, IssueGroup>();
  for (const issue of issues) {
    const personId = issue.personIds[0] ?? null;
    const key = `person:${personId ?? ""}`;
    const group = groups.get(key) ?? {
      issues: [],
      key,
      personId,
      severity: null,
    };
    group.issues.push(issue);
    groups.set(key, group);
  }
  const nameOfGroup = (group: IssueGroup): string =>
    group.personId === null ? "" : nameOf(group.personId);
  return [...groups.values()]
    .map((group) => ({
      ...group,
      issues: group.issues.toSorted(bySeverityThenCode),
    }))
    .toSorted(
      (a, b) =>
        worstRank(a) - worstRank(b) ||
        b.issues.length - a.issues.length ||
        nameOfGroup(a).localeCompare(nameOfGroup(b))
    );
};

/**
 * Groups by severity (errors first) or by the primary person (persons with
 * the worst and most findings first).
 */
export const groupIssues = (
  issues: readonly SanityIssue[],
  mode: GroupMode,
  nameOf: NameOf
): IssueGroup[] =>
  mode === "severity"
    ? groupBySeverity(issues, nameOf)
    : groupByPerson(issues, nameOf);

export type ListRow =
  | { kind: "header"; key: string; group: IssueGroup }
  | { kind: "issue"; key: string; issue: SanityIssue };

/** Groups as one flat sequence, for a virtualised list. */
export const flattenGroups = (groups: readonly IssueGroup[]): ListRow[] =>
  groups.flatMap((group): ListRow[] => [
    { group, key: group.key, kind: "header" },
    ...group.issues.map((issue): ListRow => ({
      issue,
      key: `${group.key}/${issue.id}`,
      kind: "issue",
    })),
  ]);

/** Adds the id when missing, removes it otherwise. */
export const toggleIgnored = (
  ignored: readonly string[],
  issueId: string
): string[] =>
  ignored.includes(issueId)
    ? ignored.filter((id) => id !== issueId)
    : [...ignored, issueId];
