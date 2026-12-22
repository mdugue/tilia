import { colognePhonetic } from "../phonetics/cologne";
import { computeFacts } from "../sanity/context";
import type { Span } from "../sanity/context";
import {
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
import type { PersonName, TreeSnapshot } from "../snapshot/types";

const GIVEN_BREAK = /[\s-]+/u;

/** What two trees are compared by, person by person. */
export interface Sketch {
  sex: Sex;
  /** Phonetic keys of the given names, of every name the person has. */
  given: ReadonlySet<string>;
  /** `surname|given` phonetic keys, of every name the person has. */
  full: ReadonlySet<string>;
  /** No given name is known ("N. N."): the name says nothing on its own. */
  isUnnamed: boolean;
  /** Like `full`, without the names that are not known. */
  named: ReadonlySet<string>;
  /**
   * `surname|given` with each given name by itself; the other keys go by
   * the first one only. "Johannes Karl" and "Karl" meet here.
   */
  short: ReadonlySet<string>;
  /** The given names one by one, of every name the person has. */
  givens: readonly ReadonlySet<string>[];
  /** `given|day` where the very day of the birth is known, else empty. */
  bornOn: ReadonlySet<string>;
  birth: YearRange | null;
  death: YearRange | null;
}

/** The given names of a name one by one, as they sound. */
const singleGivens = (name: PersonName): Set<string> =>
  new Set(
    isUnknownName(name.given)
      ? []
      : (name.given ?? "")
          .split(GIVEN_BREAK)
          .map(colognePhonetic)
          .filter(Boolean)
  );

/** The day of the birth itself; a baptism or a year is not one. */
const birthdayOf = (snapshot: TreeSnapshot, birth: Span | null) =>
  birth &&
  birth.min === birth.max &&
  snapshot.events.get(birth.eventId)?.type === "birth"
    ? birth.min
    : null;

export const sketchOf = (snapshot: TreeSnapshot, personId: string): Sketch => {
  const given = new Set<string>();
  const full = new Set<string>();
  const givens: Set<string>[] = [];
  const short = new Set<string>();
  for (const name of snapshot.namesByPerson.get(personId) ?? []) {
    const single = singleGivens(name);
    if (single.size > 0) {
      givens.push(single);
    }
    for (const key of name.cologneSurname ? single : []) {
      short.add(`${name.cologneSurname}|${key}`);
    }
    if (name.cologneGiven) {
      given.add(name.cologneGiven);
      if (name.cologneSurname) {
        full.add(`${name.cologneSurname}|${name.cologneGiven}`);
      }
    }
  }
  const { birth, death } = computeFacts(snapshot, personId);
  const birthday = birthdayOf(snapshot, birth);
  return {
    birth: yearRangeOf(snapshot, birth),
    bornOn: new Set(
      birthday === null
        ? []
        : givens.flatMap((names) =>
            [...names].map((key) => `${key}|${birthday}`)
          )
    ),
    death: yearRangeOf(snapshot, death),
    full,
    given,
    givens,
    isUnnamed: (snapshot.namesByPerson.get(personId) ?? []).every((name) =>
      isUnknownName(name.given)
    ),
    named: nameKeysOf(snapshot, personId),
    sex: comparableSex(snapshot, personId),
    short,
  };
};

/** The two dates say the same: close to each other, or the same open date. */
const yearsAgree = (a: YearRange | null, b: YearRange | null): boolean =>
  a !== null &&
  b !== null &&
  (yearsClose(a, b) || (a[0] === b[0] && a[1] === b[1]));

/** Nothing speaks against the two being one person. */
export const fits = (a: Sketch, b: Sketch): boolean =>
  !sexesConflict(a.sex, b.sex) &&
  !yearsConflict(a.birth, b.birth) &&
  !yearsConflict(a.death, b.death) &&
  !livedApart(a, b);

/**
 * A birth or death is known on both sides and agrees. "Died after 1900" on
 * both sides is true of too many to say so.
 */
export const datedAlike = (a: Sketch, b: Sketch): boolean =>
  yearsAgree(a.birth, b.birth) || yearsClose(a.death, b.death);

const isAmong = (names: ReadonlySet<string>, others: ReadonlySet<string>) =>
  [...names].every((name) => others.has(name));

/** All given names of the one are among those of the other. */
export const isPartOfName = (a: Sketch, b: Sketch): boolean =>
  a.givens.some((one) =>
    b.givens.some((other) => isAmong(one, other) || isAmong(other, one))
  );

/** A relative of the same given name whom nothing speaks against. */
export const looksLike = (a: Sketch, b: Sketch): boolean =>
  shares(a.given, b.given) && fits(a, b);

type KeyKind = "bornOn" | "full" | "named" | "short";

/** A tree's persons as they were sketched, and by their keys. */
interface TreeSketches {
  persons: Map<string, Sketch>;
  byKey: Map<KeyKind, ReadonlyMap<string, readonly string[]>>;
}

/**
 * What a tree is compared by never changes, so it is worked out once a tree
 * and not anew with each answer of the user.
 */
const sketched = new WeakMap<TreeSnapshot, TreeSketches>();

const sketchesOf = (snapshot: TreeSnapshot): TreeSketches => {
  let sketches = sketched.get(snapshot);
  if (!sketches) {
    sketches = { byKey: new Map(), persons: new Map() };
    sketched.set(snapshot, sketches);
  }
  return sketches;
};

/** Both sides of a pairing, each person sketched once. */
export class Sketches {
  readonly here: TreeSnapshot;
  readonly incoming: TreeSnapshot;

  constructor(here: TreeSnapshot, incoming: TreeSnapshot) {
    this.here = here;
    this.incoming = incoming;
  }

  of(side: "here" | "incoming", personId: string): Sketch {
    const { persons } = sketchesOf(this[side]);
    let sketch = persons.get(personId);
    if (!sketch) {
      sketch = sketchOf(this[side], personId);
      persons.set(personId, sketch);
    }
    return sketch;
  }

  /** The persons of one side by each of their keys of one kind. */
  by(
    side: "here" | "incoming",
    keys: KeyKind
  ): ReadonlyMap<string, readonly string[]> {
    const { byKey } = sketchesOf(this[side]);
    const known = byKey.get(keys);
    if (known) {
      return known;
    }
    const index = new Map<string, string[]>();
    for (const personId of this[side].persons.keys()) {
      for (const key of this.of(side, personId)[keys]) {
        const list = index.get(key) ?? [];
        list.push(personId);
        index.set(key, list);
      }
    }
    byKey.set(keys, index);
    return index;
  }

  /** Both have a relative of the same kind and name whose dates fit. */
  shareRelative(incomingId: string, hereId: string): boolean {
    const around = relativesOf(this.here, hereId);
    return relativesOf(this.incoming, incomingId).some(([relation, id]) => {
      const relative = this.of("incoming", id);
      return around.some(([kind, otherId]) => {
        const other = this.of("here", otherId);
        return (
          kind === relation &&
          shares(relative.named, other.named) &&
          fits(relative, other)
        );
      });
    });
  }
}
