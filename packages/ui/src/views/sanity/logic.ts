import { collatorFor, normalizeName, SANITY_CODES } from "@urahn/core";
import type {
  SanityCode,
  SanityIssue,
  SanityOptions,
  SanitySeverity,
} from "@urahn/core";

import { groupBy } from "../../lib/group-by";
import { isRecord } from "../../lib/stored";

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
}

export const DEFAULT_PREFERENCES: CheckPreferences = {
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
  includeMissingSources: preferences.includeMissingSources,
});

/** Hides ignored issues unless they are asked for. */
export const withoutIgnored = (
  issues: readonly SanityIssue[],
  ignored: ReadonlySet<string>,
  showIgnored: boolean
): SanityIssue[] =>
  showIgnored ? [...issues] : issues.filter((issue) => !ignored.has(issue.id));

type NameOf = (personId: string) => string;

const matchesText = (
  issue: SanityIssue,
  query: string,
  nameOf: NameOf
): boolean =>
  issue.personIds.some((personId) =>
    normalizeName(nameOf(personId)).includes(query)
  );

/** Issues that name a person whose name matches `text`. */
export const searchIssues = (
  issues: readonly SanityIssue[],
  text: string,
  nameOf: NameOf
): readonly SanityIssue[] => {
  const query = normalizeName(text.trim());
  return query === ""
    ? issues
    : issues.filter((issue) => matchesText(issue, query, nameOf));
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
  nameOf: NameOf,
  locale: string
): IssueGroup[] =>
  SEVERITIES.map((severity) => ({
    issues: issues
      .filter((issue) => issue.severity === severity)
      .toSorted(
        (a, b) =>
          bySeverityThenCode(a, b) ||
          collatorFor(locale).compare(
            primaryName(a, nameOf),
            primaryName(b, nameOf)
          )
      ),
    key: `severity:${severity}`,
    personId: null,
    severity,
  })).filter((group) => group.issues.length > 0);

/** How bad the worst finding is; it stands first in its group. */
const worstRank = ({ issues: [worst] }: IssueGroup): number =>
  worst ? rank(SEVERITY_ORDER, worst.severity) : SEVERITY_ORDER.size;

const groupByPerson = (
  issues: readonly SanityIssue[],
  nameOf: NameOf,
  locale: string
): IssueGroup[] => {
  const byPerson = groupBy(issues, ({ personIds }) => personIds[0] ?? null);
  const nameOfGroup = (group: IssueGroup): string =>
    group.personId === null ? "" : nameOf(group.personId);
  return [...byPerson]
    .map(([personId, found]): IssueGroup => ({
      issues: found.toSorted(bySeverityThenCode),
      key: `person:${personId ?? ""}`,
      personId,
      severity: null,
    }))
    .toSorted(
      (a, b) =>
        worstRank(a) - worstRank(b) ||
        b.issues.length - a.issues.length ||
        collatorFor(locale).compare(nameOfGroup(a), nameOfGroup(b))
    );
};

/**
 * Groups by severity (errors first) or by the primary person (persons with
 * the worst and most findings first).
 */
export const groupIssues = (
  issues: readonly SanityIssue[],
  mode: GroupMode,
  nameOf: NameOf,
  locale = "de"
): IssueGroup[] => {
  // Sorting thousands of findings asks for each name many times.
  const names = new Map<string, string>();
  const nameOnce: NameOf = (personId) => {
    const name = names.get(personId) ?? nameOf(personId);
    names.set(personId, name);
    return name;
  };
  return mode === "severity"
    ? groupBySeverity(issues, nameOnce, locale)
    : groupByPerson(issues, nameOnce, locale);
};

export type ListRow =
  | { kind: "lead"; key: string }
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

const KEPT_PREFIX = "kept-details:";

/**
 * "Belassen" on the kept details remembers how many there were, as an id
 * among the ignored ones: the card stays away until there are more.
 */
export const keptLeftAt = (ignored: readonly string[]): number =>
  Math.max(
    0,
    ...ignored
      .filter((id) => id.startsWith(KEPT_PREFIX))
      .map((id) => Number(id.slice(KEPT_PREFIX.length)) || 0)
  );

/** The ignored ids with the kept details left at `total`, or shown again. */
export const withKeptLeft = (
  ignored: readonly string[],
  total: number | null
): string[] => {
  const others = ignored.filter((id) => !id.startsWith(KEPT_PREFIX));
  return total === null ? others : [...others, `${KEPT_PREFIX}${total}`];
};
