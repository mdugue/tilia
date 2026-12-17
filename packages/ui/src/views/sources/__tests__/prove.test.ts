import { describe, expect, test } from "bun:test";

import {
  addChild,
  addCitation,
  addEvent,
  addFamily,
  addPerson,
  addSource,
  createDemoTree,
  descendantsOf,
  displayName,
  linkCitation,
  openTreeStore,
} from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { lastUsedCitation } from "../../../components/panels/last-citation";
import { personsInScope, proveCandidates } from "../prove";

const personNamed = (snapshot: TreeSnapshot, name: string): string => {
  for (const id of snapshot.persons.keys()) {
    if (displayName(snapshot, id) === name) {
      return id;
    }
  }
  throw new Error(`No person named ${name}`);
};

/** The demo family with one empty citation of a new source, "the chart". */
const loadWithChart = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await createDemoTree(store);
  let citationId = "";
  await store.write((tx) => {
    const sourceId = addSource(tx, { title: "Stammbaum, handgezeichnet" });
    citationId = addCitation(tx, { sourceId });
  });
  return { citationId, snapshot: await store.snapshot(), store };
};

describe("proveCandidates", () => {
  test("offers a person's statements by kind, names first", async () => {
    const { snapshot, citationId } = await loadWithChart();
    const person = personNamed(snapshot, "Johann Gottlieb Lindner");
    const { groups, persons, cited } = proveCandidates(
      snapshot,
      citationId,
      person,
      "person"
    );
    expect(persons).toBe(1);
    expect(cited).toBe(0);
    expect(groups[0]?.key).toBe("name");
    expect(groups.map((group) => group.key)).toContain("parents");
    expect(groups.some((group) => group.key === "event:birth:")).toBe(true);
  });

  test("counts what the citation proves already and leaves it out", async () => {
    const { snapshot, citationId, store } = await loadWithChart();
    const person = personNamed(snapshot, "Johann Gottlieb Lindner");
    const before = proveCandidates(snapshot, citationId, person, "person");
    const all = before.groups.flatMap((group) =>
      group.items.map((item) => item.target)
    );
    await store.write((tx) => {
      for (const target of all) {
        linkCitation(tx, citationId, target);
      }
    });
    const after = proveCandidates(
      await store.snapshot(),
      citationId,
      person,
      "person"
    );
    expect(after.groups).toEqual([]);
    expect(after.cited).toBe(all.length);
  });

  test("a line below a person brings its partners, a shared union once", async () => {
    const { snapshot, citationId } = await loadWithChart();
    const person = personNamed(snapshot, "Johann Gottlieb Lindner");
    const line = personsInScope(snapshot, person, "descendants");
    const descendants = descendantsOf(snapshot, person).size;
    expect(line.length).toBeGreaterThan(descendants + 1);
    const { groups } = proveCandidates(
      snapshot,
      citationId,
      person,
      "descendants"
    );
    const unions = groups.find((group) => group.key === "union")?.items;
    const keys = unions?.map((item) => item.target.id) ?? [];
    expect(new Set(keys).size).toBe(keys.length);
  });

  test("of a partner who married in, only their life and that union", async () => {
    const { snapshot, citationId, store } = await loadWithChart();
    const founder = personNamed(snapshot, "Johann Gottlieb Lindner");
    const line = new Set([founder, ...descendantsOf(snapshot, founder).keys()]);
    const inLaw = personsInScope(snapshot, founder, "descendants").find(
      (id) => !line.has(id)
    );
    if (!inLaw) {
      throw new Error("No partner married into the line");
    }
    // Parents of their own and a union outside the line.
    let ownParents = "";
    let otherUnion = "";
    let otherWedding = "";
    let ownOccupation = "";
    await store.write((tx) => {
      const father = addPerson(tx, { name: { given: "Vater", surname: "X" } });
      const family = addFamily(tx, { partner1Id: father });
      ownParents = addChild(tx, family, inLaw);
      const other = addPerson(tx, { name: { given: "Andere", surname: "Y" } });
      otherUnion = addFamily(tx, { partner1Id: inLaw, partner2Id: other });
      otherWedding = addEvent(tx, { familyId: otherUnion, type: "marriage" });
      ownOccupation = addEvent(tx, {
        principalId: inLaw,
        type: "occupation",
      });
    });
    const { groups } = proveCandidates(
      await store.snapshot(),
      citationId,
      founder,
      "descendants"
    );
    const offered = new Set(
      groups.flatMap((group) => group.items.map((item) => item.target.id))
    );
    expect(offered.has(ownParents)).toBe(false);
    expect(offered.has(otherUnion)).toBe(false);
    expect(offered.has(otherWedding)).toBe(false);
    expect(offered.has(ownOccupation)).toBe(true);
    const inLawUnions = groups
      .find((group) => group.key === "union")
      ?.items.filter(
        (item) => item.personId === inLaw || item.partnerId === inLaw
      );
    expect(inLawUnions?.length).toBeGreaterThan(0);
  });
});

describe("lastUsedCitation", () => {
  test("is the citation linked last, unless it proves the statement", async () => {
    const { snapshot, citationId, store } = await loadWithChart();
    const person = personNamed(snapshot, "Johann Gottlieb Lindner");
    const name = snapshot.namesByPerson.get(person)?.[0];
    if (!name) {
      throw new Error("No name");
    }
    const target = { id: name.id, kind: "name" } as const;
    await store.write((tx) => {
      linkCitation(tx, citationId, { id: person, kind: "person" });
    });
    const later = await store.snapshot();
    expect(lastUsedCitation(later, target)).toBe(citationId);
    await store.write((tx) => {
      linkCitation(tx, citationId, target);
    });
    expect(lastUsedCitation(await store.snapshot(), target)).not.toBe(
      citationId
    );
  });
});
