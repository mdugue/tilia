import { describe, expect, test } from "bun:test";

import {
  createDemoTree,
  displayName,
  openTreeStore,
  runSanityChecks,
  SANITY_SEVERITIES,
} from "@urahn/core";
import type { SanityCode, SanityIssue } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import {
  DEFAULT_PREFERENCES,
  DEFAULT_THRESHOLDS,
  searchIssues,
  flattenGroups,
  groupIssues,
  normalizeThresholds,
  toggleIgnored,
  keptLeftAt,
  withKeptLeft,
  toSanityOptions,
  withoutIgnored,
} from "../logic";

const NAMES: Record<string, string> = {
  anna: "Anna Müller",
  bert: "Bert Çelik",
  carl: "Carl Lindner",
};

const nameOf = (personId: string): string => NAMES[personId] ?? "";

const issue = (code: SanityCode, ...personIds: string[]): SanityIssue => ({
  code,
  id: `${code}:${personIds.join(":")}`,
  params: {},
  personIds,
  severity: SANITY_SEVERITIES[code],
});

const ISSUES: SanityIssue[] = [
  issue("no_sources", "carl"),
  issue("age_over_limit", "bert"),
  issue("birth_after_death", "anna"),
  issue("marriage_too_young", "anna", "bert"),
  issue("no_sources", "anna"),
  issue("child_before_parent_birth", "carl", "anna"),
  issue("duplicate_candidate", "bert", "carl"),
];

const byName = (text: string): string[] =>
  searchIssues(ISSUES, text, nameOf).map((item) => item.id);

const loadIssues = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await createDemoTree(store);
  const snapshot = await store.snapshot();
  return { snapshot };
};

describe("searchIssues", () => {
  test("an empty search keeps everything", () => {
    expect(searchIssues(ISSUES, " ", nameOf)).toBe(ISSUES);
  });

  test("by the name of any involved person, ignoring case and diacritics", () => {
    expect(byName("muller")).toHaveLength(4);
    expect(byName("MÜLLER")).toEqual(byName("muller"));
    expect(byName("celik")).toEqual([
      "age_over_limit:bert",
      "marriage_too_young:anna:bert",
      "duplicate_candidate:bert:carl",
    ]);
    expect(byName("nobody")).toEqual([]);
  });
});

describe("groupIssues", () => {
  test("by severity: errors first, sorted by check then name", () => {
    const groups = groupIssues(ISSUES, "severity", nameOf);
    expect(
      groups.map((group) => [group.severity, group.issues.length])
    ).toEqual([
      ["error", 2],
      ["warning", 2],
      ["info", 3],
    ]);
    expect(groups[2]?.issues.map((item) => item.id)).toEqual([
      "duplicate_candidate:bert:carl",
      "no_sources:anna",
      "no_sources:carl",
    ]);
    expect(groupIssues([], "severity", nameOf)).toEqual([]);
  });

  test("each name is worked out once, however many findings there are", () => {
    for (const mode of ["severity", "person"] as const) {
      const asked: string[] = [];
      groupIssues([...ISSUES, ...ISSUES], mode, (personId) => {
        asked.push(personId);
        return nameOf(personId);
      });
      expect(asked).toHaveLength(new Set(asked).size);
    }
  });

  test("names stand in the order of the app's language", () => {
    const names = ["Zorn", "Öz", "Olsen"];
    const issues = ISSUES.slice(0, names.length).map((finding, index) => ({
      ...finding,
      id: String(index),
      personIds: [names[index] ?? ""],
      severity: "error" as const,
    }));
    const order = (locale: string) =>
      groupIssues(issues, "person", (id) => id, locale).map(
        (group) => group.personId
      );
    expect(order("de")).toEqual(["Olsen", "Öz", "Zorn"]);
    // Swedish has Ö as a letter of its own, after Z.
    expect(order("sv")).toEqual(["Olsen", "Zorn", "Öz"]);
  });

  test("by person: the primary person, worst and most findings first", () => {
    const groups = groupIssues(ISSUES, "person", nameOf);
    expect(groups.map((group) => group.personId)).toEqual([
      "anna",
      "carl",
      "bert",
    ]);
    expect(groups[0]?.issues.map((item) => item.code)).toEqual([
      "birth_after_death",
      "marriage_too_young",
      "no_sources",
    ]);
    expect(groups.every((group) => group.severity === null)).toBe(true);
  });

  test("flattens into headers followed by their issues with unique keys", () => {
    const rows = flattenGroups(groupIssues(ISSUES, "person", nameOf));
    expect(rows).toHaveLength(ISSUES.length + 3);
    expect(rows[0]).toMatchObject({ key: "person:anna", kind: "header" });
    expect(rows[1]).toMatchObject({ kind: "issue" });
    expect(new Set(rows.map((row) => row.key)).size).toBe(rows.length);
    expect(rows.filter((row) => row.kind === "header")).toHaveLength(3);
  });
});

