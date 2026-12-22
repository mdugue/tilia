import {
  birthOf,
  deathOf,
  marriageOf,
  unionEndOf,
  unionStartOf,
} from "@urahn/core";
import type { LifeEvent, TreeSnapshot, UnionEndType } from "@urahn/core";

import { partnerSlots } from "../../components/editors/family-label";
import { yearOfEvent } from "../../lib/event-year";
import { ADULT_YEARS } from "../person/relatives";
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
  /** What the union began with (D-113): its marriage, else its beginning. */
  start: LifeEvent | undefined;
  /** What it ended with while both lived: divorce, annulment, separation. */
  ending: (LifeEvent & { type: UnionEndType }) | undefined;
  /** How it ended, when that is known. */
  end: { reason: UnionEndType } | { reason: "death"; personId: string } | null;
  childIds: string[];
  rows: StoryRow[];
}

const difference = (from: number | null, to: number | null): number | null =>
  from !== null && to !== null && to >= from ? to - from : null;

interface UnionEnd {
  year: number;
  end: NonNullable<FamilyStory["end"]>;
}

/** The earlier of the recorded end and a partner's death, after the start. */
const endOfUnion = (
  snapshot: TreeSnapshot,
  ending: (LifeEvent & { type: UnionEndType }) | undefined,
  partnerIds: readonly (string | null)[],
  start: number | null
): UnionEnd | null => {
  const candidates: UnionEnd[] = [];
  const year = yearOfEvent(ending);
  if (ending && year !== null) {
    candidates.push({ end: { reason: ending.type }, year });
  }
  for (const personId of partnerIds) {
    const died = personId ? yearOfEvent(deathOf(snapshot, personId)) : null;
    if (personId && died !== null) {
      candidates.push({ end: { personId, reason: "death" }, year: died });
    }
  }
  const after = candidates.filter(
    (candidate) => start === null || candidate.year >= start
  );
  return after.toSorted((a, b) => a.year - b.year)[0] ?? null;
};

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
 * died young and of the partners, in order.
 * The spans between events are whole calendar years.
 */
export const buildFamilyStory = (
  snapshot: TreeSnapshot,
  familyId: string
): FamilyStory => {
  const partnerIds = partnerSlots(snapshot, familyId);
  const marriage = marriageOf(snapshot, familyId);
  const began = unionStartOf(snapshot, familyId);
  const ending = unionEndOf(snapshot, familyId);
  const startYear = yearOfEvent(began ?? marriage);
  const ended = endOfUnion(snapshot, ending, partnerIds, startYear);
  // A step-child who grew up here was not born to the union.
  const childIds = (snapshot.childrenByFamily.get(familyId) ?? [])
    .filter(
      (child) =>
        child.relationToPartner1 !== "step" &&
        child.relationToPartner2 !== "step"
    )
    .map((child) => child.childId);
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
      yearsIn: difference(startYear, yearOfEvent(row.event)),
    }));
  return {
    childIds,
    end: ended?.end ?? null,
    ending,
    marriage,
    partnerIds,
    rows,
    start: began,
  };
};
