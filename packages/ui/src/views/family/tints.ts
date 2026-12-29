import { usePreference } from "@ui-sdk/react/preferences";
import type { Sex } from "@urahn/core";

import { groupBy } from "../../lib/group-by";
import { personTintPreference } from "../../state/settings";
import type { PersonRow } from "../persons/rows";
import { useFamilyFilter } from "./filter";

/*
 * The colour of a person wherever everybody is shown and in the ancestor
 * charts: that of their sex, or of their surname where the setting says so
 * (`personTintPreference`). Everybody has one, so that a large family is no
 * grey field from afar. It comes from the whole project: a filter changes
 * nobody's colour.
 */

/** A colour as a value for a style. */
export type Tint = string;

const SEX_TINT: Record<Sex, Tint> = {
  F: "var(--urahn-sex-f)",
  M: "var(--urahn-sex-m)",
  U: "var(--urahn-tint-none)",
  X: "var(--urahn-sex-x)",
};

/** As many as there are colours for surnames in styles.css. */
const NAME_TINTS: readonly Tint[] = Array.from(
  { length: 8 },
  (_, index) => `var(--urahn-tint-${index})`
);

/** Nothing is known that a colour could say. */
export const NO_TINT = SEX_TINT.U;

/** Which lie below where many are drawn: those without a colour last. */
const ORDER: readonly Tint[] = [
  SEX_TINT.M,
  SEX_TINT.F,
  SEX_TINT.X,
  ...NAME_TINTS,
  NO_TINT,
];

export type TintOf = (personId: string) => Tint;
export type TintBy = "sex" | "surname";

/**
 * The most frequent surnames have a colour each; the rarer ones share them,
 * in turn, since a name that stands beside another should still differ.
 */
const tintsOfNames = (rows: readonly PersonRow[]): Map<string, Tint> => {
  const counts = new Map<string, number>();
  for (const { surname } of rows) {
    if (surname) {
      counts.set(surname, (counts.get(surname) ?? 0) + 1);
    }
  }
  const names = [...counts].toSorted(
    ([a, many], [b, more]) => more - many || a.localeCompare(b)
  );
  return new Map(
    names.map(([surname], index) => [
      surname,
      NAME_TINTS[index % NAME_TINTS.length] ?? NO_TINT,
    ])
  );
};

const build = (rows: readonly PersonRow[], by: TintBy): TintOf => {
  const names = by === "surname" ? tintsOfNames(rows) : null;
  const tints = new Map(
    rows.map(({ id, sex, surname }) => [
      id,
      names ? (names.get(surname) ?? NO_TINT) : SEX_TINT[sex],
    ])
  );
  return (personId) => tints.get(personId) ?? NO_TINT;
};

const known: Record<TintBy, WeakMap<readonly PersonRow[], TintOf>> = {
  sex: new WeakMap(),
  surname: new WeakMap(),
};

/** The same function for the same rows, so that what was drawn stays. */
export const tintsOf = (rows: readonly PersonRow[], by: TintBy): TintOf => {
  const tintOf = known[by].get(rows) ?? build(rows, by);
  known[by].set(rows, tintOf);
  return tintOf;
};

export const useTints = (): TintOf => {
  const { rows } = useFamilyFilter();
  const { value } = usePreference(personTintPreference);
  return tintsOf(rows, value === "surname" ? "surname" : "sex");
};

/** Persons by colour: a list for each. */
export const byTint = <Item>(
  items: readonly Item[],
  tintOf: (item: Item) => Tint
): { items: Item[]; tint: Tint }[] =>
  [...groupBy(items, tintOf)]
    .map(([tint, group]) => ({ items: group, tint }))
    .toSorted((a, b) => ORDER.indexOf(a.tint) - ORDER.indexOf(b.tint));
