import { displayName, normalizeName, placeLabel } from "@tilia/core";
import type { FamilyType, LifeEvent, TreeSnapshot } from "@tilia/core";

import { sortRows } from "../../components/data-table/sort";
import { partnerSlots } from "../../components/editors/family-label";
import { yearOfEvent } from "../../lib/event-year";
import { placePathsOf } from "../../lib/place-path";
import { marriageOf } from "../person/relatives";
import { chronoKey } from "../person/timeline";

export interface FamilyRow {
  id: string;
  partnerIds: [string | null, string | null];
  /** "Surname, Given" per slot; "" for an empty or unnamed slot. */
  partnerNames: [string, string];
  type: FamilyType;
  marriage: LifeEvent | undefined;
  place: string;
  /** Proleptic Gregorian year of the marriage, for the range filter. */
  marriageYear: number | null;
  /** The marriage place and all places it lies in, innermost first. */
  placePath: readonly string[];
  childCount: number;
  /** Normalised text the register search matches against. */
  search: string;
}

const nameOf = (snapshot: TreeSnapshot, personId: string | null): string =>
  personId ? displayName(snapshot, personId, "surname-first") : "";

/** One register row per family. */
export const buildFamilyRows = (snapshot: TreeSnapshot): FamilyRow[] => {
  const placePath = placePathsOf(snapshot);
  return [...snapshot.families.values()].map((family) => {
    const partnerIds = partnerSlots(snapshot, family.id);
    const partnerNames: [string, string] = [
      nameOf(snapshot, partnerIds[0]),
      nameOf(snapshot, partnerIds[1]),
    ];
    const marriage = marriageOf(snapshot, family.id);
    const place = placeLabel(snapshot, marriage?.placeId, 2);
    return {
      childCount: snapshot.childrenByFamily.get(family.id)?.length ?? 0,
      id: family.id,
      marriage,
      marriageYear: yearOfEvent(marriage),
      partnerIds,
      partnerNames,
      place,
      placePath: placePath(marriage?.placeId),
      search: normalizeName([...partnerNames, place].join(" ")),
      type: family.type,
    };
  });
};

/** Rows matching every word of the query (diacritic-insensitive). */
export const filterFamilyRows = (
  rows: readonly FamilyRow[],
  query: string
): FamilyRow[] => {
  const words = normalizeName(query)
    .split(/\s+/u)
    .filter((word) => word !== "");
  return rows.filter((row) => words.every((word) => row.search.includes(word)));
};

/** Dated events first, in order; undated ones keep their stored order. */
export const sortFamilyEvents = (events: readonly LifeEvent[]): LifeEvent[] =>
  events.toSorted(
    (a, b) =>
      (chronoKey(a) ?? Number.MAX_SAFE_INTEGER) -
        (chronoKey(b) ?? Number.MAX_SAFE_INTEGER) || a.sortOrder - b.sortOrder
  );

/** What the register sorts by when nothing else is chosen: the partners. */
export const partnersSortValue = (row: FamilyRow): string | null =>
  row.partnerNames.join(" ").trim() || null;

/** Family ids in the register's default order, for paging from a page. */
export const familyOrder = (snapshot: TreeSnapshot, locale: string): string[] =>
  sortRows(
    buildFamilyRows(snapshot),
    [{ id: "partners", sortValue: partnersSortValue }],
    { columnId: "partners", direction: "asc" },
    locale
  ).map((row) => row.id);
