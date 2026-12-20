import { expect, test } from "bun:test";

import { namesToCreate, nameFromText, namesFromText } from "../create";

test("reads a typed name as given names and surname", () => {
  expect(nameFromText("Anna Maria Wolf")).toEqual({
    given: "Anna Maria",
    surname: "Wolf",
  });
  expect(nameFromText("  Wolf,  Anna Maria ")).toEqual({
    given: "Anna Maria",
    surname: "Wolf",
  });
  expect(nameFromText("Anna")).toEqual({ given: "Anna", surname: null });
});

test("a name with geb. gives the birth name first and the married name", () => {
  const born = { given: "Maria", surname: "Müller", type: "birth" } as const;
  const married = {
    given: "Maria",
    surname: "Schröder",
    type: "married",
  } as const;
  expect(namesFromText("Maria Schröder geb. Müller")).toEqual([born, married]);
  expect(namesFromText("Schröder, Maria geb. Müller")).toEqual([born, married]);
  expect(namesFromText("Maria Schröder geborene Müller")).toEqual([
    born,
    married,
  ]);
  expect(namesFromText("Marie Dupont née Martin")).toEqual([
    { given: "Marie", surname: "Martin", type: "birth" },
    { given: "Marie", surname: "Dupont", type: "married" },
  ]);
  expect(namesFromText("Anna Wolf")).toEqual([
    { given: "Anna", surname: "Wolf" },
  ]);
  // One word before the marker is her given name, as church books write.
  expect(namesFromText("Anna geb. Lang")).toEqual([
    { given: "Anna", surname: "Lang", type: "birth" },
  ]);
  // "Gebhard" is a name, not the word.
  expect(namesFromText("Gebhard Wolf")).toEqual([
    { given: "Gebhard", surname: "Wolf" },
  ]);
});

test("a given name alone is offered with the family's surnames first", () => {
  expect(namesToCreate("Anna", ["Lindner", "Weber"])).toEqual([
    "Anna Lindner",
    "Anna Weber",
    "Anna",
  ]);
  // Several words may end in a surname of their own: as typed comes first.
  expect(namesToCreate("Anna Maria", ["Lindner"])).toEqual([
    "Anna Maria",
    "Anna Maria Lindner",
  ]);
});

test("a text that names its surname is offered as it is", () => {
  expect(namesToCreate("Anna lindner", ["Lindner", "Weber"])).toEqual([
    "Anna lindner",
  ]);
  expect(namesToCreate("Koch, Anna", ["Lindner"])).toEqual(["Koch, Anna"]);
  expect(namesToCreate("Anna Wolf geb. Lang", ["Lindner"])).toEqual([
    "Anna Wolf geb. Lang",
  ]);
  expect(namesToCreate("Anna", [])).toEqual(["Anna"]);
  expect(namesToCreate("  ", ["Lindner"])).toEqual([]);
});
