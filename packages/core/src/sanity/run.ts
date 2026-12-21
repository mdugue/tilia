import { countMissingMedia } from "../media/service";
import { displayName, parentsOf } from "../snapshot/selectors";
import type { TreeSnapshot } from "../snapshot/types";
import { createContext, report } from "./context";
import type { SanityContext } from "./context";
import { findCyclePersons, isOwnAncestor } from "./cycles";
import { checkDuplicateFamily } from "./duplicate-families";
import {
  checkDuplicateBucket,
  duplicateBucketOf,
  duplicateBuckets,
} from "./duplicates";
import { checkBirthSpacing, checkFamily } from "./rules-family";
import { checkPersonRecords } from "./rules-person";
import { checkFamilySources, checkPersonSources } from "./sources";
import { SANITY_CODES } from "./types";
import type { SanityIssue, SanityOptions, SanitySeverity } from "./types";

const SEVERITY_RANK: Record<SanitySeverity, number> = {
  error: 0,
  info: 2,
  warning: 1,
};

const CODE_RANK = new Map<string, number>(
  SANITY_CODES.map((code, index) => [code, index])
);

/** Sorts persons without a name after everyone else. */
const UNNAMED_LAST = "\uFFFF";

const collator = new Intl.Collator("de", { sensitivity: "base" });

/** Sorted by severity, then code, then name of the primary person. */
const finish = (
  context: SanityContext,
  keep: (issue: SanityIssue) => boolean = () => true
): SanityIssue[] => {
  const names = new Map<string, string>();
  const nameOf = (issue: SanityIssue): string => {
    const [personId = ""] = issue.personIds;
    let name = names.get(personId);
    if (name === undefined) {
      name =
        displayName(context.snapshot, personId, "surname-first") ||
        UNNAMED_LAST;
      names.set(personId, name);
    }
    return name;
  };
  return [...context.issues.values()]
    .filter(keep)
    .toSorted(
      (a, b) =>
        SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] ||
        (CODE_RANK.get(a.code) ?? 0) - (CODE_RANK.get(b.code) ?? 0) ||
        collator.compare(nameOf(a), nameOf(b)) ||
        a.id.localeCompare(b.id)
    );
};

const checkPersonUnit = (context: SanityContext, personId: string): void => {
  checkPersonRecords(context, personId);
  checkBirthSpacing(context, personId);
  if (context.limits.includeMissingSources) {
    checkPersonSources(context, personId);
  }
};

const checkFamilyUnit = (context: SanityContext, familyId: string): void => {
  checkFamily(context, familyId);
  checkDuplicateFamily(context, familyId);
  if (context.limits.includeMissingSources) {
    checkFamilySources(context, familyId);
  }
};

/**
 * One finding for all media whose file is not in the project, however
 * many: an import without its pictures would otherwise bury the rest.
 */
const checkMediaFiles = (context: SanityContext): void => {
  const count = countMissingMedia(context.snapshot.media.values());
  if (count > 0) {
    report(context, "media_files_missing", [], { count });
  }
};

/**
 * Runs every rule over the whole tree: one pass over persons, one over
 * families, hashing for duplicates and a linear cycle search.
 */
export const runSanityChecks = (
  snapshot: TreeSnapshot,
  options: SanityOptions = {}
): SanityIssue[] => {
  const context = createContext(snapshot, options);
  for (const personId of snapshot.persons.keys()) {
    checkPersonUnit(context, personId);
  }
  for (const familyId of snapshot.families.keys()) {
    checkFamilyUnit(context, familyId);
  }
  if (context.limits.includeDuplicates) {
    for (const bucket of duplicateBuckets(context).values()) {
      checkDuplicateBucket(context, bucket);
    }
  }
  for (const personId of findCyclePersons(snapshot)) {
    report(context, "cycle_in_ancestry", [personId]);
  }
  checkMediaFiles(context);
  return finish(context);
};

const familiesAround = (snapshot: TreeSnapshot, personId: string): string[] => [
  ...(snapshot.familiesByPartner.get(personId) ?? []),
  ...(snapshot.familiesByChild.get(personId) ?? []).map(
    (link) => link.familyId
  ),
];

/**
 * The same rules, restricted to the issues that involve one person. Only
 * that person's surroundings are examined, so it is cheap enough to run on
 * every edit.
 */
export const checkPerson = (
  snapshot: TreeSnapshot,
  personId: string,
  options: SanityOptions = {}
): SanityIssue[] => {
  if (!snapshot.persons.has(personId)) {
    return [];
  }
  const context = createContext(snapshot, options);
  checkPersonUnit(context, personId);
  for (const familyId of new Set(familiesAround(snapshot, personId))) {
    checkFamilyUnit(context, familyId);
  }
  for (const link of parentsOf(snapshot, personId)) {
    checkBirthSpacing(context, link.parentId);
  }
  if (context.limits.includeDuplicates) {
    checkDuplicateBucket(
      context,
      duplicateBucketOf(context, personId),
      personId
    );
  }
  if (isOwnAncestor(snapshot, personId)) {
    report(context, "cycle_in_ancestry", [personId]);
  }
  return finish(context, (issue) => issue.personIds.includes(personId));
};
