import {
  kinKeysOf,
  relativesOf,
  sexesConflict,
  shares,
  yearRangeOf,
  yearsClose,
  yearsConflict,
} from "../sanity/likeness";
import type { KinRelation, YearRange } from "../sanity/likeness";
import type { Sex } from "../schema";
import { birthOf, comparableSex, deathOf } from "../snapshot/selectors";
import type { Person, TreeSnapshot } from "../snapshot/types";
import {
  canMergePersons,
  fileIdentitiesOf,
  identitiesOf,
} from "../store/merge";

export { relativesOf } from "../sanity/likeness";
export type { KinRelation } from "../sanity/likeness";

/**
 * How a person of the file was found in the open tree, surest first:
 * - `identity`: both carry the same `UID` (D-105), the file came from here
 *   or from a copy of it;
 * - `reference`: the same number in the same list (`REFN` with `TYPE`,
 *   `EXID`, a FamilySearch id);
 * - `family`: a relative of a pair already found, with the same given name
 *   and dates that fit;
 * - `similar`: the only person here with the same names (by sound) and a
 *   birth or death within two years, or the same open one ("after 1900");
 *   where a birth is not known, a relative of the same name counts instead.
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
  birth: YearRange | null;
  death: YearRange | null;
}

const yearsOf = (
  event: { dateSortMin: number | null; dateSortMax: number | null } | undefined
): YearRange | null =>
  event?.dateSortMin && event.dateSortMax
    ? yearRangeOf({ max: event.dateSortMax, min: event.dateSortMin })
    : null;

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
  return {
    birth: yearsOf(birthOf(snapshot, personId)),
    death: yearsOf(deathOf(snapshot, personId)),
    full,
    given,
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
  !yearsConflict(a.death, b.death);

/** A birth or death is known on both sides and agrees. */
const datedAlike = (a: Sketch, b: Sketch): boolean =>
  yearsAgree(a.birth, b.birth) || yearsAgree(a.death, b.death);

/** A birth that is missing or wide open cannot confirm anything itself. */
const isBirthOpen = ({ birth }: Sketch): boolean => !yearsClose(birth, birth);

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
            shares(theirs.given, this.sketch("here", hereId).given) &&
            fits(theirs, this.sketch("here", hereId))
        );
        const [only] = fitting;
        if (fitting.length === 1 && only) {
          this.add(incomingId, only[1], "family");
          queue.push([incomingId, only[1]]);
        }
      }
    }
  }

  /** With a birth left open, a relative of the same name stands in for it. */
  private kinAlike(incomingId: string, hereId: string): boolean {
    return (
      (isBirthOpen(this.sketch("incoming", incomingId)) ||
        isBirthOpen(this.sketch("here", hereId))) &&
      shares(kinKeysOf(this.incoming, incomingId), kinKeysOf(this.here, hereId))
    );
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
  const ofFirst = relativesOf(snapshot, first);
  const ofSecond = relativesOf(snapshot, second);
  const known = new Set([first, second]);
  const shared = new Set(ofFirst.map(([, id]) => id));
  for (const [, id] of ofSecond) {
    if (shared.has(id)) {
      known.add(id);
    }
  }
  const matchesOf = (
    [relation, id]: [KinRelation, string],
    others: [KinRelation, string][]
  ): string[] => {
    const sketch = sketchOf(snapshot, id);
    return [
      ...new Set(
        others.flatMap(([kind, otherId]) => {
          const other = sketchOf(snapshot, otherId);
          return kind === relation &&
            !known.has(otherId) &&
            shares(sketch.given, other.given) &&
            fits(sketch, other)
            ? [otherId]
            : [];
        })
      ),
    ];
  };
  const pairs = new Map<string, RelativePair>();
  for (const [relation, id] of ofFirst) {
    const [only, another] = known.has(id)
      ? []
      : matchesOf([relation, id], ofSecond);
    if (
      only &&
      !another &&
      matchesOf([relation, only], ofFirst).length === 1 &&
      canMergePersons(snapshot, id, only)
    ) {
      pairs.set(id, { first: id, relation, second: only });
    }
  }
  return [...pairs.values()];
};
