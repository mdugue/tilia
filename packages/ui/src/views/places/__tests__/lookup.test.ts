import { describe, expect, test } from "bun:test";

import { addPlace, openTreeStore, placeLabel } from "@urahn/core";
import type { Tx } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import type { GeocodeHit } from "../../../components/map/geocode";
import {
  addNames,
  compareHit,
  makeParent,
  missingNames,
  planParent,
  takenValues,
} from "../lookup";

const FREITAL: GeocodeHit = {
  label: "Freital, Sächsische Schweiz-Osterzgebirge, Sachsen, Deutschland",
  lat: 51.016,
  levels: [
    { name: "Sächsische Schweiz-Osterzgebirge", type: "county" },
    { name: "Sachsen", type: "state" },
    { name: "Deutschland", type: "country" },
  ],
  lng: 13.65,
  name: "Freital",
  names: [{ language: "de", name: "Freital" }],
  type: "city",
};

/** A tree with only the places the test makes. */
const treeWith = async <Made>(make: (tx: Tx) => Made) => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const made = await store.write(make);
  return { made, snapshot: await store.snapshot(), store };
};

const germany = (tx: Tx) => {
  const country = addPlace(tx, { name: "Deutschland", type: "country" });
  const state = addPlace(tx, {
    name: "Sachsen",
    parentId: country,
    type: "state",
  });
  return { country, state };
};

const EMPTY = { parentId: null, position: "", type: "other" } as const;

describe("planParent", () => {
  test("makes state and country, never the county", async () => {
    const { snapshot, store } = await treeWith(() => null);
    const plan = planParent(snapshot, FREITAL);
    expect(plan?.label).toBe("Sachsen, Deutschland");
    if (!plan) {
      throw new Error("No plan");
    }
    const parentId = await store.write((tx) => makeParent(tx, plan));
    const after = await store.snapshot();
    expect(placeLabel(after, parentId)).toBe("Sachsen, Deutschland");
    expect(after.places.size).toBe(2);
  });

  test("uses the places the tree has", async () => {
    const { made, snapshot } = await treeWith(germany);
    expect(planParent(snapshot, FREITAL)).toEqual({
      create: [],
      label: "Sachsen, Deutschland",
      parentId: made.state,
    });
  });

  test("uses the county when the tree has it", async () => {
    const { made, snapshot } = await treeWith((tx) =>
      addPlace(tx, {
        name: "Sächsische Schweiz-Osterzgebirge",
        parentId: germany(tx).state,
        type: "county",
      })
    );
    expect(planParent(snapshot, FREITAL)?.parentId).toBe(made);
  });

  test("a place of the same name elsewhere is not taken", async () => {
    const { snapshot } = await treeWith((tx) => {
      const country = addPlace(tx, { name: "Ungarn", type: "country" });
      addPlace(tx, { name: "Sachsen", parentId: country, type: "state" });
    });
    expect(
      planParent(snapshot, FREITAL)?.create.map(({ name }) => name)
    ).toEqual(["Sachsen", "Deutschland"]);
  });

  test("a town is not the county called like it", async () => {
    const { made, snapshot } = await treeWith((tx) => {
      const { state } = germany(tx);
      addPlace(tx, { name: "Meißen", parentId: state, type: "city" });
      addPlace(tx, { name: "Meißen", parentId: state, type: "other" });
      return state;
    });
    const [, ...outer] = FREITAL.levels;
    const levels = [{ name: "Meißen", type: "county" } as const, ...outer];
    const plan = planParent(snapshot, { ...FREITAL, levels });
    expect(plan?.parentId).toBe(made);
  });

  test("a place is never put into itself or what lies in it", async () => {
    const { made, snapshot } = await treeWith(germany);
    const hidden = new Set([made.state]);
    expect(planParent(snapshot, FREITAL, hidden)).toEqual({
      create: [{ name: "Sachsen", type: "state" }],
      label: "Sachsen, Deutschland",
      parentId: made.country,
    });
  });

  test("a church gets its town", async () => {
    const { snapshot } = await treeWith(germany);
    const plan = planParent(snapshot, {
      ...FREITAL,
      levels: [{ name: "Freital", type: "city" }, ...FREITAL.levels],
      name: "Christuskirche",
      type: "building",
    });
    expect(plan?.create).toEqual([{ name: "Freital", type: "city" }]);
  });

  test("a country lies in nothing", async () => {
    const { snapshot } = await treeWith(() => null);
    const hit: GeocodeHit = { ...FREITAL, levels: [], type: "country" };
    expect(planParent(snapshot, hit)).toBeNull();
  });
});

describe("compareHit", () => {
  test("fills what is empty", async () => {
    const { snapshot } = await treeWith(germany);
    const plan = planParent(snapshot, FREITAL);
    expect(compareHit(snapshot, FREITAL, plan, EMPTY)).toEqual({
      differs: [],
      empty: ["type", "parentId", "position"],
    });
  });

  test("only names what is entered otherwise", async () => {
    const { made, snapshot } = await treeWith(germany);
    const plan = planParent(snapshot, FREITAL);
    const holds = {
      parentId: made.country,
      position: "50, 10",
      type: "village",
    } as const;
    expect(compareHit(snapshot, FREITAL, plan, holds)).toEqual({
      differs: ["type", "parentId", "position"],
      empty: [],
    });
  });

  test("a county within the state and a spot nearby say the same", async () => {
    const { made, snapshot } = await treeWith((tx) =>
      addPlace(tx, {
        name: "Amtshauptmannschaft Dresden",
        parentId: germany(tx).state,
        type: "county",
      })
    );
    const plan = planParent(snapshot, FREITAL);
    const holds = {
      parentId: made,
      position: "51.02, 13.652",
      type: "city",
    } as const;
    expect(compareHit(snapshot, FREITAL, plan, holds)).toEqual({
      differs: [],
      empty: [],
    });
    expect(takenValues(FREITAL, ["position"])).toEqual({
      position: "51.016, 13.65",
    });
  });
});

describe("missingNames", () => {
  test("adds other names once and leaves the place its own", async () => {
    const said = [
      { language: "pl", name: "Wrocław" },
      { language: "de", name: "Breslau" },
      { language: "la", name: "Vratislavia" },
    ];
    const names = missingNames(said, ["Breslau", "vratislavia"]);
    expect(names).toEqual([{ language: "pl", name: "Wrocław" }]);
    const { made, snapshot } = await treeWith((tx) => {
      const id = addPlace(tx, { name: "Breslau", type: "city" });
      addNames(tx, id, names);
      return id;
    });
    expect(snapshot.places.get(made)?.name).toBe("Breslau");
    expect(
      snapshot.placeNamesByPlace.get(made)?.map(({ name }) => name)
    ).toEqual(["Wrocław"]);
  });
});
