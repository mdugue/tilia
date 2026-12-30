import { identityOf } from "../ids";
import { isCloselyDated, shares } from "../sanity/likeness";
import { relativesOf } from "../snapshot/selectors";
import type { KinRelation } from "../snapshot/selectors";
import type { Person, TreeSnapshot } from "../snapshot/types";
import {
  canMergePersons,
  fileIdentitiesOf,
  identitiesOf,
} from "../store/merge";
import { datedAlike, fits, looksLike, sketchOf, Sketches } from "./sketch";
import type { Sketch } from "./sketch";

/**
 * How a person of the file was found in the open tree, surest first:
 * - `chosen`: the user said so;
 * - `identity`: both carry the same `UID` (D-105), the file came from here
 *   or from a copy of it;
 * - `reference`: the same number in the same list (`REFN` with `TYPE`,
 *   `EXID`, a FamilySearch id);
 * - `family`: a relative of a pair already found, with the same given name
 *   and dates that fit;
 * - `similar`: the only person here with the same names (by sound) and a
 *   birth or death within two years, or the same open birth ("after 1900");
 *   where a birth is not known, a relative of the same name whose dates fit
 *   as well counts instead. If a second person of the file fits as well,
 *   none of them is paired.
 */
export type PairBasis =
  | "chosen"
  | "identity"
  | "reference"
  | "family"
  | "similar";

export interface PersonPair {
  incomingId: string;
  hereId: string;
  basis: PairBasis;
}

/** What the user said about persons of the file, by their row id there. */
export interface PairingAnswers {
  /** They are no one here, and nobody is found through them. */
  apart?: ReadonlySet<string>;
  /** They are this person here. */
  same?: ReadonlyMap<string, string>;
}

/** Numbers in a list that name a person outside this tree. */
const referenceKeysOf = (person: Person): string[] => {
  const keys: string[] = [];
  for (const node of person.extensions ?? []) {
    const value = node.value?.trim();
    const type = node.children
      ?.find((child) => child.tag === "TYPE")
      ?.value?.trim();
    if (!value) {
      continue;
    }
    if ((node.tag === "REFN" || node.tag === "EXID") && type) {
      keys.push(`${node.tag}|${type}|${value}`);
    } else if (node.tag === "_FSFTID") {
      keys.push(`_FSFTID|${value}`);
    }
  }
  return keys;
};

/** The persons under one of these names that pass, each once. */
const namesakes = (
  names: ReadonlySet<string>,
  index: ReadonlyMap<string, readonly string[]>,
  passes: (personId: string) => boolean
): string[] => {
  const found = new Set<string>();
  for (const key of names) {
    for (const personId of index.get(key) ?? []) {
      if (!found.has(personId) && passes(personId)) {
        found.add(personId);
      }
    }
  }
  return [...found];
};

class Pairing {
  readonly pairs: PersonPair[] = [];
  readonly hereOf = new Map<string, string>();
  readonly taken = new Set<string>();
  private readonly sketches: Sketches;
  readonly here: TreeSnapshot;
  readonly incoming: TreeSnapshot;
  /** Persons of the file the user said are no one here. */
  readonly apart: ReadonlySet<string>;

  constructor(
    here: TreeSnapshot,
    incoming: TreeSnapshot,
    apart: ReadonlySet<string>
  ) {
    this.here = here;
    this.incoming = incoming;
    this.apart = apart;
    this.sketches = new Sketches(here, incoming);
  }

  sketch(side: "here" | "incoming", personId: string): Sketch {
    return this.sketches.of(side, personId);
  }

  /** The pairs the user named come before any that are found. */
  byAnswer(same: ReadonlyMap<string, string>): void {
    for (const [incomingId, hereId] of same) {
      if (
        this.incoming.persons.has(incomingId) &&
        this.here.persons.has(hereId) &&
        this.isFree(incomingId, hereId)
      ) {
        this.add(incomingId, hereId, "chosen");
      }
    }
  }

  isFree(incomingId: string, hereId: string): boolean {
    return !(
      this.hereOf.has(incomingId) ||
      this.taken.has(hereId) ||
      this.apart.has(incomingId)
    );
  }

