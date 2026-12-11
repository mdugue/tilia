import {
  birthOf,
  childrenOf,
  deathOf,
  displayName,
  parentsOf,
  partnersOf,
  personWeight,
  placeLabel,
} from "@urahn/core";
import type { LifeEvent, Sex, TreeSnapshot } from "@urahn/core";

import type { Locale } from "../../i18n";
import { lifespanOf } from "../../lib/event-year";
import { formatDateValue } from "../../lib/labels";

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

/** "12.3.1743, Lindenau" or "" when the event says neither. */
const whenAndWhere = (
  snapshot: TreeSnapshot,
  event: LifeEvent | undefined,
  locale: Locale
): string =>
  event
    ? [
        formatDateValue(event.dateValue, locale, "short"),
        placeLabel(snapshot, event.placeId, 2),
      ]
        .filter(Boolean)
        .join(", ")
    : "";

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
