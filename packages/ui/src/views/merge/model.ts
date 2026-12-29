import {
  branchesOf,
  gainsOf,
  leadKey,
  pairingDoubts,
  planMerge,
  principalEvent,
  primaryName,
  recordKey,
} from "@urahn/core";
import type {
  Conflict,
  IncomingTree,
  MergePlan,
  NewBranch,
  PairingDoubt,
  PersonGains,
  PersonPair,
  TreeSnapshot,
} from "@urahn/core";

import { mergeOptionsFor, pairingFor } from "../../state/merging";
import type {
  MergeAnswers,
  MergeTexts,
  Merging,
  Pairing,
  SharedBase,
} from "../../state/merging";
import { LIFE_EVENTS } from "../sanity/compare";

/** A person of the file who may be someone here. */
export interface Question extends PairingDoubt {
  xref: string;
  /** Who they are now, by the user's answer or found through one. */
  pairedTo: string | null;
  isOpen: boolean;
}

/** A value both sides state in their own way; both are kept. */
export interface Difference {
  /** Under which the choice is kept (`leadKey`). */
  key: string;
  kind: "name" | (typeof LIFE_EVENTS)[number];
  /** Row ids of the name or event here and in the file. */
  hereId: string;
  incomingId: string;
}

/** A person here and what the file brings to them. */
export interface KnownPerson {
  pair: PersonPair;
  /** The record of the file, to say that it is someone else. */
  xref: string | null;
  gains: PersonGains | null;
  removals: { names: string[]; events: string[] } | null;
  differences: Difference[];
  /**
   * Changed in the file since the last common state (D-115), perhaps here
   * too, and whether that is taken.
   */
  change: { isTaken: boolean; isOnBoth: boolean } | null;
}

/** A person, a union or a record here that only one side can be right about. */
export interface DifferingRecord {
  key: string;
  conflicts: Conflict[];
  /** The persons here it is about, none for a place or a source. */
  personIds: string[];
}

/** New persons who belong together; a search leaves some of them. */
export interface ListedBranch extends NewBranch {
  /** How many they are without a search. */
  size: number;
}

/** What a file brings, sorted by what there is to decide about it. */
export interface MergeModel {
  pairs: readonly PersonPair[];
  plan: MergePlan;
  questions: Question[];
  differing: DifferingRecord[];
  /** Persons the user said are someone here, without being asked. */
  assigned: (PersonPair & { xref: string })[];
  branches: ListedBranch[];
  /** New persons that are taken, but for those a question is open about. */
  newCount: number;
  known: KnownPerson[];
  /** Persons here something changes for. */
  changedIds: string[];
  /** Persons here the file has nothing new about, and those set apart. */
  same: KnownPerson[];
  sameCount: number;
  deletedIds: string[];
  onlyHere: number;
  sourcesAdded: number;
  /** Something comes in or changes that is about no person here. */
  hasOtherNews: boolean;
  stayDeleted: number;
}

type MergeInput = Pick<Merging, "answers" | "citeFile" | "incoming">;

/** Who the persons of the file are here, and about whom that is open. */
export interface Reading extends Pairing {
  doubts: readonly PairingDoubt[];
  /** The pairs there would be if the user had set nobody apart. */
  joined: readonly PersonPair[];
}

export const readingOf = (
  here: TreeSnapshot,
  incoming: IncomingTree,
  answers: Pick<MergeAnswers, "apart" | "same">,
  shared: SharedBase | null
): Reading => {
  const comparison = shared?.comparison ?? null;
  const pairing = pairingFor(here, incoming, answers, comparison);
  const { apart, pairs } = pairing;
  const joined =
    answers.apart.size > 0
      ? pairingFor(
          here,
          incoming,
          { apart: new Set(), same: answers.same },
          comparison
        ).pairs
      : pairs;
  return {
    ...pairing,
    doubts: pairingDoubts(here, incoming.snapshot, pairs, apart),
    joined,
  };
};

