import { beforeAll, describe, expect, test } from "bun:test";

import {
  createDemoTree,
  dateToColumns,
  fromCanonical,
  openTreeStore,
  placeChain,
  principalEvent,
} from "@urahn/core";
import type { LifeEvent, TreeSnapshot } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { movesOf } from "../../places/moves";
import {
  clustersOf,
  generationTies,
  heartOf,
  lifeOf,
  livesByPlace,
  livingAt,
  livingCurve,
  originsOf,
  peopleOf,
  sceneAt,
  spanOf,
  staysOf,
  trailsOf,
  whereAt,
} from "../lives";
import type { Life, Spot } from "../lives";

const NOW = 2026;

let snapshot: TreeSnapshot;
let lives: Life[];

const placeId = (name: string): string => {
  for (const place of snapshot.places.values()) {
    if (place.name === name && place.lat !== null) {
      return place.id;
    }
  }
  throw new Error(`No place named ${name}`);
};

beforeAll(async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await createDemoTree(store);
  snapshot = await store.snapshot();
  lives = [...snapshot.persons.keys()].flatMap((id) => {
    const life = lifeOf(snapshot, id, NOW);
    return life ? [life] : [];
  });
});

const VILLAGE: Spot = { lat: 51, lng: 13, placeId: "village" };
const TOWN: Spot = { lat: 53.5, lng: 10, placeId: "town" };
const MOVED: Life = {
  from: 1800,
  origin: VILLAGE,
  personId: "moved",
  stations: [
    { ...VILLAGE, year: 1800 },
    { ...TOWN, year: 1830 },
  ],
  to: 1860,
};
const STAYED: Life = {
  ...MOVED,
  personId: "stayed",
  stations: [{ ...VILLAGE, year: 1800 }],
};

describe("where somebody is in a year", () => {
  test("at the last place that is known, and on the way just before", () => {
    expect(whereAt(MOVED, 1799, 4)).toBeNull();
    expect(whereAt(MOVED, 1820, 4)).toMatchObject({
      at: { placeId: "village" },
    });
    expect(whereAt(MOVED, 1828, 4)).toMatchObject({ along: 0.5 });
    expect(whereAt(MOVED, 1840, 4)).toMatchObject({ at: { placeId: "town" } });
    expect(whereAt(MOVED, 1861, 4)).toBeNull();
  });

  test("everybody alive is at a place or on the way, nobody twice", () => {
    for (const year of [1750, 1848, 1900, 1990]) {
      const { gatherings, ways } = sceneAt(lives, year, 4);
      const living = livingAt(lives, year);
      const all = [
        ...gatherings.flatMap(({ personIds }) => personIds),
        ...ways.map(({ personId }) => personId),
      ];
      expect(all.length).toBe(living);
      expect(new Set(all).size).toBe(living);
    }
  });

  test("a move leaves a trail with the year it ended", () => {
    expect(trailsOf([MOVED, STAYED])).toMatchObject([
      { from: VILLAGE, to: { placeId: "town" }, year: 1830 },
    ]);
  });
});

describe("the map of all times", () => {
  test("everybody stands where their life began", () => {
    const people = originsOf(lives).flatMap(({ personIds }) => personIds);
    expect(people.length).toBe(lives.length);
  });

  test("lines join only different places", () => {
    for (const { from, to } of generationTies(snapshot, lives)) {
      expect(from.placeId).not.toBe(to.placeId);
    }
  });

  test("the span is in whole years, and the curve counts the living", () => {
    const span = spanOf([MOVED, STAYED]);
    expect(span).toEqual({ from: 1800, to: 1860 });
    expect(livingCurve([MOVED, STAYED], { from: 1790, to: 1870 }, 4)).toEqual([
      0, 2, 2, 2, 0,
    ]);
    expect(spanOf([])).toBeNull();
  });

  test("one who went far does not decide what the map opens with", () => {
    const far: Life = {
      ...MOVED,
      stations: [{ lat: 40.7, lng: -74, placeId: "overseas", year: 1850 }],
    };
    const heart = heartOf([STAYED, MOVED, STAYED, far]);
    expect(heart.map((spot) => spot.placeId)).not.toContain("overseas");
    expect(heart.map((spot) => spot.placeId)).toContain("town");
  });
});

describe("whose places the map shows", () => {
  test("the tree's person comes first, all are everybody once", () => {
    const [root = ""] = snapshot.persons.keys();
    const all = peopleOf(snapshot, root, "all");
    expect(all[0]).toBe(root);
    expect(all.length).toBe(snapshot.persons.size);
    const kin = new Set(peopleOf(snapshot, root, "kin"));
    for (const id of peopleOf(snapshot, root, "ancestors")) {
      expect(kin.has(id)).toBe(true);
    }
  });
});

