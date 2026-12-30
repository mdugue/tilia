import {
  birthOf,
  deathOf,
  isChildOfUnion,
  marriageOf,
  partnershipOf,
  unionEndOf,
  unionSinceOf,
  unionStartOf,
  weddingOf,
} from "@urahn/core";
import type { LifeEvent, TreeSnapshot, UnionEndType } from "@urahn/core";

import { partnerSlots } from "../../components/editors/family-label";
import { yearOfEvent } from "../../lib/event-year";
import { ADULT_YEARS } from "../person/relatives";
import { ageAt, chronoKey } from "../person/timeline";

type StoryKind = "event" | "child_birth" | "child_death" | "partner_death";

export interface StoryRow {
  key: string;
  kind: StoryKind;
  event: LifeEvent;
  /** The child or partner the row is about; unset for the family's own events. */
  personId?: string;
  /** Whole years since the two were a couple; `null` before it or without dates. */
  yearsIn: number | null;
}

export interface FamilyStory {
  partnerIds: [string | null, string | null];
  /** The wedding, else what announced it. */
  marriage: LifeEvent | undefined;
  /** How the union began (D-113, D-186): as a couple, and by the wedding. */
  partnership: LifeEvent | undefined;
  wedding: LifeEvent | undefined;
  /** What it ended with while both lived: divorce, annulment, separation. */
  ending: (LifeEvent & { type: UnionEndType }) | undefined;
  /** What the two were: married, in a civil union, or a couple. */
  bond: UnionBond;
  /** Years from the start to the end or the first partner's death. */
  years: number | null;
  /** How it ended, when that is known. */
  end: { reason: UnionEndType } | { reason: "death"; personId: string } | null;
  /** Each partner's age in whole years at the wedding. */
  agesAtMarriage: [number | null, number | null];
  childIds: string[];
  /** Children known to have died before they came of age. */
  diedYoung: number;
  /** Years between the first and the last child's birth. */
  childSpan: number | null;
  /** What has a date, in order. */
  rows: StoryRow[];
  /** What has none: when it was is not known, only that it was. */
  undated: StoryRow[];
}

type UnionBond = "married" | "civil" | "together";

const difference = (from: number | null, to: number | null): number | null =>
  from !== null && to !== null && to >= from ? to - from : null;

interface UnionEnd {
  year: number;
  end: NonNullable<FamilyStory["end"]>;
}

/**
 * The earlier of the recorded end and a partner's death, after the start.
 * `null` for a divorce without a year: it ended some time before the death.
 */
const endOfUnion = (
  snapshot: TreeSnapshot,
  ending: FamilyStory["ending"],
  partnerIds: readonly (string | null)[],
  start: number | null
): UnionEnd | null => {
  const candidates: UnionEnd[] = [];
  if (ending) {
    const year = yearOfEvent(ending);
    if (year === null) {
      return null;
    }
    candidates.push({ end: { reason: ending.type }, year });
  }
  const deaths = partnerIds.flatMap((personId) => {
    const death = personId && deathOf(snapshot, personId);
    return death ? [{ personId, year: yearOfEvent(death) }] : [];
  });
  const dated = deaths.flatMap(({ personId, year: died }): UnionEnd[] =>
    died === null ? [] : [{ end: { personId, reason: "death" }, year: died }]
  );
  // Two are dead and one death names no year: who died first is not known.
  if (dated.length === deaths.length) {
    candidates.push(...dated);
  }
  const after = candidates.filter(
    (candidate) => start === null || candidate.year >= start
  );
  return after.toSorted((a, b) => a.year - b.year)[0] ?? null;
};

const bondOf = (
  snapshot: TreeSnapshot,
  familyId: string,
  wedding: LifeEvent | undefined
): UnionBond => {
  const type = snapshot.families.get(familyId)?.type;
  if (type === "civil_union") {
    return "civil";
  }
  return type === "marriage" || wedding ? "married" : "together";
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
  const wedding = weddingOf(snapshot, familyId);
  const bond = bondOf(snapshot, familyId, wedding);
  const ending = unionEndOf(snapshot, familyId);
  // Years married count from the wedding only: a couple of 1998 whose
  // wedding has no date was not married since 1998.
  const began =
    bond === "together" ? unionStartOf(snapshot, familyId) : wedding;
  const startYear = yearOfEvent(began ?? marriage);
  // The years as a couple count from the first day, not from the wedding.
  const sinceYear = yearOfEvent(unionSinceOf(snapshot, familyId)) ?? startYear;
  const ended = endOfUnion(snapshot, ending, partnerIds, startYear);
  // Whoever only grew up here is no child of the union.
  const childIds = (snapshot.childrenByFamily.get(familyId) ?? [])
    .filter((child) => isChildOfUnion(snapshot, child))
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
      const death = personId && deathOf(snapshot, personId);
      return death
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
    .flatMap((row) => {
      const sort = chronoKey(row.event);
      return sort === null ? [] : [{ row, sort }];
    })
    .toSorted((a, b) => a.sort - b.sort)
    .map(({ row }) => ({
      ...row,
      yearsIn: difference(sinceYear, yearOfEvent(row.event)),
    }));
  return {
    agesAtMarriage: [
      ageAtWedding(snapshot, partnerIds[0], marriage),
      ageAtWedding(snapshot, partnerIds[1], marriage),
    ],
    bond,
    childIds,
    childSpan:
      births.length > 1 ? Math.max(...births) - Math.min(...births) : null,
    diedYoung: children.filter((row) => row.kind === "child_death").length,
    end: ended?.end ?? null,
    ending,
    marriage,
    partnerIds,
    partnership: partnershipOf(snapshot, familyId),
    rows,
    undated: unsorted.flatMap((row) =>
      chronoKey(row.event) === null ? [{ ...row, yearsIn: null }] : []
    ),
    wedding,
    years: difference(startYear, ended?.year ?? null),
  };
};
