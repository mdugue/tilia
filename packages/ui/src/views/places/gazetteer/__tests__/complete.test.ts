import { describe, expect, test } from "bun:test";
import path from "node:path";

import { addEvent, addPerson, addPlace, openTreeStore } from "@urahn/core";
import type { PlaceInput, TreeSnapshot, Tx } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { completePlaces, completionsOf, namesToAsk } from "../complete";
import type { Chosen, Completion } from "../complete";
import { findNamed } from "../directory";

/** A small directory, written as the script writes the large one. */
const DIRECTORY = [
  "*DE",
  "+Sachsen\tSaxony\tSajonia\tSaxe\tSaxônia",
  "-",
  "Dresden\tT19\t51051\t13738\t\tDrážďany",
  "Löbtau\tD0\t51044\t13695\tDresden|51051|13738",
  "-Landkreis Sächsische Schweiz",
  "Freital\tT15\t51002\t13649\t",
  "Hainsberg\tD0\t50987\t13640\tFreital|51002|13649",
  "Neustadt in Sachsen\tT13\t51028\t14217\t",
  "+Bayern\tBavaria\tBaviera\tBavière\tBaviera",
  "-Landkreis Passau",
  "München\tV0\t48667\t13460\tHutthurm",
  "-",
  "München\tT20\t48137\t11575\t\tMonachium",
  "Neustadt\tT13\t49730\t12170\t",
  "Weiler\tV0\t47600\t10200\t",
  "*AT",
  "+Salzburg",
  "-",
  "Salzburg\tT17\t47799\t13044\t",
  "*PL",
  "+Niederschlesien\tLower Silesia\tBaja Silesia\tBasse-Silésie\tBaixa Silésia",
  "-",
  "Wrocław\tT19\t51100\t17033\t\tBreslau",
].join("\n");

const treeOf = async (build: (tx: Tx) => void) => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await store.write(build);
  return { snapshot: await store.snapshot(), store };
};

const withPlaces =
  (...inputs: PlaceInput[]) =>
  (tx: Tx) => {
    for (const input of inputs) {
      addPlace(tx, input);
    }
  };

const complete = (snapshot: TreeSnapshot): Completion[] =>
  completionsOf(
    snapshot,
    findNamed(DIRECTORY, new Set(namesToAsk(snapshot))),
    "de"
  );

const chosenOf = (completions: readonly Completion[]): Chosen[] =>
  completions.flatMap(({ candidates: [candidate], group, place }) =>
    group === "certain" && candidate ? [{ candidate, place }] : []
  );

const placeNamed = (snapshot: TreeSnapshot, name: string) => {
  const place = [...snapshot.places.values()].find(
    (candidate) => candidate.name === name
  );
  if (!place) {
    throw new Error(`No place called ${name}`);
  }
  return place;
};

/** What each place would become, by its name. */
const readAs = (completions: readonly Completion[]) =>
  Object.fromEntries(
    completions.map(({ candidates, group, place }) => [
      place.name,
      [
        group === "certain",
        candidates.length,
        candidates[0]?.levels.map(({ name }) => name).join(", ") ?? null,
      ],
    ])
  );

describe("what the directory knows of a place", () => {
  test("one find is certain, several wait for a choice, none is said", async () => {
    const { snapshot } = await treeOf(
      withPlaces(
        { name: "Freital", type: "other" },
        { name: "Neustadt", type: "other" },
        { name: "Nirgendwo", type: "other" }
      )
    );
    expect(readAs(complete(snapshot))).toEqual({
      Freital: [true, 1, "Landkreis Sächsische Schweiz, Sachsen, Deutschland"],
      Neustadt: [
        false,
        2,
        "Landkreis Sächsische Schweiz, Sachsen, Deutschland",
      ],
      Nirgendwo: [false, 0, null],
    });
  });

  test("a large city is meant by its name, and Salzburg is the city", async () => {
    const { snapshot } = await treeOf((tx) => {
      const id = addPlace(tx, { name: "Salzburg", type: "other" });
      addPlace(tx, { name: "München", type: "other" });
      const personId = addPerson(tx, {});
      addEvent(tx, { placeId: id, principalId: personId, type: "birth" });
    });
    expect(readAs(complete(snapshot))).toMatchObject({
      München: [true, 2, "Bayern, Deutschland"],
      Salzburg: [true, 1, "Salzburg, Österreich"],
    });
  });

  test("a part of a town is read from brackets, a dash and a comma", async () => {
    const { snapshot } = await treeOf(
      withPlaces(
        { name: "Freital (Hainsberg)", type: "other" },
        { name: "Dresden-Löbtau", type: "other" },
        { name: "Neustadt, Bayern", type: "other" }
      )
    );
    expect(readAs(complete(snapshot))).toMatchObject({
      "Dresden-Löbtau": [true, 1, "Dresden, Sachsen, Deutschland"],
      "Freital (Hainsberg)": [
        true,
        1,
        "Freital, Landkreis Sächsische Schweiz, Sachsen, Deutschland",
      ],
      "Neustadt, Bayern": [true, 1, "Bayern, Deutschland"],
    });
  });

  test("a parent that says otherwise and other coordinates take the tick away", async () => {
    const { snapshot } = await treeOf((tx) => {
      const parentId = addPlace(tx, { name: "Bayern", type: "state" });
      addPlace(tx, { name: "Freital", parentId, type: "other" });
      addPlace(tx, { lat: 10, lng: 10, name: "Dresden", type: "other" });
      addPlace(tx, { name: "Neustadt", parentId, type: "other" });
    });
    const found = readAs(complete(snapshot));
    expect(found.Freital?.[0]).toBe(false);
    expect(found.Dresden).toBeUndefined();
    expect(found.Neustadt).toEqual([true, 1, "Bayern, Deutschland"]);
  });

  test("a hamlet far from where the family lived waits for a look", async () => {
    const { snapshot } = await treeOf((tx) => {
      const personId = addPerson(tx, {});
      for (const [name, type] of [
        ["Weiler", "birth"],
        ["Freital", "death"],
      ] as const) {
        const placeId = addPlace(tx, { name, type: "other" });
        addEvent(tx, { placeId, principalId: personId, type });
      }
    });
    const found = readAs(complete(snapshot));
    expect(found.Weiler?.[0]).toBe(false);
  });

  test("a place that says everything is not asked for", async () => {
    const { snapshot } = await treeOf((tx) => {
      const parentId = addPlace(tx, { name: "Deutschland", type: "country" });
      addPlace(tx, {
        lat: 51,
        lng: 13,
        name: "Freital",
        parentId,
        type: "city",
      });
      addPlace(tx, { name: "Kirche", parentId, type: "building" });
    });
    expect(namesToAsk(snapshot)).toEqual([]);
  });
});

