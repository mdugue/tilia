import { describe, expect, test } from "bun:test";

import {
  addEvent,
  citationLinks,
  citations,
  researchNotes,
  sources,
} from "@tilia/core";

import {
  date,
  seededStore,
} from "../../../components/editors/__tests__/fixture";
import { citedRecordsOf, panelCounts } from "../../person/panel-counts";
import {
  buildFamilyRows,
  filterFamilyRows,
  sortFamilyEvents,
} from "../register";

describe("family register", () => {
  test("builds one searchable row per family", async () => {
    const { store, ids } = await seededStore();
    const snapshot = await store.snapshot();
    const rows = buildFamilyRows(snapshot);
    expect(rows.length).toBe(2);
    const first = rows.find((row) => row.id === ids.family);
    expect(first?.partnerNames).toEqual(["Lindner, Johann", "Weber, Maria"]);
    expect(first?.partnerIds).toEqual([ids.father, ids.mother]);
    expect(first?.marriage?.id).toBe(ids.marriage);
    expect(first?.childCount).toBe(2);
    expect(first?.type).toBe("marriage");

    expect(filterFamilyRows(rows, "weber").map((row) => row.id)).toEqual([
      ids.family,
    ]);
    expect(filterFamilyRows(rows, "LINDNER koch")[0]?.id).toBe(
      ids.secondFamily
    );
    expect(filterFamilyRows(rows, "  ").length).toBe(2);
    expect(filterFamilyRows(rows, "müller")).toEqual([]);
  });

  test("orders family events with undated ones last", async () => {
    const { store, ids } = await seededStore();
    await store.write((tx) => {
      addEvent(tx, { familyId: ids.family, type: "divorce" });
      addEvent(tx, {
        date: date("1.5.1725"),
        familyId: ids.family,
        type: "marriage_banns",
      });
    });
    const snapshot = await store.snapshot();
    expect(
      sortFamilyEvents(snapshot.eventsByFamily.get(ids.family) ?? []).map(
        (event) => event.type
      )
    ).toEqual(["marriage_banns", "marriage", "divorce"]);
  });
});

describe("person panel counts", () => {
  test("counts citations on the person, its names and own events", async () => {
    const { store, ids } = await seededStore();
    const snapshot = await store.snapshot();
    const [name] = snapshot.namesByPerson.get(ids.father) ?? [];
    await store.write((tx) => {
      const sourceId = tx.insert(sources, { title: "Kirchenbuch" });
      const citationId = tx.insert(citations, { sourceId });
      for (const [targetKind, targetId] of [
        ["person", ids.father],
        ["name", name?.id ?? ""],
        ["event", ids.marriage],
      ] as const) {
        tx.insert(citationLinks, { citationId, targetId, targetKind });
      }
      tx.insert(researchNotes, {
        body: "Prüfen",
        targetId: ids.father,
        targetKind: "person",
      });
    });
    const after = await store.snapshot();
    expect(citedRecordsOf(after, ids.father)).toEqual({
      eventIds: [ids.marriage],
      nameIds: [name?.id ?? ""],
    });
    expect(panelCounts(after, ids.father)).toEqual({
      media: 0,
      notes: 1,
      sources: 3,
      tasks: 0,
    });
    expect(panelCounts(after, ids.anna).sources).toBe(0);
  });
});
