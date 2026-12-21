import { eventParticipants, events, personNames, persons } from "../schema";
import type { Sex } from "../schema";
import { buildSnapshot } from "../snapshot/build";
import type {
  EventParticipant,
  LifeEvent,
  PersonName,
  TreeRows,
  TreeSnapshot,
} from "../snapshot/types";
import { applyActions, recordAction, replayActions } from "../store/draft";
import type { DraftAction } from "../store/draft";
import { mergePersons, moveLinks } from "../store/merge";
import { canMergeFamilies, mergeFamilies } from "../store/merge-families";
import type { Tx } from "../store/tx";

/*
 * Two records of one person become one together with what hangs on them
 * (D-135): the relatives entered twice, the families that are then the same,
 * and the names and events both records state. Nothing that differs is
 * dropped: what is not chosen stays as a further name or event.
 */

export interface MergedPair {
  keepId: string;
  otherId: string;
}

export interface DuplicateMerge extends MergedPair {
  /** Relatives who are one person as well. */
  relatives: readonly MergedPair[];
  /** The name that leads; the main name of the person kept without one. */
  nameId?: string | null;
  /** For each kind of event both state differently, the one that leads. */
  eventIds?: readonly string[];
  primaryMediaId?: string | null;
  sex?: Sex;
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

const PARTICIPANT_DETAILS = [
  "personPhrase",
  "age",
  "roleDetail",
  "note",
  "extensions",
] as const satisfies readonly (keyof EventParticipant)[];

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
  private rows: TreeRows;
  private readonly now: number;