const differencesOf = (
  here: TreeSnapshot,
  incoming: TreeSnapshot,
  personId: string,
  gains: PersonGains,
  /** The names and events here that the import removes. */
  gone: ReadonlySet<string>
): Difference[] => {
  const differences: Difference[] = [];
  const nameHere = primaryName(here, personId);
  const nameThere = gains.names
    .map((id) => incoming.names.get(id))
    .find((name) => name?.isPrimary);
  if (nameHere && nameThere && !gone.has(nameHere.id)) {
    differences.push({
      hereId: nameHere.id,
      incomingId: nameThere.id,
      key: leadKey(personId, "name"),
      kind: "name",
    });
  }
  const added = gains.events.map((id) => incoming.events.get(id));
  for (const kind of LIFE_EVENTS) {
    const eventHere = principalEvent(here, personId, [kind]);
    const eventThere = added.find(
      (event) => event?.type === kind && event.isPrimary
    );
    if (eventHere && eventThere && !gone.has(eventHere.id)) {
      differences.push({
        hereId: eventHere.id,
        incomingId: eventThere.id,
        key: leadKey(personId, kind),
        kind,
      });
    }
  }
  return differences;
};

/** What a conflict is about: a tie is of the child, as their sex is. */
const subjectOf = ({ hereId, kind }: Conflict): string =>
  `${kind === "relation" || kind === "sex" ? "person" : kind}|${hereId}`;

const personsIn = (here: TreeSnapshot, conflict: Conflict): string[] => {
  if (conflict.kind === "relation") {
    return [conflict.hereId, conflict.parentId];
  }
  if (conflict.kind === "union") {
    return (here.partnersByFamily.get(conflict.hereId) ?? []).map(
      ({ personId }) => personId
    );
  }
  return conflict.kind === "sex" ? [conflict.hereId] : [];
};

const differingOf = (
  here: TreeSnapshot,
  conflicts: readonly Conflict[]
): DifferingRecord[] => {
  const records = new Map<string, DifferingRecord>();
  for (const conflict of conflicts) {
    const key = subjectOf(conflict);
    const record = records.get(key) ?? { conflicts: [], key, personIds: [] };
    record.conflicts.push(conflict);
    record.personIds.push(...personsIn(here, conflict));
    records.set(key, record);
  }
  return [...records.values()];
};

const hasNews = ({ change, gains, removals }: KnownPerson): boolean =>
  gains !== null || removals !== null || change !== null;

