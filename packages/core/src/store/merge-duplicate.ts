import {
  eventParticipants,
  events,
  familyChildren,
  personNames,
  persons,
} from "../schema";
import type { Sex } from "../schema";
import { buildSnapshot } from "../snapshot/build";
import { familyIdsAround } from "../snapshot/selectors";
import type {
  EventParticipant,
  FamilyChild,
  LifeEvent,
  PersonName,
  TreeRows,
  TreeSnapshot,
} from "../snapshot/types";
import { ChildTies, tieKey } from "./child-ties";
import type { TieAnswer, TieClash } from "./child-ties";
import { applyActions, recordAction, replayActions } from "./draft";
import type { DraftAction } from "./draft";
import { mergePersons } from "./merge";
import type { MergedPair } from "./merge";
import { canMergeFamilies, foldChild, mergeFamilies } from "./merge-families";
import { foldInto, LinkMover, participantForBoth } from "./merge-links";
import type { Tx } from "./tx";

/*
 * Two records of one person become one together with what hangs on them
 * (D-135): the relatives entered twice, the families that are then the same,
 * and the names and events both records state. Nothing that differs is
 * dropped: what is not chosen stays as a further name or event.
 */

export interface DuplicateMerge extends MergedPair {
  /** Relatives who are one person as well. */
  relatives: readonly MergedPair[];
  /** The name that leads; the main name of the person kept without one. */
  nameId?: string | null;
  /** For each kind of event both state differently, the one that leads. */
  eventIds?: readonly string[];
  primaryMediaId?: string | null;
  sex?: Sex;
  /** The ties of children that are right where two records differ. */
  ties?: readonly TieAnswer[];
}

/** Details of an event; two events that share them say the same. */
const EVENT_DETAILS = [
  "dateValue",
  "placeId",
  "value",
  "description",
  "cause",
  "agency",
  "address",
  "customLabel",
  "gedcomTag",
  "extensions",
] as const satisfies readonly (keyof LifeEvent)[];

const NAME_DETAILS = [
  "prefix",
  "given",
  "callName",
  "nickname",
  "surnamePrefix",
  "surname",
  "suffix",
  "forms",
  "language",
  "withhold",
  "dateValue",
  "extensions",
] as const satisfies readonly (keyof PersonName)[];

const textOf = (value: unknown): string => {
  if (value === null || value === undefined) {
    return "";
  }
  return typeof value === "string" ? value.trim() : JSON.stringify(value);
};

/** Each detail of `other` is missing or the same as in `fuller`. */
const addsNothing = <T>(
  other: T,
  fuller: T,
  details: readonly (keyof T)[]
): boolean =>
  details.every((key) => {
    const value = textOf(other[key]);
    return value === "" || value === textOf(fuller[key]);
  });

/** `other` states nothing about the event that `fuller` does not. */
export const eventSaysNoMore = (other: LifeEvent, fuller: LifeEvent): boolean =>
  other.type === fuller.type &&
  other.isNegated === fuller.isNegated &&
  addsNothing(other, fuller, EVENT_DETAILS);

export const nameSaysNoMore = (
  other: PersonName,
  fuller: PersonName
): boolean =>
  other.type === fuller.type &&
  other.surnameFirst === fuller.surnameFirst &&
  addsNothing(other, fuller, NAME_DETAILS);

/** Writes in steps, each seeing the tree as the ones before left it. */
class Steps {
  readonly actions: DraftAction[] = [];
  snapshot: TreeSnapshot;
  /** Rows that became one with another, and which one that is. */
  readonly foldedInto = new Map<string, string>();
  private rows: TreeRows;
  private readonly now: number;

  constructor(rows: TreeRows, now: number) {
    this.rows = rows;
    this.now = now;
    this.snapshot = buildSnapshot(rows);
  }

  /** The row that says now what this one said at first. */
  standsFor(id: string): string {
    const next = this.foldedInto.get(id);
    return next === undefined ? id : this.standsFor(next);
  }