test("a short name finds the places that add something to it", () => {
  const found = findNamed(
    [
      "*DE",
      "Neustadt (Hessen)\tT13\t50848\t9118\t",
      "Neustadt an der Aisch\tT13\t49579\t10607\t",
      "Lauterbach/Schwarzwald\tO11\t48230\t8343\t",
      "Alte Neustadt\tD0\t52140\t11640\t",
    ].join("\n"),
    new Set(["neustadt", "lauterbach"])
  );
  expect(found.get("neustadt")?.map(({ name }) => name)).toEqual([
    "Neustadt (Hessen)",
    "Neustadt an der Aisch",
  ]);
  expect(found.get("lauterbach")).toHaveLength(1);
});

describe("completing places", () => {
  test("uses what the tree has, makes the rest once, and is one step", async () => {
    const { snapshot, store } = await treeOf(
      withPlaces(
        { name: "Sachsen", type: "state" },
        { name: "Freital", type: "other" },
        { name: "Dresden-Löbtau", type: "other" },
        { name: "München", type: "other" },
        { name: "Breslau", type: "other" }
      )
    );
    await store.write((tx) => {
      completePlaces(tx, snapshot, chosenOf(complete(snapshot)));
    });
    const after = await store.snapshot();
    const names = [...after.places.values()].map(({ name }) => name);
    expect(names.toSorted()).toEqual([
      "Bayern",
      "Breslau",
      "Deutschland",
      "Dresden",
      "Dresden-Löbtau",
      "Freital",
      "München",
      "Niederschlesien",
      "Polen",
      "Sachsen",
    ]);
    const saxony = placeNamed(after, "Sachsen");
    expect(saxony.parentId).toBe(placeNamed(after, "Deutschland").id);
    expect(placeNamed(after, "Freital")).toMatchObject({
      lat: 51.002,
      parentId: saxony.id,
      type: "city",
    });
    // The town made for its district is on the map as well.
    expect(placeNamed(after, "Dresden")).toMatchObject({
      lat: 51.051,
      parentId: saxony.id,
    });
    // It keeps its name; the one it has today is added.
    const { id } = placeNamed(after, "Breslau");
    expect(after.placeNamesByPlace.get(id)?.map(({ name }) => name)).toEqual([
      "Wrocław",
    ]);
    expect(complete(after)).toEqual([]);
    await store.undo();
    const before = await store.snapshot();
    expect(before.places.size).toBe(5);
  });

  test("changes nothing that was entered", async () => {
    const { snapshot, store } = await treeOf((tx) => {
      const parentId = addPlace(tx, { name: "Sachsen", type: "other" });
      addPlace(tx, { name: "Freital", parentId, type: "village" });
    });
    await store.write((tx) => {
      completePlaces(tx, snapshot, chosenOf(complete(snapshot)));
    });
    const after = await store.snapshot();
    const { lat, parentId, type } = placeNamed(after, "Freital");
    expect({ lat, parentId, type }).toEqual({
      lat: 51.002,
      parentId: placeNamed(after, "Sachsen").id,
      type: "village",
    });
  });
});

test("the directory that comes with the app can be read", async () => {
  const packed = await Bun.file(
    path.join(import.meta.dir, "..", "gazetteer.bin")
  ).bytes();
  const text = new TextDecoder().decode(Bun.gunzipSync(packed));
  const found = findNamed(text, new Set(["freital", "breslau", "tschechien"]));
  expect(found.get("freital")?.[0]).toMatchObject({
    country: "DE",
    name: "Freital",
    type: "city",
  });
  expect(found.get("breslau")?.map(({ name }) => name)).toContain("Wrocław");
  expect(found.get("tschechien")?.[0]?.type).toBe("country");
}, 20_000);
