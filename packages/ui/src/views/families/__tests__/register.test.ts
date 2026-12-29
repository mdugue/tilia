import { describe, expect, test } from "bun:test";

import {
  addEvent,
  addNote,
  addPlace,
  citationLinks,
  citations,
  events,
  researchNotes,
  sources,
} from "@urahn/core";

import { seededStore } from "../../../components/editors/__tests__/fixture";
import {
  activePresetId,
  applyFilters,
} from "../../../components/filters/model";
import { citationCountOf } from "../../../components/panels/evidence";
import { i18n, initI18n } from "../../../i18n";
import { RANK, searchEntries } from "../../../lib/search";
import { claimsOfPerson } from "../../person/claims";
import { panelCounts } from "../../person/panel-counts";
import { familyFilterFields, familyPresets } from "../filters";
import { buildFamilyRows, familyOrder } from "../register";
import { buildFamilySearchIndex } from "../search";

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
  });

  test("is searched by names, children, events and notes", async () => {
    const { store, ids } = await seededStore();
    await store.write((tx) => {
      addEvent(tx, {
        description: "Ehevertrag vor dem Amtmann",
        familyId: ids.family,
        type: "engagement",
      });
      addNote(
        tx,
        { id: ids.secondFamily, kind: "family" },
        "Die Trauung ist im Kirchenbuch nicht zu finden."
      );
    });
    const index = buildFamilySearchIndex(await store.snapshot());
    const find = (query: string) => [
      ...(searchEntries(index, query)?.finds ?? []),
    ];

    // What the row shows explains itself: no line under it.
    expect(find("weber")).toEqual([
      [ids.family, { rank: RANK.nameStart, text: null, words: [] }],
    ]);
    expect(find("LINDNER koch").map(([id]) => id)).toEqual([ids.secondFamily]);
    expect(find("müller")).toEqual([]);

    const [[byChild, child] = []] = find("fritz");
    expect(byChild).toBe(ids.secondFamily);
    expect(child?.text).toMatchObject({ origin: "child", text: "Fritz" });

    const [[byEvent, event] = []] = find("amtmann");
    expect(byEvent).toBe(ids.family);
    expect(event?.rank).toBe(RANK.factWhole);
    expect(event?.text?.origin).toBe("event");

    const [[byNote, note] = []] = find("kirchenb");
    expect(byNote).toBe(ids.secondFamily);
    expect(note?.rank).toBe(RANK.remarkStart);
    expect(note?.text?.origin).toBe("note");
  });

  test("says why it finds a wedding by what its place lies in", async () => {
    const { store, ids } = await seededStore();
    await store.write((tx) => {
      const land = addPlace(tx, { name: "Niedersachsen", type: "state" });
      const placeId = addPlace(tx, {
        name: "Celle",
        parentId: land,
        type: "city",
      });
      tx.update(events, ids.marriage, { placeId });
    });
    const snapshot = await store.snapshot();
    const row = buildFamilyRows(snapshot).find(({ id }) => id === ids.family);
    expect(row?.place).toBe("Celle");
    const index = buildFamilySearchIndex(snapshot);
    const find = (query: string) =>
      searchEntries(index, query)?.finds.get(ids.family);
    // The row names the town; the line under it the state it lies in.
    expect(find("celle")?.text).toBeNull();
    expect(find("niedersachsen")?.text).toMatchObject({
      originId: ids.marriage,
      text: "Celle, Niedersachsen",
    });
  });

  test("pages in the order the register shows by default", async () => {
    const { store, ids } = await seededStore();
    // "Lindner Koch" sorts before "Lindner Weber".
    expect(familyOrder(await store.snapshot(), "de")).toEqual([
      ids.secondFamily,
      ids.family,
    ]);
  });

  test("filters by marriage year, children and presets", async () => {
    const { store, ids } = await seededStore();
    const rows = buildFamilyRows(await store.snapshot());
    await initI18n("de");
    const t = i18n.getFixedT("de", "registers");
    const fields = familyFilterFields(t, (placeId) => placeId);
    const presets = familyPresets(t);
    const first = rows.find((row) => row.id === ids.family);
    expect(first?.marriageYear).not.toBeNull();
    const year = first?.marriageYear ?? 0;

    const around = applyFilters(rows, fields, [
      {
        field: "marriageYear",
        from: year,
        kind: "range",
        op: "between",
        to: year,
      },
    ]);
    expect(around.map((row) => row.id)).toContain(ids.family);
    expect(around.every((row) => row.marriageYear === year)).toBe(true);

    const withChildren = applyFilters(rows, fields, [
      { field: "hasChildren", kind: "flag", value: true },
    ]);
    expect(withChildren.every((row) => row.childCount > 0)).toBe(true);
    expect(withChildren.map((row) => row.id)).toContain(ids.family);

    const known = new Set(fields.map((field) => field.id));
    for (const preset of presets) {
      expect(preset.label).not.toContain("presets.");
      expect(preset.filters.every((filter) => known.has(filter.field))).toBe(
        true
      );
      expect(activePresetId(presets, preset.filters)).toBe(preset.id);
    }
  });
});

describe("person panel counts", () => {
  test("counts citations at every statement of the profile", async () => {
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
        ["family", ids.family],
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
    expect(
      claimsOfPerson(after, ids.father)
        .filter((claim) => citationCountOf(after, claim.target) > 0)
        .map((claim) => claim.kind)
    ).toEqual(["person", "name", "union", "event"]);
    expect(panelCounts(after, ids.father)).toEqual({
      media: 0,
      notes: 1,
      sources: 4,
    });
    expect(panelCounts(after, ids.anna).sources).toBe(0);
  });
});
