import { describe, expect, test } from "bun:test";

import {
  birthOf,
  displayName,
  eventsOfPerson,
  parentsOf,
  placeLabel,
} from "../../snapshot";
import { openTreeStore } from "../../store";
import { createBunSqliteTestAdapter } from "../../testing";
import { createDemoTree, DEMO_PROJECT_NAME } from "../demo";
import { digestTree, openTestStore, UUID_V7 } from "./support";

const loadDemo = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const result = await createDemoTree(store);
  return { result, snapshot: await store.snapshot(), store };
};

const idByName = (
  snapshot: Awaited<ReturnType<typeof loadDemo>>["snapshot"],
  name: string
): string => {
  for (const id of snapshot.persons.keys()) {
    if (displayName(snapshot, id) === name) {
      return id;
    }
  }
  throw new Error(`No demo person named ${name}`);
};

const grandparents = (
  snapshot: Awaited<ReturnType<typeof loadDemo>>["snapshot"],
  personId: string
): Set<string> =>
  new Set(
    parentsOf(snapshot, personId).flatMap((parent) =>
      parentsOf(snapshot, parent.parentId).map((link) => link.parentId)
    )
  );

describe("demo tree", () => {
  test("is a complete multi-generation project", async () => {
    const { result, snapshot } = await loadDemo();
    expect(snapshot.meta.get("name")).toBe(DEMO_PROJECT_NAME);
    expect(snapshot.persons.size).toBe(result.personCount);
    expect(snapshot.persons.size).toBeGreaterThan(30);
    expect(snapshot.families.size).toBeGreaterThan(12);
    expect(snapshot.sources.size).toBeGreaterThan(4);
    expect(snapshot.citations.size).toBeGreaterThan(8);
    expect(snapshot.tasks.size).toBeGreaterThan(3);
    expect(displayName(snapshot, result.homePersonId)).toBe("Sabine Wolf");
  });

  test("contains multiple marriages of one person", async () => {
    const { snapshot } = await loadDemo();
    const patriarch = idByName(snapshot, "Johann Christoph Lindner");
    expect(snapshot.familiesByPartner.get(patriarch)).toHaveLength(2);
  });

  test("contains pedigree collapse through a cousin marriage", async () => {
    const { snapshot } = await loadDemo();
    const groom = idByName(snapshot, "Johann Gottlieb Lindner");
    const bride = idByName(snapshot, "Maria Rosina Richter");
    const shared = [...grandparents(snapshot, groom)].filter((id) =>
      grandparents(snapshot, bride).has(id)
    );
    expect(shared.length).toBeGreaterThan(0);
  });

  test("contains godparents, adoption and uncertain dates", async () => {
    const { snapshot } = await loadDemo();
    const roles = new Set(
      [...snapshot.participantsByEvent.values()].flat().map((row) => row.role)
    );
    expect(roles.has("godparent")).toBe(true);
    expect(roles.has("witness")).toBe(true);

    const adopted = idByName(snapshot, "Anna Martha Krause");
    const relations = parentsOf(snapshot, adopted).map((link) => link.relation);
    expect(relations).toContain("adopted");
    expect(relations).toContain("biological");

    const patriarch = idByName(snapshot, "Johann Christoph Lindner");
    expect(birthOf(snapshot, patriarch)?.dateValue).toBe("ABT 1702");
    const dates = [...snapshot.events.values()].map((event) => event.dateValue);
    expect(dates.some((value) => value?.startsWith("BET "))).toBe(true);
    expect(dates.some((value) => value?.startsWith("BEF "))).toBe(true);
    expect(dates.every((value) => !value?.startsWith("("))).toBe(true);
  });

  test("has hierarchical places and a searchable index", async () => {
    const { snapshot, store } = await loadDemo();
    const son = idByName(snapshot, "Johann Gottlieb Lindner");
    const baptism = eventsOfPerson(snapshot, son).find(
      (entry) => entry.event.type === "baptism"
    );
    expect(placeLabel(snapshot, baptism?.event.placeId)).toBe(
      "Kirche St. Nikolai, Lindenthal, Amt Lindenthal, Sachsen, Deutschland"
    );
    const hits = await store.search("Geschwisterkinder");
    expect(hits[0]?.kind).toBe("citation");
    const smiths = await store.search("Schmied");
    expect(smiths.length).toBeGreaterThan(1);
  });

  test("is deterministic including every id", async () => {
    const first = await openTestStore();
    const second = await openTestStore();
    const a = await createDemoTree(first);
    const b = await createDemoTree(second);
    const digest = await digestTree(first);
    expect(a).toEqual(b);
    expect(a.mediaCount).toBe(0);
    expect(digest).toEqual(await digestTree(second));
    expect(digest.ids.every((id) => UUID_V7.test(id))).toBe(true);
    expect(digest.ids).toContain(a.homePersonId);
  });
});
