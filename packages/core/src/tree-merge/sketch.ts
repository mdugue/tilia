import { computeFacts } from "../sanity/context";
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
import type { TreeSnapshot } from "../snapshot/types";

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
  birth: YearRange | null;
  death: YearRange | null;
}

export const sketchOf = (snapshot: TreeSnapshot, personId: string): Sketch => {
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

/** A relative of the same given name whom nothing speaks against. */
export const looksLike = (a: Sketch, b: Sketch): boolean =>
  shares(a.given, b.given) && fits(a, b);

/** Both sides of a pairing, each person sketched once. */
export class Sketches {
  private readonly sketches = new Map<string, Sketch>();
  readonly here: TreeSnapshot;
  readonly incoming: TreeSnapshot;

  constructor(here: TreeSnapshot, incoming: TreeSnapshot) {
    this.here = here;
    this.incoming = incoming;
  }

  of(side: "here" | "incoming", personId: string): Sketch {
    const key = `${side}:${personId}`;
    let sketch = this.sketches.get(key);
    if (!sketch) {
      sketch = sketchOf(this[side], personId);
      this.sketches.set(key, sketch);
    }
    return sketch;
  }

  /** The persons of one side by the sound of each of their whole names. */
  byName(
    side: "here" | "incoming",
    names: "full" | "named"
  ): Map<string, string[]> {
    const index = new Map<string, string[]>();
    for (const personId of this[side].persons.keys()) {
      for (const key of this.of(side, personId)[names]) {
        const list = index.get(key) ?? [];
        list.push(personId);
        index.set(key, list);
      }
    }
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
