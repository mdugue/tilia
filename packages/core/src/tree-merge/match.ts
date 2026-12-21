import { computeFacts } from "../sanity/context";
import {
  isCloselyDated,
  isUnknownName,
  livedApart,
  nameKeysOf,
  sexesConflict,
  shares,
  yearRangeOf,
  yearsClose,
  yearsConflict,
} from "../sanity/likeness";
import type { YearRange } from "../sanity/likeness";
import type { Sex } from "../schema";
import { comparableSex, relativesOf } from "../snapshot/selectors";
import type { KinRelation } from "../snapshot/selectors";
import type { Person, TreeSnapshot } from "../snapshot/types";
import {
  canMergePersons,
  fileIdentitiesOf,
  identitiesOf,
} from "../store/merge";

/**
 * How a person of the file was found in the open tree, surest first:
 * - `identity`: both carry the same `UID` (D-105), the file came from here
 *   or from a copy of it;
 * - `reference`: the same number in the same list (`REFN` with `TYPE`,
 *   `EXID`, a FamilySearch id);
 * - `family`: a relative of a pair already found, with the same given name
 *   and dates that fit;
 * - `similar`: the only person here with the same names (by sound) and a
 *   birth or death within two years, or the same open birth ("after 1900");
 *   where a birth is not known, a relative of the same name whose dates fit
 *   as well counts instead.
 */
export type PairBasis = "identity" | "reference" | "family" | "similar";

export interface PersonPair {
  incomingId: string;
  hereId: string;
  basis: PairBasis;
}

interface Sketch {
  sex: Sex;
  /** Phonetic keys of the given names, of every name the person has. */
  given: ReadonlySet<string>;
  /** `surname|given` phonetic keys, of every name the person has. */
  full: ReadonlySet<string>;
  /** No given name is known ("N. N."): the name says nothing on its own. */
  isUnnamed: boolean;
  /** Like `full`, without the names that are not known. */
  named: ReadonlySet<string>;
  birth: YearRange | null;
  death: YearRange | null;
}

const sketchOf = (snapshot: TreeSnapshot, personId: string): Sketch => {
  const given = new Set<string>();
  const full = new Set<string>();
  for (const name of snapshot.namesByPerson.get(personId) ?? []) {
    if (name.cologneGiven) {
      given.add(name.cologneGiven);
      if (name.cologneSurname) {
        full.add(`${name.cologneSurname}|${name.cologneGiven}`);
      }
    }
  }
  const { birth, death } = computeFacts(snapshot, personId);
  return {
    birth: yearRangeOf(snapshot, birth),
    death: yearRangeOf(snapshot, death),
    full,
    given,
    isUnnamed: (snapshot.namesByPerson.get(personId) ?? []).every((name) =>
      isUnknownName(name.given)
    ),
    named: nameKeysOf(snapshot, personId),
    sex: comparableSex(snapshot, personId),
  };
};

/** The two dates say the same: close to each other, or the same open date. */
const yearsAgree = (a: YearRange | null, b: YearRange | null): boolean =>
  a !== null &&
  b !== null &&
  (yearsClose(a, b) || (a[0] === b[0] && a[1] === b[1]));

/** Nothing speaks against the two being one person. */
const fits = (a: Sketch, b: Sketch): boolean =>
  !sexesConflict(a.sex, b.sex) &&
  !yearsConflict(a.birth, b.birth) &&
  !yearsConflict(a.death, b.death) &&
  !livedApart(a, b);

/**
 * A birth or death is known on both sides and agrees. "Died after 1900" on
 * both sides is true of too many to say so.
 */
const datedAlike = (a: Sketch, b: Sketch): boolean =>
  yearsAgree(a.birth, b.birth) || yearsClose(a.death, b.death);

/** A relative of the same given name whom nothing speaks against. */
const looksLike = (a: Sketch, b: Sketch): boolean =>
  shares(a.given, b.given) && fits(a, b);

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

class Pairing {
  readonly pairs: PersonPair[] = [];
  readonly hereOf = new Map<string, string>();
  readonly taken = new Set<string>();
  private readonly sketches = new Map<string, Sketch>();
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
  }

  sketch(side: "here" | "incoming", personId: string): Sketch {
    const key = `${side}:${personId}`;
    let sketch = this.sketches.get(key);
    if (!sketch) {
      sketch = sketchOf(side === "here" ? this.here : this.incoming, personId);
      this.sketches.set(key, sketch);
    }
    return sketch;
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

  /** From these pairs on, relatives of the same kind and given name. */
  walkFamilies(start: readonly PersonPair[]): void {
    const queue: [string, string][] = start.map((pair) => [
      pair.incomingId,
      pair.hereId,
    ]);
    // The queue grows while it is walked; an array's iterator follows.
    for (const [fromIncoming, fromHere] of queue) {
      const hereRelatives = relativesOf(this.here, fromHere);
      for (const [relation, incomingId] of relativesOf(
        this.incoming,
        fromIncoming
      )) {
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
        if (fitting.length === 1 && only) {
          this.add(incomingId, only[1], "family");
          queue.push([incomingId, only[1]]);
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
    const around = relativesOf(this.here, hereId);
    return relativesOf(this.incoming, incomingId).some(([relation, id]) => {
      const relative = this.sketch("incoming", id);
      return around.some(([kind, otherId]) => {
        const other = this.sketch("here", otherId);
        return (
          kind === relation &&
          shares(relative.named, other.named) &&
          fits(relative, other)
        );
      });
    });
  }

  /** The only person here with the same names and a date that fits. */
  bySimilarity(): void {
    const index = new Map<string, string[]>();
    for (const personId of this.here.persons.keys()) {
      for (const key of this.sketch("here", personId).full) {
        const list = index.get(key) ?? [];
        list.push(personId);
        index.set(key, list);
      }
    }
    for (const personId of this.incoming.persons.keys()) {
      if (this.hereOf.has(personId) || this.apart.has(personId)) {
        continue;
      }
      const theirs = this.sketch("incoming", personId);
      const candidates = new Set<string>();
      for (const key of theirs.full) {
        for (const hereId of index.get(key) ?? []) {
          const ours = this.sketch("here", hereId);
          if (
            !this.taken.has(hereId) &&
            fits(theirs, ours) &&
            (datedAlike(theirs, ours) || this.kinAlike(personId, hereId))
          ) {
            candidates.add(hereId);
          }
        }
      }
      const [only] = candidates;
      if (candidates.size === 1 && only) {
        this.add(personId, only, "similar");
        // Relatives of a stranger found are found by family first.
        this.walkFamilies([
          { basis: "similar", hereId: only, incomingId: personId },
        ]);
      }
    }
  }
}

/**
 * Finds the persons of a file in the open tree. Each person is paired once
 * at most, and only where one candidate stands out: two that fit as well
 * leave the person unpaired, so it comes in as new and can still be merged
 * by hand (D-96). Relatives of a pair are tried before similar strangers.
 * Persons of the file in `apart` are paired with no one, and nobody is
 * found through them.
 */
export const pairPersons = (
  here: TreeSnapshot,
  incoming: TreeSnapshot,
  apart: ReadonlySet<string> = new Set()
): PersonPair[] => {
  const pairing = new Pairing(here, incoming, apart);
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