  add(incomingId: string, hereId: string, basis: PairBasis): void {
    this.pairs.push({ basis, hereId, incomingId });
    this.hereOf.set(incomingId, hereId);
    this.taken.add(hereId);
  }

  /** Pairs by keys that name one person on each side, and nothing else. */
  byKeys(
    keysHere: (person: Person) => string[],
    keysIncoming: (person: Person) => string[],
    basis: PairBasis
  ): void {
    const index = new Map<string, string | null>();
    for (const person of this.here.persons.values()) {
      for (const key of keysHere(person)) {
        // A key two persons share here tells nothing.
        const known = index.get(key);
        index.set(
          key,
          known === undefined || known === person.id ? person.id : null
        );
      }
    }
    for (const person of this.incoming.persons.values()) {
      const found = new Set(
        keysIncoming(person)
          .map((key) => index.get(key))
          .filter((id): id is string => typeof id === "string")
      );
      const [hereId] = found;
      if (found.size === 1 && hereId && this.isFree(person.id, hereId)) {
        this.add(person.id, hereId, basis);
      }
    }
  }

  /**
   * A second person of the file who is this person here just as well. One
   * whose dates agree is not outdone by one who only has the name.
   */
  private isRival(incomingId: string, rivalId: string, hereId: string) {
    const ours = this.sketch("here", hereId);
    return (
      rivalId !== incomingId &&
      this.isFree(rivalId, hereId) &&
      (datedAlike(this.sketch("incoming", rivalId), ours) ||
        !datedAlike(this.sketch("incoming", incomingId), ours))
    );
  }

  /** From these pairs on, relatives of the same kind and given name. */
  walkFamilies(start: readonly PersonPair[]): void {
    const queue: [string, string][] = start.map((pair) => [
      pair.incomingId,
      pair.hereId,
    ]);
    // The queue grows while it is walked; an array's iterator follows.
    for (const [fromIncoming, fromHere] of queue) {
      const hereRelatives = relativesOf(this.here, fromHere);
      const incomingRelatives = relativesOf(this.incoming, fromIncoming);
      for (const [relation, incomingId] of incomingRelatives) {
        if (this.hereOf.has(incomingId) || this.apart.has(incomingId)) {
          continue;
        }
        const theirs = this.sketch("incoming", incomingId);
        const fitting = hereRelatives.filter(
          ([kind, hereId]) =>
            kind === relation &&
            !this.taken.has(hereId) &&
            looksLike(theirs, this.sketch("here", hereId))
        );
        const [only] = fitting;
        if (fitting.length !== 1 || !only) {
          continue;
        }
        const [, hereId] = only;
        const contested = incomingRelatives.some(
          ([kind, rivalId]) =>
            kind === relation &&
            this.isRival(incomingId, rivalId, hereId) &&
            looksLike(
              this.sketch("incoming", rivalId),
              this.sketch("here", hereId)
            )
        );
        if (!contested) {
          this.add(incomingId, hereId, "family");
          queue.push([incomingId, hereId]);
        }
      }
    }
  }

  /**
   * With a birth left open, a relative of the same name stands in for it:
   * one that is missing or wide open cannot confirm anything itself.
   */
  private kinAlike(incomingId: string, hereId: string): boolean {
    const theirs = this.sketch("incoming", incomingId);
    const ours = this.sketch("here", hereId);
    if (
      (isCloselyDated(theirs.birth) && isCloselyDated(ours.birth)) ||
      !shares(theirs.named, ours.named)
    ) {
      return false;
    }
    return this.sketches.shareRelative(incomingId, hereId);
  }

  /** The two have a name in common and a date or a relative that says so. */
  private isSimilar(incomingId: string, hereId: string): boolean {
    const theirs = this.sketch("incoming", incomingId);
    const ours = this.sketch("here", hereId);
    return (
      fits(theirs, ours) &&
      (datedAlike(theirs, ours) || this.kinAlike(incomingId, hereId))
    );
  }