/** Works out what the file brings with the answers given so far. */
export const mergeModelOf = (
  here: TreeSnapshot,
  { answers, citeFile, incoming }: MergeInput,
  shared: SharedBase | null,
  /** Before the user said anything, and with the answers. */
  { first, now }: { first: Reading; now: Reading },
  texts: MergeTexts
): MergeModel => {
  const comparison = shared?.comparison ?? null;
  const theirs = incoming.snapshot;
  const { doubts: open, pairs } = now;
  const plan = planMerge(
    here,
    incoming,
    mergeOptionsFor(incoming, { answers, citeFile }, pairs, comparison, texts)
  );
  const gains = gainsOf(here, plan);
  const hereOf = new Map(pairs.map((pair) => [pair.incomingId, pair.hereId]));
  const xrefOf = (id: string) => theirs.persons.get(id)?.gedcomXref ?? null;

  // The questions stay where they were asked, answered or not.
  const openById = new Map(open.map((doubt) => [doubt.incomingId, doubt]));
  const asked = new Set(first.doubts.map((doubt) => doubt.incomingId));
  const questions = [
    ...first.doubts,
    ...open.filter((doubt) => !asked.has(doubt.incomingId)),
  ].flatMap((doubt): Question[] => {
    const xref = xrefOf(doubt.incomingId);
    return xref
      ? [
          {
            ...doubt,
            // An answer may have taken one of those they could be.
            ...openById.get(doubt.incomingId),
            isOpen: openById.has(doubt.incomingId) && !answers.leave.has(xref),
            pairedTo: hereOf.get(doubt.incomingId) ?? null,
            xref,
          },
        ]
      : [];
  });
  const inQuestion = new Set(questions.map(({ incomingId }) => incomingId));

  const assigned = pairs.flatMap((pair) => {
    const xref = xrefOf(pair.incomingId);
    return pair.basis === "chosen" && xref && !inQuestion.has(pair.incomingId)
      ? [{ ...pair, xref }]
      : [];
  });

  const gone = new Set([...plan.removals.names, ...plan.removals.events]);
  const knownOf = (pair: PersonPair): KnownPerson => {
    const person = here.persons.get(pair.hereId);
    const gained = gains.get(pair.hereId) ?? null;
    const key = person ? recordKey("person", person) : "";
    const removals = plan.removedFrom.get(pair.hereId) ?? null;
    const isTaken = !answers.keep.has(pair.hereId);
    // Of one changed on both sides there is only something to say where the
    // file's part of it does something here.
    const isOnBoth =
      comparison?.both.has(key) === true &&
      !(isTaken && gained === null && removals === null);
    const isChanged = isOnBoth || comparison?.theirs.has(key) === true;
    return {
      change: isChanged ? { isOnBoth, isTaken } : null,
      differences: gained
        ? differencesOf(here, theirs, pair.hereId, gained, gone)
        : [],
      gains: gained,
      pair,
      removals,
      xref: xrefOf(pair.incomingId),
    };
  };
  const paired = pairs.map(knownOf);
  const changed = paired.filter(hasNews);
  const unchanged = paired.filter((known) => !hasNews(known));
  // An answer moves nobody: a list keeps the order of the file.
  const places = new Map([...theirs.persons.keys()].map((id, at) => [id, at]));
  const placeOf = ({ pair }: KnownPerson): number =>
    places.get(pair.incomingId) ?? 0;
  const inOrder = (list: KnownPerson[]): KnownPerson[] =>
    list.toSorted((a, b) => placeOf(a) - placeOf(b));
  // Someone set apart stays in the list, with the way back, also where they
  // were found through an answer.
  const everPaired = new Map(
    [...now.joined, ...first.pairs].map((pair) => [pair.incomingId, pair])
  );
  const setApart = [...everPaired.values()]
    .filter(
      (pair) =>
        !(hereOf.has(pair.incomingId) || inQuestion.has(pair.incomingId)) &&
        answers.apart.has(xrefOf(pair.incomingId) ?? "")
    )
    .map((pair): KnownPerson => ({
      change: null,
      differences: [],
      gains: null,
      pair,
      removals: null,
      xref: xrefOf(pair.incomingId),
    }));

  const pairedHere = new Set(pairs.map((pair) => pair.hereId));
  const maybeHere = new Set(
    open.flatMap(({ hereIds }) => hereIds.filter((id) => !pairedHere.has(id)))
  );
  const deletedIds = (comparison?.deletedInFile.persons ?? []).filter(
    (id) => !pairedHere.has(id)
  );
  const newIds = new Set(
    [...theirs.persons.values()]
      .filter(
        (person) =>
          !(
            hereOf.has(person.id) ||
            // Not known to be new before the question is answered.
            openById.has(person.id) ||
            comparison?.stayDeleted.has(recordKey("person", person))
          )
      )
      .map((person) => person.id)
  );
  return {
    assigned,
    branches: branchesOf(theirs, newIds).map((branch) => ({
      ...branch,
      size: branch.ids.length,
    })),
    // One kept as they are is in the list, with the way back, but unchanged.
    changedIds: changed
      .filter(
        ({ change, gains: gained, removals }) =>
          gained !== null || removals !== null || change?.isTaken
      )
      .map(({ pair }) => pair.hereId),
    deletedIds,
    differing: differingOf(here, plan.conflicts),
    hasOtherNews:
      plan.recordsChanged.size +
        plan.rows.sources.length +
        plan.rows.places.length +
        plan.rows.repositories.length +
        plan.removals.families.length >
      0,
    known: inOrder([...changed, ...setApart]),
    newCount: plan.rows.persons.filter(({ id }) => !openById.has(id)).length,
    // Nobody a question is open about: the file may have them.
    onlyHere:
      here.persons.size -
      new Set([...pairedHere, ...maybeHere, ...deletedIds]).size,
    pairs,
    plan,
    questions,
    same: inOrder([...unchanged, ...setApart]),
    sameCount: unchanged.length,
    sourcesAdded: plan.rows.sources.length - (plan.fileSourceId ? 1 : 0),
    stayDeleted: [...(comparison?.stayDeleted ?? [])].filter((key) =>
      key.startsWith("person:")
    ).length,
  };
};