  constructor(rows: TreeRows, now: number) {
    this.rows = rows;
    this.now = now;
    this.snapshot = buildSnapshot(rows);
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

/** Whoever took part in the event that goes and is not yet at the other. */
const participantsToMove = (
  snapshot: TreeSnapshot,
  goneId: string,
  keptId: string
): { moved: EventParticipant[]; dropped: EventParticipant[] } | null => {
  const there = snapshot.participantsByEvent.get(keptId) ?? [];
  const moved: EventParticipant[] = [];
  const dropped: EventParticipant[] = [];
  for (const entry of snapshot.participantsByEvent.get(goneId) ?? []) {
    const twin = there.find(
      (other) =>
        other.personId === entry.personId &&
        other.role === entry.role &&
        (entry.personId !== null || other.personPhrase === entry.personPhrase)
    );
    if (!twin) {
      moved.push(entry);
    } else if (addsNothing(entry, twin, PARTICIPANT_DETAILS)) {
      dropped.push(entry);
    } else {
      return null;
    }
  }
  return { dropped, moved };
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
  for (const entry of people.dropped) {
    tx.remove(eventParticipants, entry.id);
  }
  for (const entry of people.moved) {
    tx.update(eventParticipants, entry.id, { eventId: kept.id });
  }
  moveLinks(tx, snapshot, "event", kept.id, gone.id);
  tx.update(events, kept.id, {
    isPrimary: kept.isPrimary || gone.isPrimary,
    uid: kept.uid ?? gone.uid,
  });
  tx.remove(events, gone.id);
  return true;
};

/** Makes one event of two where one of them says nothing of its own. */
const foldEvents = (
  steps: Steps,
  keptIds: readonly string[],
  otherIds: readonly string[]
): void => {
  const kept = new Set(keptIds);
  for (const otherId of otherIds) {
    if (kept.has(otherId)) {
      continue;
    }
    steps.run((tx, snapshot) => {
      const other = snapshot.events.get(otherId);
      for (const keptId of kept) {
        const here = snapshot.events.get(keptId);
        if (!other || !here) {
          continue;
        }
        if (
          eventSaysNoMore(other, here) &&
          foldEvent(tx, snapshot, other, here)
        ) {
          return;
        }
        if (
          eventSaysNoMore(here, other) &&
          foldEvent(tx, snapshot, here, other)
        ) {
          kept.delete(keptId);
          return;
        }
      }
    });
  }
};

const foldName = (
  tx: Tx,
  snapshot: TreeSnapshot,
  gone: PersonName,
  kept: PersonName
): void => {
  moveLinks(tx, snapshot, "name", kept.id, gone.id);
  tx.update(personNames, kept.id, {
    isPrimary: kept.isPrimary || gone.isPrimary,
  });
  tx.remove(personNames, gone.id);
};

const foldNames = (
  steps: Steps,
  keptIds: readonly string[],
  otherIds: readonly string[]
): void => {
  const kept = new Set(keptIds);
  for (const otherId of otherIds) {
    steps.run((tx, snapshot) => {
      const other = snapshot.names.get(otherId);
      for (const keptId of kept) {
        const here = snapshot.names.get(keptId);
        if (!other || !here) {
          continue;
        }
        if (nameSaysNoMore(other, here)) {
          foldName(tx, snapshot, other, here);
          return;
        }
        if (nameSaysNoMore(here, other)) {
          foldName(tx, snapshot, here, other);
          kept.delete(keptId);
          return;
        }
      }
    });
  }
};

const mergePair = (steps: Steps, { keepId, otherId }: MergedPair): void => {
  const { snapshot } = steps;
  const namesOf = (id: string) =>
    (snapshot.namesByPerson.get(id) ?? []).map((name) => name.id);
  const before = {
    events: [ownEvents(snapshot, keepId), ownEvents(snapshot, otherId)],
    names: [namesOf(keepId), namesOf(otherId)],
  } as const;
  steps.run((tx, now) => {
    mergePersons(tx, now, keepId, otherId);
  });
  foldEvents(steps, ...before.events);
  foldNames(steps, ...before.names);
};

const partnerIds = (snapshot: TreeSnapshot, familyId: string): string[] =>
  (snapshot.partnersByFamily.get(familyId) ?? []).map((row) => row.personId);

/** A child of both families, by one and the same kind of parentage. */
const shareChild = (snapshot: TreeSnapshot, a: string, b: string): boolean => {
  const children = new Map(
    (snapshot.childrenByFamily.get(a) ?? []).map((row) => [row.childId, row])
  );
  return (snapshot.childrenByFamily.get(b) ?? []).some((row) => {
    const other = children.get(row.childId);
    return (
      other !== undefined &&
      new Set([
        row.relationToPartner1,
        row.relationToPartner2,
        other.relationToPartner1,
        other.relationToPartner2,
      ]).size === 1
    );
  });
};

/**
 * Two families are one: the same couple (D-120), or a parent recorded
 * alone in the one whose child is the couple's in the other.
 */
const areOneFamily = (
  snapshot: TreeSnapshot,
  a: string,
  b: string
): boolean => {
  const [first, second] = [partnerIds(snapshot, a), partnerIds(snapshot, b)];
  const [fewer, more] =
    first.length <= second.length ? [first, second] : [second, first];
  return (
    canMergeFamilies(snapshot, a, b) &&
    fewer.every((id) => more.includes(id)) &&
    (fewer.length === 2 || shareChild(snapshot, a, b))
  );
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
  personIds: readonly string[]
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
      mergeFamilies(tx, snapshot, keepId, [otherId]);
    });
    foldEvents(steps, kept, others);
  }
};

/** Puts the chosen name, events, portrait and sex first. */
const applyChoices = (steps: Steps, merge: DuplicateMerge): void => {
  const { keepId, nameId, eventIds = [], primaryMediaId, sex } = merge;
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
    for (const chosen of own.filter((event) => eventIds.includes(event.id))) {
      for (const event of own) {
        const leads = event.id === chosen.id;
        if (event.type === chosen.type && event.isPrimary !== leads) {
          tx.update(events, event.id, { isPrimary: leads });
        }
      }
    }
    if (primaryMediaId !== undefined || sex !== undefined) {
      tx.update(persons, keepId, { primaryMediaId, sex });
    }
  });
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
  const pairs = [...merge.relatives, merge];
  const ids = pairs.flatMap((pair) => [pair.keepId, pair.otherId]);
  if (new Set(ids).size !== ids.length) {
    throw new Error("mergeDuplicate needs each person in one pair only");
  }
  const steps = new Steps(rows, tx.now);
  for (const pair of pairs) {
    mergePair(steps, pair);
  }
  mergeSameFamilies(
    steps,
    pairs.map((pair) => pair.keepId)
  );
  applyChoices(steps, merge);
  replayActions(tx, steps.actions);
};