  /**
   * The only person here with the same names and a date that fits, and only
   * where no second person of the file fits them as well. Each pair can
   * settle who a second person is, so it is tried until nobody is found.
   */
  bySimilarity(): void {
    const hereByName = this.sketches.by("here", "full");
    const incomingByName = this.sketches.by("incoming", "full");
    let before = -1;
    while (before !== this.pairs.length) {
      before = this.pairs.length;
      for (const personId of this.incoming.persons.keys()) {
        if (this.hereOf.has(personId) || this.apart.has(personId)) {
          continue;
        }
        const [only, another] = namesakes(
          this.sketch("incoming", personId).full,
          hereByName,
          (hereId) =>
            this.isFree(personId, hereId) && this.isSimilar(personId, hereId)
        );
        if (!only || another) {
          continue;
        }
        const rivals = namesakes(
          this.sketch("here", only).full,
          incomingByName,
          (rivalId) =>
            this.isRival(personId, rivalId, only) &&
            this.isSimilar(rivalId, only)
        );
        if (rivals.length === 0) {
          this.add(personId, only, "similar");
          // Relatives of a stranger found are found by family first.
          this.walkFamilies([
            { basis: "similar", hereId: only, incomingId: personId },
          ]);
        }
      }
    }
  }
}

/**
 * Finds the persons of a file in the open tree. Each person is paired once
 * at most, and only where one candidate stands out: two that fit as well
 * leave the person unpaired, so it comes in as new unless the user says who
 * it is (`pairingDoubts`). Relatives of a pair are tried before similar
 * strangers. What the user said comes first.
 */
export const pairPersons = (
  here: TreeSnapshot,
  incoming: TreeSnapshot,
  { apart = new Set(), same = new Map() }: PairingAnswers = {}
): PersonPair[] => {
  const pairing = new Pairing(here, incoming, apart);
  pairing.byAnswer(same);
  // By its own identity first: one that took in a duplicate answers to the
  // identity of that one too, and both may still be here.
  pairing.byKeys(
    (person) => [identityOf(person)],
    ({ uid }) => (uid ? [uid] : []),
    "identity"
  );
  pairing.byKeys(identitiesOf, fileIdentitiesOf, "identity");
  pairing.byKeys(referenceKeysOf, referenceKeysOf, "reference");
  pairing.walkFamilies(pairing.pairs);
  pairing.bySimilarity();
  return pairing.pairs;
};

/** Two relatives of the same kind who look like one person entered twice. */
export interface RelativePair {
  relation: KinRelation;
  first: string;
  second: string;
}

interface Relative {
  relation: KinRelation;
  id: string;
  sketch: Sketch;
}

const matchesOf = (relative: Relative, others: Relative[]): Relative[] =>
  others.filter(
    (other) =>
      other.relation === relative.relation &&
      !(relative.sketch.isUnnamed || other.sketch.isUnnamed) &&
      looksLike(relative.sketch, other.sketch)
  );

/**
 * The relatives of two records of one person who are probably recorded
 * twice as well: the same kind of relative, the same given name, nothing
 * that speaks against it, and no other relative who fits as well.
 */
export const pairRelatives = (
  snapshot: TreeSnapshot,
  first: string,
  second: string
): RelativePair[] => {
  const ids = [first, second].map(
    (personId) =>
      new Set(
        relativesOf(snapshot, personId).map(([, relativeId]) => relativeId)
      )
  );
  /** Relatives only this record has: the others are one person already. */
  const ownRelatives = (personId: string): Relative[] => {
    const seen = new Set<string>();
    return relativesOf(snapshot, personId).flatMap(([relation, id]) => {
      const key = `${relation}:${id}`;
      const isKnown =
        id === first || id === second || ids.every((list) => list.has(id));
      if (isKnown || seen.has(key)) {
        return [];
      }
      seen.add(key);
      return [{ id, relation, sketch: sketchOf(snapshot, id) }];
    });
  };
  const ofFirst = ownRelatives(first);
  const ofSecond = ownRelatives(second);
  const paired = new Set<string>();
  return ofFirst.flatMap((relative) => {
    const [only, another] = matchesOf(relative, ofSecond);
    if (
      !only ||
      another ||
      matchesOf(only, ofFirst).length !== 1 ||
      paired.has(relative.id) ||
      paired.has(only.id) ||
      !canMergePersons(snapshot, relative.id, only.id)
    ) {
      return [];
    }
    paired.add(relative.id).add(only.id);
    return [
      { first: relative.id, relation: relative.relation, second: only.id },
    ];
  });
};
