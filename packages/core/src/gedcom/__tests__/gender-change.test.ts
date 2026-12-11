import { describe, expect, test } from "bun:test";

import { eventsOfPerson, isNameWithheld } from "../../snapshot";
import type { TreeSnapshot } from "../../snapshot/types";
import { exportGedcom } from "../index.ts";
import { fixedNow, importText } from "./helpers.ts";

const person = (death = "") => `0 HEAD
1 GEDC
2 VERS 7.0
0 @I1@ INDI
1 NAME Jonas /Beispiel/
2 TYPE OTHER
3 PHRASE changed
1 NAME Julia /Beispiel/
2 TYPE BIRTH
1 SEX M
1 BIRT
2 DATE 1990
1 EVEN
2 TYPE Gender Change
2 DATE 2019
${death}0 TRLR
`;

const exported = (snapshot: TreeSnapshot) =>
  exportGedcom(snapshot, { now: fixedNow, version: "7.0" }).text;

/** The same tree with every name's own choice set to `withhold`. */
const withChoice = (
  snapshot: TreeSnapshot,
  withhold: boolean | null
): TreeSnapshot => {
  const names = new Map(
    [...snapshot.names].map(([id, name]) => [id, { ...name, withhold }])
  );
  const namesByPerson = new Map(
    [...snapshot.namesByPerson].map(([id, list]) => [
      id,
      list.map((name) => names.get(name.id) ?? name),
    ])
  );
  return { ...snapshot, names, namesByPerson };
};

describe("a change of the gender entry", () => {
  test("is read as its own kind of event, and the name after it too", async () => {
    const { snapshot } = await importText(person());
    const [id] = snapshot.persons.keys();
    const types = eventsOfPerson(snapshot, id ?? "").map(
      ({ event }) => event.type
    );
    expect(types).toContain("gender_change");
    expect(
      (snapshot.namesByPerson.get(id ?? "") ?? []).map((name) => name.type)
    ).toEqual(["changed", "birth"]);
  });

  test("the earlier name of a living person is not passed on", async () => {
    const { snapshot } = await importText(person());
    const text = exported(snapshot);
    expect(text).toContain("1 NAME Jonas /Beispiel/");
    expect(text).not.toContain("Julia");
    expect(text).toContain("2 TYPE Gender Change");
    const birthName = [...snapshot.names.values()].find(
      (name) => name.given === "Julia"
    );
    expect(birthName && isNameWithheld(snapshot, birthName)).toBe(true);
  });

  test("a choice made for the name holds", async () => {
    const { snapshot } = await importText(person());
    expect(exported(withChoice(snapshot, false))).toContain("Julia");
    expect(exported(withChoice(snapshot, true))).not.toContain("Julia");
    // The primary name always goes along.
    expect(exported(withChoice(snapshot, true))).toContain("Jonas");
  });

  test("the earlier name of someone who died is passed on", async () => {
    const { snapshot } = await importText(person("1 DEAT\n2 DATE 2024\n"));
    expect(exported(snapshot)).toContain("Julia");
  });

  test("reads back as it was written", async () => {
    const { snapshot } = await importText(person());
    const again = await importText(exported(withChoice(snapshot, false)));
    const [id] = again.snapshot.persons.keys();
    expect(
      eventsOfPerson(again.snapshot, id ?? "").map(({ event }) => event.type)
    ).toContain("gender_change");
    expect(
      (again.snapshot.namesByPerson.get(id ?? "") ?? []).map(
        (name) => name.type
      )
    ).toEqual(["changed", "birth"]);
  });
});