  run(build: (tx: Tx, snapshot: TreeSnapshot) => void): void {
    const { action } = recordAction((tx) => {
      build(tx, this.snapshot);
    }, this.now);
    if (action.ops.length > 0) {
      this.actions.push(action);
      this.rows = applyActions(this.rows, [action]);
      this.snapshot = buildSnapshot(this.rows);
    }
  }
}

const ownEvents = (snapshot: TreeSnapshot, personId: string): string[] =>
  (snapshot.participationsByPerson.get(personId) ?? [])
    .filter((entry) => entry.role === "principal")
    .map((entry) => entry.eventId);

const familyEvents = (snapshot: TreeSnapshot, familyId: string): string[] =>
  (snapshot.eventsByFamily.get(familyId) ?? []).map((event) => event.id);

const isSameParticipant = (a: EventParticipant, b: EventParticipant): boolean =>
  a.personId === b.personId &&
  a.role === b.role &&
  (b.personId !== null || a.personPhrase === b.personPhrase);

const participantTwin = (there: EventParticipant[], entry: EventParticipant) =>
  foldInto(
    there,
    entry,
    (kept) => isSameParticipant(kept, entry),
    participantForBoth
  );

interface TakingPart {
  moved: EventParticipant[];
  /** Who stands at both events: one row speaks for the two. */
  folded: {
    entry: EventParticipant;
    into: NonNullable<ReturnType<typeof participantTwin>>;
  }[];
}

/** Who comes along from the event that goes; `null` where two contradict. */
const participantsToMove = (
  snapshot: TreeSnapshot,
  goneId: string,
  keptId: string
): TakingPart | null => {
  const there = [...(snapshot.participantsByEvent.get(keptId) ?? [])];
  const people: TakingPart = { folded: [], moved: [] };
  for (const entry of snapshot.participantsByEvent.get(goneId) ?? []) {
    const into = participantTwin(there, entry);
    if (into) {
      people.folded.push({ entry, into });
    } else if (there.some((kept) => isSameParticipant(kept, entry))) {
      return null;
    } else {
      people.moved.push(entry);
    }
  }
  return people;
};

const foldEvent = (
  tx: Tx,
  snapshot: TreeSnapshot,
  gone: LifeEvent,
  kept: LifeEvent
): boolean => {
  const people = participantsToMove(snapshot, gone.id, kept.id);
  if (!people) {
    return false;
  }
  for (const { entry, into } of people.folded) {
    if (into.patch) {
      tx.update(eventParticipants, into.id, into.patch);
    }
    tx.remove(eventParticipants, entry.id);
  }
  for (const entry of people.moved) {
    tx.update(eventParticipants, entry.id, { eventId: kept.id });
  }
  new LinkMover(tx, snapshot).all("event", gone.id, kept.id);
  tx.update(events, kept.id, {
    isPrimary: kept.isPrimary || gone.isPrimary,
    uid: kept.uid ?? gone.uid,
  });
  tx.remove(events, gone.id);
  return true;
};

const foldName = (
  tx: Tx,
  snapshot: TreeSnapshot,
  gone: PersonName,
  kept: PersonName
): boolean => {
  new LinkMover(tx, snapshot).all("name", gone.id, kept.id);
  tx.update(personNames, kept.id, {
    isPrimary: kept.isPrimary || gone.isPrimary,
  });
  tx.remove(personNames, gone.id);
  return true;
};

/** How rows of one kind become one, where one of two adds nothing. */
interface Folding<T> {
  rowsOf: (snapshot: TreeSnapshot) => ReadonlyMap<string, T>;
  saysNoMore: (other: T, fuller: T) => boolean;
  /** Whether it could be done; the two stay apart otherwise. */
  fold: (tx: Tx, snapshot: TreeSnapshot, gone: T, kept: T) => boolean;
}

const EVENTS: Folding<LifeEvent> = {
  fold: foldEvent,
  rowsOf: (snapshot) => snapshot.events,
  saysNoMore: eventSaysNoMore,
};

const NAMES: Folding<PersonName> = {
  fold: foldName,
  rowsOf: (snapshot) => snapshot.names,
  saysNoMore: nameSaysNoMore,
};

