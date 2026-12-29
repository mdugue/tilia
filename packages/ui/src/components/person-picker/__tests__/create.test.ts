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
  // With a comma or in brackets, as it is written just as often.
  for (const text of [
    "Maria Schröder, geb. Müller",
    "Maria Schröder (geb. Müller)",
    "Schröder, Maria (geborene Müller)",
  ]) {
    expect(namesFromText(text)).toEqual([born, married]);
  }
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

const labels = (text: string, surnames: string[]) =>
  namesToCreate(text, surnames).map((offer) => offer.label);

test("a given name alone is offered with the family's surnames first", () => {
  expect(labels("Anna", ["Lindner", "Weber"])).toEqual([
    "Anna Lindner",
    "Anna Weber",
    "Anna",
  ]);
  // Several words may end in a surname of their own: as typed comes first.
  expect(labels("Anna Maria", ["Lindner"])).toEqual([
    "Anna Maria",
    "Anna Maria Lindner",
  ]);
});

test("an offered surname of several words stays one surname", () => {
  const [offer] = namesToCreate("Anna", ["García López"]);
  expect(offer?.label).toBe("Anna García López");
  expect(namesFromText(offer?.text ?? "")).toEqual([
    { given: "Anna", surname: "García López" },
  ]);
  expect(labels("Anna García López", ["García López"])).toEqual([
    "Anna García López",
  ]);
});

test("a text that names its surname is offered as it is", () => {
  expect(labels("Anna lindner", ["Lindner", "Weber"])).toEqual([
    "Anna lindner",
  ]);
  expect(labels("Koch, Anna", ["Lindner"])).toEqual(["Koch, Anna"]);
  expect(labels("Anna Wolf geb. Lang", ["Lindner"])).toEqual([
    "Anna Wolf geb. Lang",
  ]);
  expect(labels("Anna", [])).toEqual(["Anna"]);
  expect(labels("  ", ["Lindner"])).toEqual([]);
});
