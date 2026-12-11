import { birthOf, deathOf } from "@urahn/core";
import type { LifeEvent, TreeSnapshot } from "@urahn/core";

import { partnerSlots } from "../../components/editors/family-label";
import { yearOfEvent } from "../../lib/event-year";
import { ADULT_YEARS, marriageOf } from "../person/relatives";
import { ageAt, chronoKey } from "../person/timeline";

export type StoryKind =
  | "event"
  | "child_birth"
  | "child_death"
  | "partner_death";

export interface StoryRow {
  key: string;
  kind: StoryKind;
  event: LifeEvent;
  /** The child or partner the row is about; unset for the family's own events. */
  personId?: string;
  /** Whole years since the union began; `null` before it or without dates. */
  yearsIn: number | null;
}

export interface FamilyStory {
  partnerIds: [string | null, string | null];
  marriage: LifeEvent | undefined;
  /** Years from the wedding to the divorce or the first partner's death. */
  years: number | null;
  /** How it ended, when that is known. */
  end: { reason: "divorce" } | { reason: "death"; personId: string } | null;
  /** Each partner's age in whole years at the wedding. */
  agesAtMarriage: [number | null, number | null];
  childIds: string[];
  /** Children known to have died before they came of age. */
  diedYoung: number;
  /** Years between the first and the last child's birth. */
  childSpan: number | null;
  rows: StoryRow[];
}

const difference = (from: number | null, to: number | null): number | null =>
  from !== null && to !== null && to >= from ? to - from : null;

interface UnionEnd {
  year: number;
  end: NonNullable<FamilyStory["end"]>;
}

/** The earliest of a divorce and the partners' deaths, after the wedding. */
const endOfUnion = (
  snapshot: TreeSnapshot,
  familyId: string,
  partnerIds: readonly (string | null)[],
  start: number | null
): UnionEnd | null => {
  const candidates: UnionEnd[] = [];
  for (const event of snapshot.eventsByFamily.get(familyId) ?? []) {
    const year = yearOfEvent(event);
    if (event.type === "divorce" && year !== null) {
      candidates.push({ end: { reason: "divorce" }, year });
    }
  }
  for (const personId of partnerIds) {
    const year = personId ? yearOfEvent(deathOf(snapshot, personId)) : null;
    if (personId && year !== null) {
      candidates.push({ end: { personId, reason: "death" }, year });
    }
  }
  const after = candidates.filter(
    (candidate) => start === null || candidate.year >= start
  );
  return after.toSorted((a, b) => a.year - b.year)[0] ?? null;
};

const ageAtWedding = (
  snapshot: TreeSnapshot,
  personId: string | null,
  marriage: LifeEvent | undefined
): number | null =>
  personId && marriage
    ? (ageAt(birthOf(snapshot, personId), deathOf(snapshot, personId), marriage)
        ?.years ?? null)
    : null;

const childRows = (
  snapshot: TreeSnapshot,
  childIds: readonly string[]
): Omit<StoryRow, "yearsIn">[] =>
  childIds.flatMap((personId) => {
    const birth = birthOf(snapshot, personId);
    const death = deathOf(snapshot, personId);
    const age = death ? (ageAt(birth, death, death)?.years ?? null) : null;
    const rows: Omit<StoryRow, "yearsIn">[] = [];
    if (birth) {
      rows.push({
        event: birth,
        key: `birth:${personId}`,
        kind: "child_birth",
        personId,
      });
    }
    if (death && age !== null && age < ADULT_YEARS) {
      rows.push({
        event: death,
        key: `death:${personId}`,
        kind: "child_death",
        personId,
      });
    }
    return rows;
  });

/**
 * What a family lived through together, from what the project knows: the
 * union's own events, the children's births, the deaths of children who
 * died young and of the partners, in order, with a few figures on top.
 * Ages are completed years, as on the person page; the spans between
 * events are whole calendar years.
 */
export const buildFamilyStory = (
  snapshot: TreeSnapshot,
  familyId: string
): FamilyStory => {
  const partnerIds = partnerSlots(snapshot, familyId);
  const marriage = marriageOf(snapshot, familyId);
  const start = yearOfEvent(marriage);
  const ended = endOfUnion(snapshot, familyId, partnerIds, start);
  // A step-child who grew up here was not born to the union.
  const childIds = (snapshot.childrenByFamily.get(familyId) ?? [])
    .filter(
      (child) =>
        child.relationToPartner1 !== "step" &&
        child.relationToPartner2 !== "step"
    )
    .map((child) => child.childId);
  const births = childIds
    .map((personId) => yearOfEvent(birthOf(snapshot, personId)))
    .filter((year) => year !== null);
  const children = childRows(snapshot, childIds);
  const unsorted: Omit<StoryRow, "yearsIn">[] = [
    ...(snapshot.eventsByFamily.get(familyId) ?? []).map((event) => ({
      event,
      key: `event:${event.id}`,
      kind: "event" as const,
    })),
    ...children,
    ...partnerIds.flatMap((personId) => {
      const death = personId ? deathOf(snapshot, personId) : undefined;
      return personId && death
        ? [
            {
              event: death,
              key: `partner:${personId}`,
              kind: "partner_death" as const,
              personId,
            },
          ]
        : [];
    }),
  ];
  const rows = unsorted
    .map((row, index) => ({ index, row, sort: chronoKey(row.event) }))
    .toSorted(
      (a, b) =>
        (a.sort ?? Number.MAX_SAFE_INTEGER) -
          (b.sort ?? Number.MAX_SAFE_INTEGER) || a.index - b.index
    )
    .map(({ row }) => ({
      ...row,
      yearsIn: difference(start, yearOfEvent(row.event)),
    }));
  return {
    agesAtMarriage: [
      ageAtWedding(snapshot, partnerIds[0], marriage),
      ageAtWedding(snapshot, partnerIds[1], marriage),
    ],
    childIds,
    childSpan:
      births.length > 1 ? Math.max(...births) - Math.min(...births) : null,
    diedYoung: children.filter((row) => row.kind === "child_death").length,
    end: ended?.end ?? null,
    marriage,
    partnerIds,
    rows,
    years: difference(start, ended?.year ?? null),
  };
};
