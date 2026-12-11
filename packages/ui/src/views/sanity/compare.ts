import {
  birthOf,
  canMergePersons,
  childrenOf,
  deathOf,
  displayName,
  parentsOf,
  partnersOf,
  personWeight,
} from "@urahn/core";
import type { Sex, TreeSnapshot } from "@urahn/core";

import type { Locale } from "../../i18n";
import { lifespanOf } from "../../lib/event-year";
import { whenAndWhere } from "../../lib/labels";

/** One of the two records of a possible duplicate, as the comparison shows it. */
export interface CompareSide {
  personId: string;
  name: string;
  sex: Sex;
  lifespan: string;
  born: string;
  died: string;
  parents: string[];
  partners: string[];
  children: string[];
}

/** The fuller record stays unless the user picks the other; the first on a tie. */
export const keptByDefault = (
  snapshot: TreeSnapshot,
  first: string,
  second: string
): string =>
  personWeight(snapshot, second) > personWeight(snapshot, first)
    ? second
    : first;

const uniqueNames = (
  snapshot: TreeSnapshot,
  ids: readonly (string | null)[],
  unnamed: string
): string[] => [
  ...new Set(
    ids
      .filter((id): id is string => id !== null)
      .map((id) => displayName(snapshot, id, "short") || unnamed)
  ),
];

/** What tells two records of one person apart, or shows them to be one. */
export const describeSide = (
  snapshot: TreeSnapshot,
  personId: string,
  locale: Locale,
  unnamed: string
): CompareSide => ({
  born: whenAndWhere(snapshot, birthOf(snapshot, personId), locale),
  children: uniqueNames(
    snapshot,
    childrenOf(snapshot, personId).map((link) => link.childId),
    unnamed
  ),
  died: whenAndWhere(snapshot, deathOf(snapshot, personId), locale),
  lifespan: lifespanOf(snapshot, personId, locale),
  name: displayName(snapshot, personId) || unnamed,
  parents: uniqueNames(
    snapshot,
    parentsOf(snapshot, personId).map((link) => link.parentId),
    unnamed
  ),
  partners: uniqueNames(
    snapshot,
    partnersOf(snapshot, personId).map((link) => link.partnerId),
    unnamed
  ),
  personId,
  sex: snapshot.persons.get(personId)?.sex ?? "U",
});

/** What the comparison of a possible duplicate shows, taken when it opens. */
export interface Comparison {
  sides: readonly [CompareSide, CompareSide];
  /** The record that stays unless the user picks the other. */
  keepId: string;
  mergeable: boolean;
}

/**
 * Both records as they are now: after the merge one of them is gone, and
 * the dialog still shows both while it fades out.
 */
export const comparisonOf = (
  snapshot: TreeSnapshot,
  first: string,
  second: string,
  locale: Locale,
  unnamed: string
): Comparison => ({
  keepId: keptByDefault(snapshot, first, second),
  mergeable: canMergePersons(snapshot, first, second),
  sides: [
    describeSide(snapshot, first, locale, unnamed),
    describeSide(snapshot, second, locale, unnamed),
  ],
});
