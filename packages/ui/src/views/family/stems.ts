import type { PersonRow } from "../persons/rows";

/*
 * Which surnames have a colour of their own: the most frequent ones of the
 * whole project, whoever is searched for, so that a name keeps its colour
 * in every lens that shows everybody and while a filter changes.
 */

/** As many as there are colours (`--urahn-stem-…` in styles.css). */
const COLOURS = 8;
/** A name fewer persons have is no branch of the family yet. */
const LEAST = 3;

export interface Stem {
  surname: string;
  count: number;
}

export interface Stems {
  /** The most frequent first; the place in the list is the colour. */
  stems: readonly Stem[];
  /** The colour of a person; `-1` for every other name. */
  of: (personId: string) => number;
}

const known = new WeakMap<readonly PersonRow[], Stems>();

const build = (rows: readonly PersonRow[]): Stems => {
  const counts = new Map<string, number>();
  for (const { surname } of rows) {
    if (surname) {
      counts.set(surname, (counts.get(surname) ?? 0) + 1);
    }
  }
  const stems = [...counts]
    .filter(([, count]) => count >= LEAST)
    .toSorted(([a, many], [b, more]) => more - many || a.localeCompare(b))
    .slice(0, COLOURS)
    .map(([surname, count]) => ({ count, surname }));
  const places = new Map(stems.map(({ surname }, index) => [surname, index]));
  const persons = new Map(
    rows.flatMap(({ id, surname }) => {
      const place = places.get(surname);
      return place === undefined ? [] : [[id, place] as const];
    })
  );
  return { of: (personId) => persons.get(personId) ?? -1, stems };
};

export const stemsOf = (rows: readonly PersonRow[]): Stems => {
  const stems = known.get(rows) ?? build(rows);
  known.set(rows, stems);
  return stems;
};

/** The colour of a stem, as a value for a style. */
export const stemColour = (stem: number): string =>
  stem < 0 ? "var(--urahn-stem-other)" : `var(--urahn-stem-${stem})`;

/** Persons by colour: a list for each, and last those without one. */
export const byStem = <Item>(
  items: readonly Item[],
  stemOf: (item: Item) => number
): { items: Item[]; stem: number }[] => {
  const groups = new Map<number, Item[]>();
  for (const item of items) {
    const stem = stemOf(item);
    const group = groups.get(stem);
    if (group) {
      group.push(item);
    } else {
      groups.set(stem, [item]);
    }
  }
  return [...groups]
    .map(([stem, group]) => ({ items: group, stem }))
    .toSorted(
      (a, b) => Number(a.stem < 0) - Number(b.stem < 0) || a.stem - b.stem
    );
};
