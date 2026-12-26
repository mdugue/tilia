import { expect, test } from "bun:test";

import type { PersonRow } from "../../persons/rows";
import { byTint, NO_TINT, tintsOf } from "../tints";

const row = (id: string, sex: string, surname: string): PersonRow =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- only these fields count here
  ({ id, sex, surname }) as PersonRow;

const ROWS = [
  row("anna", "F", "Lindner"),
  row("johann", "M", "Lindner"),
  row("rosa", "F", "Wolf"),
  row("unknown", "U", ""),
];

test("by sex everybody of one has the same colour, whatever their name", () => {
  const tintOf = tintsOf(ROWS, "sex");
  expect(tintOf("anna")).toBe(tintOf("rosa"));
  expect(tintOf("anna")).not.toBe(tintOf("johann"));
  expect(tintOf("unknown")).toBe(NO_TINT);
  expect(tintOf("nobody")).toBe(NO_TINT);
  expect(tintsOf(ROWS, "sex")).toBe(tintOf);
});

test("by surname every name has a colour, however rare it is", () => {
  const names = Array.from({ length: 30 }, (_, index) =>
    row(`p${index}`, "M", `Name ${index}`)
  );
  const tintOf = tintsOf([...ROWS, ...names], "surname");
  expect(tintOf("anna")).toBe(tintOf("johann"));
  expect(tintOf("anna")).not.toBe(tintOf("rosa"));
  expect(names.every(({ id }) => tintOf(id) !== NO_TINT)).toBe(true);
  expect(tintOf("unknown")).toBe(NO_TINT);
});

test("byTint puts those without a colour last", () => {
  const tintOf = tintsOf(ROWS, "sex");
  const groups = byTint(["unknown", "anna", "johann", "rosa"], tintOf);
  expect(groups.map(({ items }) => items)).toEqual([
    ["johann"],
    ["anna", "rosa"],
    ["unknown"],
  ]);
});
