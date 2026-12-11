import { birthOf, deathOf, unionEndOf, unionStartOf } from "@urahn/core";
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
  /** What the union began with (D-113): its marriage, else its beginning. */
  start: LifeEvent | undefined;
  /** What it ended with while both lived: divorce, annulment, separation. */
  ending: LifeEvent | undefined;
  /** What the two were: married, in a civil union, or a couple. */
  bond: UnionBond;
  /** Years from the start to the end or the first partner's death. */
  years: number | null;
  /** How it ended, when that is known. */
  end: { reason: EndReason } | { reason: "death"; personId: string } | null;
  /** Each partner's age in whole years at the wedding. */
  agesAtMarriage: [number | null, number | null];
  childIds: string[];
  /** Children known to have died before they came of age. */
  diedYoung: number;
  /** Years between the first and the last child's birth. */
  childSpan: number | null;
  rows: StoryRow[];
}

export type UnionBond = "married" | "civil" | "together";
export type EndReason = "divorce" | "annulment" | "separation";

const END_REASONS: Partial<Record<LifeEvent["type"], EndReason>> = {
  annulment: "annulment",
  divorce: "divorce",
  separation: "separation",
};

const difference = (from: number | null, to: number | null): number | null =>
  from !== null && to !== null && to >= from ? to - from : null;

interface UnionEnd {
  year: number;
  end: NonNullable<FamilyStory["end"]>;
}

/** The earlier of the recorded end and a partner's death, after the start. */
const endOfUnion = (
  snapshot: TreeSnapshot,
  ending: LifeEvent | undefined,
  partnerIds: readonly (string | null)[],
  start: number | null
): UnionEnd | null => {
  const candidates: UnionEnd[] = [];
  const year = yearOfEvent(ending);
  const reason = ending ? END_REASONS[ending.type] : undefined;
  if (reason && year !== null) {
    candidates.push({ end: { reason }, year });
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

const bondOf = (
  snapshot: TreeSnapshot,
  familyId: string,
  start: LifeEvent | undefined
): UnionBond => {
  const type = snapshot.families.get(familyId)?.type;
  if (type === "civil_union") {
    return "civil";
  }
  return type === "marriage" || start?.type === "marriage"
    ? "married"
    : "together";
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
  const began = unionStartOf(snapshot, familyId);
  const ending = unionEndOf(snapshot, familyId);
  const start = yearOfEvent(began ?? marriage);
  const ended = endOfUnion(snapshot, ending, partnerIds, start);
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
    bond: bondOf(snapshot, familyId, began),
    childIds,
    childSpan:
      births.length > 1 ? Math.max(...births) - Math.min(...births) : null,
    diedYoung: children.filter((row) => row.kind === "child_death").length,
    end: ended?.end ?? null,
    ending,
    marriage,
    partnerIds,
    rows,
    start: began,
    years: difference(start, ended?.year ?? null),
  };
};