/** Makes one row of two where one of them says nothing of its own. */
const foldAlike = <T>(
  steps: Steps,
  { rowsOf, saysNoMore, fold }: Folding<T>,
  keptIds: readonly string[],
  otherIds: readonly string[]
): void => {
  const kept = new Set(keptIds);
  for (const otherId of otherIds.filter((id) => !kept.has(id))) {
    steps.run((tx, snapshot) => {
      const rows = rowsOf(snapshot);
      const other = rows.get(otherId);
      if (!other) {
        return;
      }
      for (const keptId of kept) {
        const here = rows.get(keptId);
        if (!here) {
          continue;
        }
        if (saysNoMore(other, here) && fold(tx, snapshot, other, here)) {
          steps.foldedInto.set(otherId, keptId);
          return;
        }
        if (saysNoMore(here, other) && fold(tx, snapshot, here, other)) {
          steps.foldedInto.set(keptId, otherId);
          kept.delete(keptId);
          kept.add(otherId);
          return;
        }
      }
    });
  }
};

const mergePair = (
  steps: Steps,
  { keepId, otherId }: MergedPair,
  ties: ChildTies
): void => {
  const { snapshot } = steps;
  const namesOf = (id: string) =>
    (snapshot.namesByPerson.get(id) ?? []).map((name) => name.id);
  const before = {
    events: [ownEvents(snapshot, keepId), ownEvents(snapshot, otherId)],
    names: [namesOf(keepId), namesOf(otherId)],
  } as const;
  steps.run((tx, now) => {
    mergePersons(tx, now, keepId, otherId, ties);
  });
  foldAlike(steps, EVENTS, ...before.events);
  foldAlike(steps, NAMES, ...before.names);
};

const partnerIds = (snapshot: TreeSnapshot, familyId: string): string[] =>
  (snapshot.partnersByFamily.get(familyId) ?? []).map((row) => row.personId);

const childrenIn = (
  snapshot: TreeSnapshot,
  familyId: string
): readonly FamilyChild[] => snapshot.childrenByFamily.get(familyId) ?? [];

interface SharedChild {
  row: FamilyChild;
  /** The same child in the family with more partners. */
  twin: FamilyChild;
}

/**
 * The children of `fewer` who are also in `more`, the family that names the
 * same partners or one more. A couple has to be both parents in one way:
 * where one of them is a step-parent, the parent recorded alone stands for
 * the union the child comes from. Whether the two records agree on the tie
 * to the parent they share is no matter here; that is asked (`ChildTies`).
 */
const sharedChildren = (
  snapshot: TreeSnapshot,
  fewer: string,
  more: string
): SharedChild[] => {
  const isCouple = partnerIds(snapshot, more).length === 2;
  const others = new Map(
    childrenIn(snapshot, more).map((row) => [row.childId, row])
  );
  return childrenIn(snapshot, fewer).flatMap((row) => {
    const twin = others.get(row.childId);
    return twin &&
      (!isCouple || twin.relationToPartner1 === twin.relationToPartner2)
      ? [{ row, twin }]
      : [];
  });
};

/**
 * Two families are one: the same couple (D-120), the same parent alone with
 * a child in both, or a parent recorded alone whose children are all the
 * couple's in the other. A child only the parent alone has keeps the two
 * apart: nobody said who its other parent is.
 */
const areOneFamily = (
  snapshot: TreeSnapshot,
  a: string,
  b: string
): boolean => {
  const [ofA, ofB] = [partnerIds(snapshot, a), partnerIds(snapshot, b)];
  const [fewer, more] = ofA.length <= ofB.length ? [a, b] : [b, a];
  const partners = partnerIds(snapshot, more);
  const isWithin = partnerIds(snapshot, fewer).every((id) =>
    partners.includes(id)
  );
  if (!isWithin || !canMergeFamilies(snapshot, a, b)) {
    return false;
  }
  const shared = sharedChildren(snapshot, fewer, more).length;
  return ofA.length === ofB.length
    ? partners.length === 2 || shared > 0
    : shared > 0 && shared === childrenIn(snapshot, fewer).length;
};

