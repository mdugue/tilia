import { beforeAll, describe, expect, test } from "bun:test";
import path from "node:path";

import {
  addEvent,
  addPerson,
  addPlace,
  openTreeStore,
  placeLabel,
} from "@urahn/core";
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

const PACKED = path.join(import.meta.dir, "..", "gazetteer.bin");

const groupsOf = (completions: readonly Completion[]) =>
  Object.fromEntries(
    completions.map(({ group, place }) => [place.name, group])
  );

/** `["Freital", "Sachsen"]`: a place, what it lies in, and so on. */
const treeWith = async (...chains: string[][]) =>
  await treeOf((tx) => {
    const made = new Map<string, string>();
    for (const chain of chains) {
      let parentId: string | null = null;
      for (const [index, name] of [...chain.entries()].toReversed()) {
        const key = chain.slice(index).join(",");
        const id: string =
          made.get(key) ?? addPlace(tx, { name, parentId, type: "other" });
        made.set(key, id);
        parentId = id;
      }
    }
  });

describe("with the directory that comes with the app", () => {
  let text = "";
  beforeAll(async () => {
    const packed = await Bun.file(PACKED).bytes();
    text = new TextDecoder().decode(Bun.gunzipSync(packed));
  });

  const lookUp = (snapshot: TreeSnapshot): Completion[] =>
    completionsOf(
      snapshot,
      findNamed(text, new Set(namesToAsk(snapshot))),
      "de"
    );
  const completed = async (...chains: string[][]) => {
    const { snapshot, store } = await treeWith(...chains);
    await store.write((tx) => {
      completePlaces(tx, snapshot, chosenOf(lookUp(snapshot)));
    });
    const after = await store.snapshot();
    return [...after.places.values()]
      .map((place) => `${placeLabel(after, place.id)} (${place.type})`)
      .toSorted();
  };

  test("a parent that says otherwise needs a look", async () => {
    const { snapshot } = await treeWith(
      ["Löbau", "Westpreußen", "Deutschland"],
      ["Freystadt", "Schlesien", "Deutschland"],
      ["Köln, Mecklenburg, Deutschland"],
      ["Freital", "Sachsen", "Deutschland"]
    );
    expect(groupsOf(lookUp(snapshot))).toMatchObject({
      Freital: "certain",
      Freystadt: "choice",
      "Köln, Mecklenburg, Deutschland": "choice",
      Löbau: "choice",
    });
  });

  test("the state written after a town decides between two", async () => {
    const { snapshot } = await treeWith(["Essen, Niedersachsen, Deutschland"]);
    const [first] = lookUp(snapshot);
    expect(first?.candidates[0]?.levels.map(({ name }) => name)).toContain(
      "Niedersachsen"
    );
  });

  test("a region is not the hamlet once called alike", async () => {
    const { snapshot } = await treeWith(["Böhmen"]);
    expect(groupsOf(lookUp(snapshot))).toEqual({ Böhmen: "choice" });
  });

  test("a country taken in the same step is not the town of a district", async () => {
    // The directory has no position for the town of this district.
    expect(await completed(["Tschechien"], ["Neuerlaa"])).toContain(
      "Neuerlaa, Erlaa, Wien, Österreich (district)"
    );
  });

  test("a state that is one town is not made around it", async () => {
    expect(await completed(["Praha"], ["Luxemburg-Stadt"])).toContain(
      "Praha, Tschechien (city)"
    );
    expect(await completed(["Hamburg", "Hamburg", "Deutschland"])).toEqual([
      "Deutschland (country)",
      "Hamburg, Deutschland (state)",
      "Hamburg, Hamburg, Deutschland (city)",
    ]);
  });

  test("a country is known by its short name", async () => {
    const { snapshot } = await treeWith(["USA"]);
    expect(lookUp(snapshot)[0]?.candidates[0]?.found.type).toBe("country");
    expect(await completed(["Alabama", "USA"], ["Chicago"])).toContain(
      "Chicago, Illinois, USA (city)"
    );
  });

  test("a district lies in its town, whatever the tree calls that", async () => {
    expect(await completed(["Cologne"], ["Köln-Ehrenfeld"])).toEqual([
      "Cologne, Nordrhein-Westfalen, Deutschland (city)",
      "Deutschland (country)",
      "Köln-Ehrenfeld, Cologne, Nordrhein-Westfalen, Deutschland (district)",
      "Nordrhein-Westfalen, Deutschland (state)",
    ]);
    expect(await completed(["Stettin"], ["Podejuch"])).toContain(
      "Podejuch, Stettin, Woiwodschaft Westpommern, Polen (district)"
    );
  });
});