describe("ignoring", () => {
  test("toggle adds and removes, hidden unless asked for", () => {
    const first = ISSUES[0]?.id ?? "";
    const ignored = toggleIgnored([], first);
    expect(ignored).toEqual([first]);
    expect(toggleIgnored(ignored, first)).toEqual([]);
    const set = new Set(ignored);
    expect(withoutIgnored(ISSUES, set, false)).toHaveLength(ISSUES.length - 1);
    expect(withoutIgnored(ISSUES, set, true)).toHaveLength(ISSUES.length);
  });
});

describe("thresholds", () => {
  test("defaults mirror the engine defaults", () => {
    expect(DEFAULT_THRESHOLDS).toMatchObject({
      maxAge: 110,
      minMarriageAge: 14,
    });
    expect(toSanityOptions(DEFAULT_PREFERENCES)).toEqual({
      ...DEFAULT_THRESHOLDS,
      // Evidence coverage is opt-in: it is a research aid, not a defect.
      includeMissingSources: false,
    });
  });

  test("stored values are clamped and repaired", () => {
    expect(normalizeThresholds(null)).toEqual(DEFAULT_THRESHOLDS);
    expect(
      normalizeThresholds({
        bogus: 1,
        maxAge: 999,
        minMarriageAge: "x",
        minParentAge: 16.4,
      })
    ).toEqual({ ...DEFAULT_THRESHOLDS, maxAge: 130, minParentAge: 16 });
  });
});

describe("on the demo tree", () => {
  test("the source toggles change what the engine reports", async () => {
    const { snapshot } = await loadIssues();
    const all = runSanityChecks(
      snapshot,
      toSanityOptions({ ...DEFAULT_PREFERENCES, includeMissingSources: true })
    );
    const lean = runSanityChecks(
      snapshot,
      toSanityOptions({
        ...DEFAULT_PREFERENCES,
        includeMissingSources: false,
      })
    );
    const sourceCodes = new Set(["no_sources", "event_no_source"]);
    expect(all.some((item) => sourceCodes.has(item.code))).toBe(true);
    expect(lean.some((item) => sourceCodes.has(item.code))).toBe(false);
    expect(lean.length).toBeLessThan(all.length);
  });

  test("ids are stable across runs, so ignore marks survive", async () => {
    const { snapshot } = await loadIssues();
    const first = runSanityChecks(snapshot);
    const second = runSanityChecks(snapshot);
    expect(second.map((item) => item.id)).toEqual(first.map((item) => item.id));
    expect(new Set(first.map((item) => item.id)).size).toBe(first.length);
    const ignored = new Set(first.slice(0, 5).map((item) => item.id));
    expect(withoutIgnored(second, ignored, false)).toHaveLength(
      first.length - 5
    );
  });

  test("stricter thresholds surface more findings; grouping covers all", async () => {
    const { snapshot } = await loadIssues();
    const name = (personId: string) => displayName(snapshot, personId);
    const strict = runSanityChecks(
      snapshot,
      toSanityOptions({
        ...DEFAULT_PREFERENCES,
        includeMissingSources: false,
        thresholds: { ...DEFAULT_THRESHOLDS, maxAge: 60, minMarriageAge: 30 },
      })
    );
    const relaxed = runSanityChecks(
      snapshot,
      toSanityOptions({ ...DEFAULT_PREFERENCES, includeMissingSources: false })
    );
    expect(strict.length).toBeGreaterThan(relaxed.length);
    for (const mode of ["severity", "person"] as const) {
      const groups = groupIssues(strict, mode, name);
      expect(groups.reduce((sum, group) => sum + group.issues.length, 0)).toBe(
        strict.length
      );
    }
    const lindner = searchIssues(strict, "lindner", name);
    expect(lindner.length).toBeGreaterThan(0);
    expect(lindner.length).toBeLessThanOrEqual(strict.length);
  });
});

test("kept details left as they are stay away until there are more", () => {
  const left = withKeptLeft(["issue-1", "kept-details:3"], 9);
  expect(left).toEqual(["issue-1", "kept-details:9"]);
  expect(keptLeftAt(left)).toBe(9);
  expect(keptLeftAt(["issue-1"])).toBe(0);
  expect(withKeptLeft(left, null)).toEqual(["issue-1"]);
});