/** The next two families around these persons that are one. */
const nextFamilies = (
  snapshot: TreeSnapshot,
  personIds: readonly string[]
): MergedPair | null => {
  for (const personId of personIds) {
    for (const ids of [
      snapshot.familiesByPartner.get(personId) ?? [],
      (snapshot.familiesByChild.get(personId) ?? []).map((row) => row.familyId),
    ]) {
      const sorted = [...new Set(ids)].toSorted(
        (a, b) =>
          partnerIds(snapshot, b).length - partnerIds(snapshot, a).length ||
          a.localeCompare(b)
      );
      for (const [index, keepId] of sorted.entries()) {
        const otherId = sorted
          .slice(index + 1)
          .find((id) => areOneFamily(snapshot, keepId, id));
        if (otherId) {
          return { keepId, otherId };
        }
      }
    }
  }
  return null;
};

const mergeSameFamilies = (
  steps: Steps,
  personIds: readonly string[],
  ties: ChildTies
): void => {
  for (
    let pair = nextFamilies(steps.snapshot, personIds);
    pair;
    pair = nextFamilies(steps.snapshot, personIds)
  ) {
    const { keepId, otherId } = pair;
    const kept = familyEvents(steps.snapshot, keepId);
    const others = familyEvents(steps.snapshot, otherId);
    steps.run((tx, snapshot) => {
      mergeFamilies(tx, snapshot, keepId, [otherId], ties);
    });
    foldAlike(steps, EVENTS, kept, others);
  }
};

/**
 * Where a parent recorded alone stays apart from the couple for the sake of
 * other children, a child of both is the couple's only: the parentage is
 * stated there in full.
 */
const settleParentage = (
  steps: Steps,
  personIds: readonly string[],
  ties: ChildTies
): void => {
  const familyIds = new Set(
    personIds.flatMap((id) => steps.snapshot.familiesByPartner.get(id) ?? [])
  );
  for (const aloneId of familyIds) {
    for (const coupleId of familyIds) {
      steps.run((tx, snapshot) => {
        const alone = partnerIds(snapshot, aloneId);
        const couple = partnerIds(snapshot, coupleId);
        if (
          alone.length !== 1 ||
          couple.length !== 2 ||
          !alone.every((id) => couple.includes(id))
        ) {
          return;
        }
        for (const { row, twin } of sharedChildren(
          snapshot,
          aloneId,
          coupleId
        )) {
          foldChild(tx, snapshot, row, twin, ties);
        }
      });
    }
  }
};

/**
 * Writes the ties the user says are right, once every family that is one has
 * become one: which those are does not hang on the answers, so what was
 * asked ahead is what the merge finds.
 */
const applyTies = (
  steps: Steps,
  ties: ChildTies,
  answers: readonly TieAnswer[]
): void => {
  const right = new Map(
    answers.map((answer) => [tieKey(answer), answer.relation])
  );
  steps.run((tx, snapshot) => {
    for (const clash of ties.clashes) {
      const relation = right.get(tieKey(clash));
      const settledAt = ties.rowsOf(clash);
      const rows = (snapshot.familiesByChild.get(clash.childId) ?? []).filter(
        (row) => relation && settledAt.has(row.id)
      );
      for (const row of rows) {
        const slot = snapshot.partnersByFamily
          .get(row.familyId)
          ?.find((partner) => partner.personId === clash.parentId)?.slot;
        const column = slot === 2 ? "relationToPartner2" : "relationToPartner1";
        if (slot && row[column] !== relation) {
          tx.update(familyChildren, row.id, { [column]: relation });
        }
      }
    }
  });
};