const weight = (id: string) => (id === "village" ? 2 : 1);

describe("places close to each other", () => {
  const gatherings = [
    { ...TOWN, personIds: ["a"] },
    { ...VILLAGE, personIds: ["b", "c"] },
  ];

  test("are one, named after the place most lives touch", () => {
    const [only, ...more] = clustersOf(gatherings, weight, () => ({
      x: 0,
      y: 0,
    }));
    expect(more).toEqual([]);
    expect(only?.main.placeId).toBe("village");
    expect(only?.personIds.toSorted()).toEqual(["a", "b", "c"]);
  });

  test("come apart when there is room", () => {
    const apart = clustersOf(gatherings, weight, ({ lng }) => ({
      x: lng * 100,
      y: 0,
    }));
    expect(apart.length).toBe(2);
  });

  test("a life counts once at a place, however often it was there", () => {
    const often = {
      ...STAYED,
      stations: [...STAYED.stations, ...STAYED.stations],
    };
    expect(livesByPlace([often]).get("village")).toBe(1);
  });
});

describe("where the people of a place came from and went", () => {
  test("Hamburg: an emigrant came from Lindenthal and left for New York", () => {
    const hamburg = snapshot.places.get(placeId("Hamburg"));
    if (!hamburg) {
      throw new Error("The demo family has been to Hamburg");
    }
    const { came, went } = movesOf(snapshot, hamburg);
    expect(came.map((move) => move.placeId)).toContain(placeId("Lindenthal"));
    expect(went.map((move) => move.placeId)).toContain(placeId("New York"));
  });

  test("a move inside a place is none", () => {
    const country = [...snapshot.places.values()].find(
      ({ name }) => name === "Deutschland"
    );
    if (!country) {
      throw new Error("The demo family lives in Germany");
    }
    const { came } = movesOf(snapshot, country);
    expect(came.map((move) => move.placeId)).not.toContain(placeId("Dresden"));
  });
});

/** The tree with one event of a person said otherwise. */
const withEvent = (
  personId: string,
  type: LifeEvent["type"],
  change: Partial<LifeEvent>
): TreeSnapshot => {
  const event = principalEvent(snapshot, personId, [type]);
  if (!event) {
    throw new Error(`No ${type} of ${personId}`);
  }
  return {
    ...snapshot,
    events: new Map(snapshot.events).set(event.id, { ...event, ...change }),
  };
};

const dated = (canonical: string): Partial<LifeEvent> => {
  const columns = dateToColumns(fromCanonical(canonical));
  return columns;
};

const EXACT_DAY = /^\d+ [A-Z]{3} \d{4}$/u;

/** Somebody with a death at a place, and a life before it. */
const someone = (): Life => {
  const found = lives.find(({ personId, stations, to }) => {
    const death = principalEvent(snapshot, personId, ["death"]);
    const day = EXACT_DAY.test(death?.dateValue ?? "");
    return day && death?.placeId && stations.length > 2 && to < 1950;
  });
  if (!found) {
    throw new Error("Somebody in the demo family died somewhere");
  }
  return found;
};

describe("what an event does not say", () => {
  test("a death that did not happen ends no life there", () => {
    const { personId, to } = someone();
    const other = withEvent(personId, "death", { isNegated: true });
    const atEnd = (tree: TreeSnapshot) =>
      staysOf(tree, personId).filter(({ year }) => year === to).length;
    expect(atEnd(other)).toBe(atEnd(snapshot) - 1);
  });

  test("died after a year: alive at least until then", () => {
    const { personId } = someone();
    const other = withEvent(personId, "death", dated("AFT 1960"));
    const life = lifeOf(other, personId, NOW);
    expect(Math.floor(life?.to ?? 0)).toBeGreaterThanOrEqual(1960);
    expect(life?.stations.every(({ year }) => year < 1960)).toBe(true);
  });

  test("nobody moves after their death", () => {
    for (const { stations, to } of lives) {
      expect(stations.every(({ year }) => year <= to)).toBe(true);
    }
  });

  test("the country around a town is not another place", () => {
    const dresden = snapshot.places.get(placeId("Dresden"));
    if (!dresden) {
      throw new Error("The demo family knows Dresden");
    }
    const around = new Set(
      [...placeChain(snapshot, dresden.id)].map(({ id }) => id)
    );
    const { came, went } = movesOf(snapshot, dresden);
    for (const move of [...came, ...went]) {
      expect(around.has(move.placeId)).toBe(false);
    }
  });
});
