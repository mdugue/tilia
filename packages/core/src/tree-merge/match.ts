import { yearOfJdn } from "../sanity/context";
import { MAX_YEAR_DISTANCE, sexesConflict } from "../sanity/duplicates";
import type { Sex } from "../schema";
import {
  birthOf,
  comparableSex,
  childrenOf,
  deathOf,
  parentsOf,
  partnersOf,
} from "../snapshot/selectors";
import type { Person, TreeSnapshot } from "../snapshot/types";
import { fileIdentitiesOf, identitiesOf } from "../store/merge";

/**
 * How a person of the file was found in the open tree, surest first:
 * - `identity`: both carry the same `UID` (D-105), the file came from here
 *   or from a copy of it;
 * - `reference`: the same number in the same list (`REFN` with `TYPE`,
 *   `EXID`, a FamilySearch id);
 * - `family`: a relative of a pair already found, with the same given name
 *   and dates that fit;
 * - `similar`: the only person here with the same names (by sound) and a
 *   birth or death within two years, or the same open one ("after 1900").
 */
export type PairBasis = "identity" | "reference" | "family" | "similar";

export interface PersonPair {
  incomingId: string;
  hereId: string;
  basis: PairBasis;
}

/** The first and the last year a date may mean. */
type YearRange = readonly [number, number];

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
    ? [yearOfJdn(event.dateSortMin), yearOfJdn(event.dateSortMax)]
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

/**
 * The two dates cannot mean the same day, give or take the tolerance. An
 * open date ("after 1900") covers a whole generation, so only the years
 * between the ranges speak against it, not their width.
 */
const yearsConflict = (a: YearRange | null, b: YearRange | null): boolean =>
  a !== null &&
  b !== null &&
  Math.max(a[0], b[0]) - Math.min(a[1], b[1]) > MAX_YEAR_DISTANCE;

/** The two dates say the same: close to each other, or the same open date. */
const yearsAgree = (a: YearRange | null, b: YearRange | null): boolean =>
  a !== null &&
  b !== null &&
  (Math.max(a[1], b[1]) - Math.min(a[0], b[0]) <= MAX_YEAR_DISTANCE ||
    (a[0] === b[0] && a[1] === b[1]));

/** Nothing speaks against the two being one person. */
const fits = (a: Sketch, b: Sketch): boolean =>
  !sexesConflict(a.sex, b.sex) &&
  !yearsConflict(a.birth, b.birth) &&
  !yearsConflict(a.death, b.death);

/** A birth or death is known on both sides and agrees. */
const datedAlike = (a: Sketch, b: Sketch): boolean =>
  yearsAgree(a.birth, b.birth) || yearsAgree(a.death, b.death);

const shares = (a: ReadonlySet<string>, b: ReadonlySet<string>): boolean => {
  for (const key of a) {
    if (b.has(key)) {
      return true;
    }
  }
  return false;
};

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

type Relation = "parent" | "partner" | "child";

const relativesOf = (
  snapshot: TreeSnapshot,
  personId: string
): [Relation, string][] => [
  ...parentsOf(snapshot, personId).map((link): [Relation, string] => [
    "parent",
    link.parentId,
  ]),
  ...partnersOf(snapshot, personId).flatMap((link): [Relation, string][] =>
    link.partnerId ? [["partner", link.partnerId]] : []
  ),
  ...childrenOf(snapshot, personId).map((link): [Relation, string] => [
    "child",
    link.childId,
  ]),
];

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
            datedAlike(theirs, ours)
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