/** Puts the chosen name, events, portrait and sex first. */
const applyChoices = (steps: Steps, merge: DuplicateMerge): void => {
  const { keepId, primaryMediaId, sex } = merge;
  const nameId = merge.nameId ? steps.standsFor(merge.nameId) : null;
  const eventIds = new Set(
    (merge.eventIds ?? []).map((id) => steps.standsFor(id))
  );
  steps.run((tx, snapshot) => {
    const names = snapshot.namesByPerson.get(keepId) ?? [];
    if (nameId && names.some((name) => name.id === nameId)) {
      for (const name of names) {
        if (name.isPrimary !== (name.id === nameId)) {
          tx.update(personNames, name.id, { isPrimary: name.id === nameId });
        }
      }
    }
    const own = ownEvents(snapshot, keepId).flatMap((id) => {
      const event = snapshot.events.get(id);
      return event ? [event] : [];
    });
    for (const event of own) {
      const chosen = own.find(
        ({ id, type }) => type === event.type && eventIds.has(id)
      );
      if (chosen && event.isPrimary !== (event === chosen)) {
        tx.update(events, event.id, { isPrimary: event === chosen });
      }
    }
    if (primaryMediaId !== undefined || sex !== undefined) {
      tx.update(persons, keepId, { primaryMediaId, sex });
    }
  });
};

/** The steps of a merge up to what the user decides, and which ties differ. */
const mergedSteps = (
  rows: TreeRows,
  merge: Pick<DuplicateMerge, "keepId" | "otherId" | "relatives">,
  now: number
): { steps: Steps; ties: ChildTies } => {
  const pairs = [...merge.relatives, merge];
  const ids = pairs.flatMap((pair) => [pair.keepId, pair.otherId]);
  if (new Set(ids).size !== ids.length) {
    throw new Error("mergeDuplicate needs each person in one pair only");
  }
  const steps = new Steps(rows, now);
  const ties = new ChildTies(
    [],
    new Map(pairs.map((pair) => [pair.otherId, pair.keepId]))
  );
  for (const pair of pairs) {
    mergePair(steps, pair, ties);
  }
  const kept = pairs.map((pair) => pair.keepId);
  mergeSameFamilies(steps, kept, ties);
  settleParentage(steps, kept, ties);
  return { steps, ties };
};

/** Whether any family around these persons knows two kinds of parentage. */
const knowsTwoTies = (
  snapshot: TreeSnapshot,
  personIds: readonly string[]
): boolean => {
  const known = new Set(
    personIds
      .flatMap((id) => familyIdsAround(snapshot, id))
      .flatMap((familyId) => childrenIn(snapshot, familyId))
      .flatMap((row) => [row.relationToPartner1, row.relationToPartner2])
  );
  known.delete("unknown");
  return known.size > 1;
};

/** The rows a tie hangs on. Without names and events there is little to do. */
const tieRows = (rows: TreeRows): TreeRows => ({
  ...rows,
  associations: [],
  citationLinks: [],
  citations: [],
  eventParticipants: [],
  events: [],
  media: [],
  mediaLinks: [],
  names: [],
  notes: [],
  placeNames: [],
  places: [],
  repositories: [],
  sources: [],
});

/**
 * Where the records say different things about a child of the families that
 * become one, before merging. `snapshot` is what `rows` make.
 */
export const duplicateTieClashes = (
  rows: TreeRows,
  snapshot: TreeSnapshot,
  merge: Pick<DuplicateMerge, "keepId" | "otherId" | "relatives">
): TieClash[] => {
  const ids = [...merge.relatives, merge].flatMap((pair) => [
    pair.keepId,
    pair.otherId,
  ]);
  if (!knowsTwoTies(snapshot, ids)) {
    return [];
  }
  return mergedSteps(tieRows(rows), merge, 0).ties.clashes;
};

/**
 * Merges two records of a person as one undoable change: first the
 * relatives named as recorded twice, then the person, then the families
 * that are one by that, and last the choices. `rows` is the tree as stored.
 */
export const mergeDuplicate = (
  tx: Tx,
  rows: TreeRows,
  merge: DuplicateMerge
): void => {
  const { steps, ties } = mergedSteps(rows, merge, tx.now);
  applyTies(steps, ties, merge.ties ?? []);
  applyChoices(steps, merge);
  replayActions(tx, steps.actions);
};
