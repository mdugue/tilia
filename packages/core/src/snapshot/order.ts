import { WIDE_DATE_YEARS } from "../dates/sort";
import { birthOf } from "./selectors";
import type { FamilyChild, LifeEvent, TreeSnapshot } from "./types";

const EMPTY: readonly never[] = [];
const DAYS_PER_YEAR = 365.25;
/** A date that leaves more days open than this names no place in an order. */
const WIDE_DATE_DAYS = (WIDE_DATE_YEARS + 1) * DAYS_PER_YEAR;

/**
 * Where a dated event stands in an order: the middle of the days its date
 * allows. `null` without a date, and for one that leaves more than
 * `WIDE_DATE_YEARS` open ("19. Jh.", "vor 1890"): such a date decides
 * nothing, so the entry keeps the place it was given.
 */
export const orderKeyOf = (
  event: Pick<LifeEvent, "dateSortMin" | "dateSortMax"> | null | undefined
): number | null => {
  const min = event?.dateSortMin ?? null;
  const max = event?.dateSortMax ?? null;
  if (min === null || max === null || max - min > WIDE_DATE_DAYS) {
    return null;
  }
  return (min + max) / 2;
};

/** Where a person's birth (or baptism) puts them among their siblings. */
export const birthOrderKey = (
  snapshot: TreeSnapshot,
  personId: string
): number | null => orderKeyOf(birthOf(snapshot, personId));

/**
 * Entries with a key in the order of their keys, entries without one at
 * the place they had; equal keys keep the order they had. So a child
 * without a date stays between the siblings it was put between.
 */
export const orderByKey = <T>(
  items: readonly T[],
  keyOf: (item: T) => number | null
): T[] => {
  const keys = items.map(keyOf);
  const dated = items
    .flatMap((item, index) => {
      const key = keys[index];
      return key === null || key === undefined ? [] : [{ index, item, key }];
    })
    .toSorted((a, b) => a.key - b.key || a.index - b.index);
  let next = 0;
  return items.map((item, index) => {
    if (keys[index] === null) {
      return item;
    }
    const entry = dated[next];
    next += 1;
    return entry ? entry.item : item;
  });
};

const marriageOf = (
  snapshot: TreeSnapshot,
  familyId: string
): LifeEvent | undefined => {
  let best: LifeEvent | undefined;
  for (const event of snapshot.eventsByFamily.get(familyId) ?? EMPTY) {
    if (
      event.type === "marriage" &&
      !event.isNegated &&
      (!best || (event.isPrimary && !best.isPrimary))
    ) {
      best = event;
    }
  }
  return best;
};

/**
 * Where a union stands among a person's unions: its marriage, else the
 * birth of its first child (children are in birth order already).
 */
const unionKey = (
  snapshot: TreeSnapshot,
  childrenByFamily: ReadonlyMap<string, readonly FamilyChild[]>,
  familyId: string
): number | null => {
  const marriage = orderKeyOf(marriageOf(snapshot, familyId));
  if (marriage !== null) {
    return marriage;
  }
  for (const child of childrenByFamily.get(familyId) ?? EMPTY) {
    const key = birthOrderKey(snapshot, child.childId);
    if (key !== null) {
      return key;
    }
  }
  return null;
};

/**
 * Siblings in the order of their births and a person's unions in the
 * order of their marriages (D-108). What a date does not decide keeps the
 * order stored by hand or read from a file.
 */
export const inLifeOrder = (snapshot: TreeSnapshot): TreeSnapshot => {
  const childrenByFamily = new Map<string, FamilyChild[]>();
  for (const [familyId, children] of snapshot.childrenByFamily) {
    childrenByFamily.set(
      familyId,
      orderByKey(children, (child) => birthOrderKey(snapshot, child.childId))
    );
  }
  const familiesByPartner = new Map<string, string[]>();
  for (const [personId, familyIds] of snapshot.familiesByPartner) {
    familiesByPartner.set(
      personId,
      orderByKey(familyIds, (familyId) =>
        unionKey(snapshot, childrenByFamily, familyId)
      )
    );
  }
  return { ...snapshot, childrenByFamily, familiesByPartner };
};
