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
  EventType,
  FileSourceInput,
  IncomingTree,
  MergeOptions,
  MergePlan,
  NewBranch,
  PairingDoubt,
  PersonGains,
  PersonPair,
  TreeSnapshot,
} from "@urahn/core";

import { mergeOptionsFor, NO_ANSWERS } from "../../state/merging";
import type { Merging, SharedBase } from "../../state/merging";

/** There is one of each in a life: a second one says something else. */
const ONCE_IN_LIFE = [
  "birth",
  "baptism",
  "death",
  "burial",
  "cremation",
] as const satisfies readonly EventType[];

type OnceInLife = (typeof ONCE_IN_LIFE)[number];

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
  kind: "name" | OnceInLife;
  /** Row ids of the name or event here and in the file. */
  hereId: string;
  incomingId: string;
}

/** A person here and what the file brings to them. */
export interface KnownPerson {
  pair: PersonPair;
  /** The record of the file, to say that it is someone else. */
  xref: string | null;
  /** Set apart by the user: comes in as a person of their own. */
  isApart: boolean;
  gains: PersonGains | null;
  removals: { names: string[]; events: string[] } | null;
  differences: Difference[];
  /** Changed only in the file (D-115), and whether the change is taken. */
  change: { isTaken: boolean } | null;
}

/** New persons who belong together; a search leaves some of them. */
export interface ListedBranch extends NewBranch {
  /** How many they are without a search. */
  size: number;
}

/** What a file brings, sorted by what there is to decide about it. */
export interface MergeModel {
  options: MergeOptions;
  plan: MergePlan;
  questions: Question[];
  /** Persons the user said are someone here, without being asked. */
  assigned: (PersonPair & { xref: string })[];
  branches: ListedBranch[];
  /** New persons that are taken, but for those a question is open about. */
  newCount: number;
  known: KnownPerson[];
  /** Of `known`, those something changes for. */
  changedIds: string[];
  /** Persons here the file has nothing new about, and those set apart. */
  same: KnownPerson[];
  sameCount: number;
  deletedIds: string[];
  removedCount: number;
  onlyHere: number;
  sourcesAdded: number;
  stayDeleted: number;
}

type MergeInput = Pick<Merging, "answers" | "citeFile" | "incoming">;

/** The pairs and questions before the user said anything. */
export interface FirstReading {
  pairs: readonly PersonPair[];
  doubts: readonly PairingDoubt[];
}

export const firstReadingOf = (
  here: TreeSnapshot,
  incoming: IncomingTree,
  shared: SharedBase | null
): FirstReading => {
  const { apart, pairs } = mergeOptionsFor(
    here,
    incoming,
    { answers: NO_ANSWERS, citeFile: false },
    shared?.comparison ?? null,
    null
  );
  return {
    doubts: pairingDoubts(here, incoming.snapshot, pairs, apart),
    pairs,
  };
};

const differencesOf = (
  here: TreeSnapshot,
  incoming: TreeSnapshot,
  personId: string,
  gains: PersonGains,
  plan: MergePlan
): Difference[] => {
  const differences: Difference[] = [];
  const gone = new Set([...plan.removals.names, ...plan.removals.events]);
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
  for (const kind of ONCE_IN_LIFE) {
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

const hasNews = ({ change, gains, removals }: KnownPerson): boolean =>
  gains !== null || removals !== null || change !== null;

/** Works out what the file brings with the answers given so far. */
export const mergeModelOf = (
  here: TreeSnapshot,
  { answers, citeFile, incoming }: MergeInput,
  shared: SharedBase | null,
  first: FirstReading,
  fileSource: FileSourceInput
): MergeModel => {
  const comparison = shared?.comparison ?? null;
  const theirs = incoming.snapshot;
  const { apart, ...options } = mergeOptionsFor(
    here,
    incoming,
    { answers, citeFile },
    comparison,
    fileSource
  );
  const { pairs } = options;
  const plan = planMerge(here, incoming, options);
  const gains = gainsOf(here, plan);
  const hereOf = new Map(pairs.map((pair) => [pair.incomingId, pair.hereId]));
  const xrefOf = (id: string) => theirs.persons.get(id)?.gedcomXref ?? null;

  // The questions stay where they were asked, answered or not.
  const open = pairingDoubts(here, theirs, pairs, apart);
  const openIds = new Set(open.map((doubt) => doubt.incomingId));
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
            isOpen: openIds.has(doubt.incomingId) && !answers.leave.has(xref),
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

  const knownOf = (pair: PersonPair): KnownPerson => {
    const person = here.persons.get(pair.hereId);
    const gained = gains.get(pair.hereId) ?? null;
    const isChanged =
      person && comparison?.theirs.has(recordKey("person", person));
    return {
      change: isChanged ? { isTaken: !answers.keep.has(pair.hereId) } : null,
      differences: gained
        ? differencesOf(here, theirs, pair.hereId, gained, plan)
        : [],
      gains: gained,
      isApart: false,
      pair,
      removals: plan.removedFrom.get(pair.hereId) ?? null,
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
  // Someone set apart stays in the list, with the way back.
  const setApart = first.pairs
    .filter(
      (pair) =>
        !(hereOf.has(pair.incomingId) || inQuestion.has(pair.incomingId)) &&
        answers.apart.has(xrefOf(pair.incomingId) ?? "")
    )
    .map((pair): KnownPerson => ({
      change: null,
      differences: [],
      gains: null,
      isApart: true,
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
            openIds.has(person.id) ||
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
    changedIds: changed.map(({ pair }) => pair.hereId),
    deletedIds,
    known: inOrder([...changed, ...setApart]),
    newCount: plan.rows.persons.filter(({ id }) => !openIds.has(id)).length,
    // Nobody a question is open about: the file may have them.
    onlyHere:
      here.persons.size -
      new Set([...pairedHere, ...maybeHere, ...deletedIds]).size,
    options,
    plan,
    questions,
    removedCount: plan.removals.persons.length,
    same: inOrder([...unchanged, ...setApart]),
    sameCount: unchanged.length,
    sourcesAdded: plan.rows.sources.length - (plan.fileSourceId ? 1 : 0),
    stayDeleted: [...(comparison?.stayDeleted ?? [])].filter((key) =>
      key.startsWith("person:")
    ).length,
  };
};
