import { describe, expect, test } from "bun:test";

import {
  addChild,
  addEvent,
  addFamily,
  addNote,
  addPerson,
  createDemoTree,
  normalizeName,
  openTreeStore,
  parseDate,
} from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { sortRows } from "../../../components/data-table/sort";
import {
  activePresetId,
  applyFilters,
  facetOptions,
} from "../../../components/filters/model";
import type {
  ActiveFilter,
  FilterField,
} from "../../../components/filters/model";
import { i18n, initI18n } from "../../../i18n";
import { RANK, searchEntries } from "../../../lib/search";
import type { Find } from "../../../lib/search";
import { personFilterFields, personPresets } from "../filters";
import { buildPersonRows, formatAge } from "../rows";
import type { PersonRow } from "../rows";
import { buildPersonSearchIndex } from "../search";
import { spellingVariants } from "../spellings";

const NO_FINDS: ReadonlyMap<string, Find> = new Map();

/** The register's search: the rows the index finds, and how. */
const searchPersonRows = (
  snapshot: TreeSnapshot,
  rows: readonly PersonRow[],
  query: string
) => {
  const result = searchEntries(buildPersonSearchIndex(snapshot), query);
  return {
    finds: result?.finds ?? NO_FINDS,
    rows: result ? rows.filter((row) => result.finds.has(row.id)) : rows,
  };
};

const loadDemo = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await createDemoTree(store);
  const snapshot = await store.snapshot();
  const rows = buildPersonRows(snapshot, "?");
  const search = (query: string) =>
    searchPersonRows(snapshot, rows, query).rows;
  return { rows, search, snapshot, store };
};

const named = (rows: readonly PersonRow[], name: string): PersonRow => {
  const row = rows.find((candidate) => candidate.name === name);
  if (!row) {
    throw new Error(`No row named ${name}`);
  }
  return row;
};

const DAY_MS = 86_400_000;

const loadFields = async (snapshot: {
  places: ReadonlyMap<string, { name: string }>;
}): Promise<FilterField<PersonRow>[]> => {
  await initI18n("de");
  return personFilterFields(
    i18n.getFixedT("de", "registers"),
    (placeId) => snapshot.places.get(placeId)?.name ?? placeId,
    Date.now()
  );
};

const valuesFieldOf = (
  fields: readonly FilterField<PersonRow>[],
  id: string
) => {
  const field = fields.find((entry) => entry.id === id);
  if (field?.kind !== "values") {
    throw new Error(`No values field ${id}`);
  }
  return field;
};

describe("buildPersonRows", () => {
  test("builds one row per person with surname-first names", async () => {
    const { rows, snapshot } = await loadDemo();
    expect(rows).toHaveLength(snapshot.persons.size);
    const patriarch = named(rows, "Lindner, Johann Christoph");
    expect(patriarch.sex).toBe("M");
    expect(patriarch.surname).toBe("Lindner");
    expect(patriarch.childCount).toBeGreaterThanOrEqual(2);
  });

  test("derives life dates, age at death and the deceased flag", async () => {
    const { rows } = await loadDemo();
    const patriarch = named(rows, "Lindner, Johann Christoph");
    expect(patriarch.birthDate).not.toBeNull();
    expect(patriarch.deathDate).not.toBeNull();
    expect(patriarch.status).toBe("deceased");
    expect(patriarch.ageApproximate).toBe(true);
    // Born "um 1702", died "vor 3. Mai 1768": only bounds are known.
    expect(patriarch.ageMax).toBe(66);
    expect(patriarch.ageMin).toBeLessThan(patriarch.ageMax ?? 0);
    expect(patriarch.ageAtDeath).toBeGreaterThanOrEqual(patriarch.ageMin ?? 0);
    expect(patriarch.ageAtDeath).toBeLessThanOrEqual(66);
    expect(formatAge(patriarch)).toBe(
      `${patriarch.ageMin}–${patriarch.ageMax}`
    );

    const exact = named(rows, "Kühn, Maria Elisabeth");
    expect(exact.ageAtDeath).toBe(75);
    expect(exact.ageApproximate).toBe(false);
    expect(formatAge(exact)).toBe("75");
    expect(
      formatAge({
        ageApproximate: true,
        ageAtDeath: 67,
        ageMax: 68,
        ageMin: 67,
      })
    ).toBe("~67");
    expect(
      formatAge({
        ageApproximate: false,
        ageAtDeath: null,
        ageMax: null,
        ageMin: null,
      })
    ).toBe("");
    expect(exact.birthPlaceId).not.toBeNull();
  });

  test("summarises parents, else partners", async () => {
    const { rows } = await loadDemo();
    const patriarch = named(rows, "Lindner, Johann Christoph");
    expect(patriarch.parentIds).toEqual([]);
    expect(patriarch.partnerIds.length).toBe(2);
    expect(patriarch.relatives.startsWith("⚭ ")).toBe(true);

    const son = rows.find((row) => row.parentIds.includes(patriarch.id));
    expect(son).toBeDefined();
    expect(son?.parentIds[0]).toBe(patriarch.id);
    expect(son?.relatives).toContain("Lindner");
    expect(son?.relatives.startsWith("⚭")).toBe(false);
  });

  test("counts citations at every statement of the profile", async () => {
    const { rows } = await loadDemo();
    expect(
      named(rows, "Lindner, Johann Christoph").citationCount
    ).toBeGreaterThanOrEqual(1);
    // Baptism and birth share one citation, counted once; his marriage,
    // a statement of his union, has its own.
    expect(named(rows, "Lindner, Johann Gottlieb").citationCount).toBe(2);
  });

  test("uses the fallback for unnamed persons and relatives", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    await store.write((tx) => {
      const parent = addPerson(tx, { isLiving: true, sex: "F" });
      const child = addPerson(tx, { name: { given: "Ida" } });
      const family = addFamily(tx, { partner1Id: parent });
      addChild(tx, family, child);
      addEvent(tx, {
        date: parseDate("1990"),
        principalId: child,
        type: "birth",
      });
      addPerson(tx, { name: { given: "Undatiert" } });
      addEvent(tx, {
        date: parseDate("1800"),
        principalId: addPerson(tx, { name: { given: "Alt" } }),
        type: "birth",
      });
    });
    const rows = buildPersonRows(await store.snapshot(), "Ohne Namen");
    const parent = named(rows, "Ohne Namen");
    expect(parent.status).toBe("living");
    expect(parent.childCount).toBe(1);
    const child = named(rows, "Ida");
    expect(child.relatives).toBe("Ohne Namen");
    // Born in 1990 and no death on record: presumably alive.
    expect(child.status).toBe("living");
    expect(child.ageAtDeath).toBeNull();
    // Nothing dates this one, and that one must have died long ago.
    expect(named(rows, "Undatiert").status).toBe("unknown");
    expect(named(rows, "Alt").status).toBe("unknown");
  });
});

describe("searchPersonRows", () => {
  test("matches without diacritics and across name variants", async () => {
    const { search } = await loadDemo();
    expect(search("kuhn").map((row) => row.name)).toEqual([
      "Kühn, Maria Elisabeth",
    ]);
    expect(search("KÜHN maria")).toHaveLength(1);
    // "Baker" is only a married name of Emilie / Emily.
    const baker = search("baker");
    expect(baker).toHaveLength(1);
    expect(baker[0]?.name).not.toContain("Baker");
    expect(search("kuhn johann")).toHaveLength(0);
  });

  test("finds notes and events, and ranks names before them", async () => {
    const { snapshot, store } = await loadDemo();
    const [first, second] = [...snapshot.persons.keys()];
    if (!(first && second)) {
      throw new Error("The demo tree has persons");
    }
    await store.write((tx) => {
      addNote(
        tx,
        { id: first, kind: "person" },
        "Laut Brief 1834 ausgewandert nach Pennsylvania."
      );
      addNote(
        tx,
        { id: second, kind: "person" },
        "Pate war ein Xaverlindner aus dem Nachbarort."
      );
    });
    const noted = await store.snapshot();
    const rows = buildPersonRows(noted, "?");
    const find = (query: string) => searchPersonRows(noted, rows, query);
    const found = find("pennsyl");
    expect(found.rows.map((row) => row.id)).toEqual([first]);
    expect(found.finds.get(first)?.text?.origin).toBe("note");
    // A whole word is a better hit than the beginning of one, and that
    // better than a find inside a word; none is left out.
    const ranks = ["pennsylvania", "pe", "sylvan"].map(
      (query) => find(query).finds.get(first)?.rank
    );
    expect(ranks).toEqual([
      RANK.remarkWhole,
      RANK.remarkStart,
      RANK.remarkInside,
    ]);
    // The excerpt is about the words the name does not explain.
    expect(find("pennsyl brief").finds.get(first)?.words).toEqual([
      "pennsyl",
      "brief",
    ]);
    // A word in a name is a better hit than the same word in a note.
    const mixed = find("xaverlindner");
    expect(mixed.finds.get(second)?.rank).toBe(RANK.remarkWhole);
    const lindner = find("lindner");
    for (const row of lindner.rows) {
      const inName = row.name.includes("Lindner");
      expect(Boolean(lindner.finds.get(row.id)?.text)).toBe(!inName);
    }
  });

  test("offers other spellings instead of mixing them in", async () => {
    const { rows, search, snapshot } = await loadDemo();
    expect(search("Lintner")).toHaveLength(0);
    const variants = spellingVariants(snapshot, "Lintner johann", "de");
    expect(variants.length).toBeGreaterThan(0);
    const [first] = variants;
    expect(normalizeName(first?.spelling ?? "")).toContain("lind");
    expect(first?.query.endsWith(" johann")).toBe(true);
    // The count is of names; a note with the word is found on top of it.
    const found = searchPersonRows(snapshot, rows, first?.spelling ?? "");
    expect(
      found.rows.filter((row) => !found.finds.get(row.id)?.text)
    ).toHaveLength(first?.count ?? -1);
    // A spelling the query already finds is not offered again.
    expect(
      spellingVariants(snapshot, first?.spelling ?? "", "de").some(
        (variant) => variant.spelling === first?.spelling
      )
    ).toBe(false);
    // Words without letters have no sound.
    expect(spellingVariants(snapshot, "1234", "de")).toHaveLength(0);
  });

  test("returns every row for an empty query", async () => {
    const { rows, search } = await loadDemo();
    expect(search("  ")).toHaveLength(rows.length);
  });
});

describe("person filters", () => {
  test("filters by sex, life status, sources and surname", async () => {
    const { rows, snapshot } = await loadDemo();
    const fields = await loadFields(snapshot);
    const only = (filter: ActiveFilter) => applyFilters(rows, fields, [filter]);

    const women = only({
      field: "sex",
      kind: "values",
      op: "is",
      values: ["F"],
    });
    expect(women.length).toBeGreaterThan(0);
    expect(women.every((row) => row.sex === "F")).toBe(true);
    const notWomen = only({
      field: "sex",
      kind: "values",
      op: "isNot",
      values: ["F"],
    });
    expect(women.length + notWomen.length).toBe(rows.length);

    const living = only({
      field: "status",
      kind: "values",
      op: "is",
      values: ["living"],
    });
    const deceased = only({
      field: "status",
      kind: "values",
      op: "is",
      values: ["deceased"],
    });
    expect(living.length).toBeGreaterThan(0);
    expect(living.every((row) => row.status === "living")).toBe(true);
    expect(deceased.every((row) => row.status === "deceased")).toBe(true);
    expect(living.length + deceased.length).toBeLessThanOrEqual(rows.length);

    const unsourced = only({ field: "hasSources", kind: "flag", value: false });
    expect(unsourced.length).toBeGreaterThan(0);
    expect(unsourced.every((row) => row.citationCount === 0)).toBe(true);

    const brandts = only({
      field: "surname",
      kind: "values",
      op: "is",
      values: ["Brandt"],
    });
    expect(brandts.length).toBeGreaterThan(1);
    expect(brandts.every((row) => row.surname === "Brandt")).toBe(true);
  });

  test("filters by birth year and by any level of the birth place", async () => {
    const { rows, snapshot } = await loadDemo();
    const fields = await loadFields(snapshot);
    const early = applyFilters(rows, fields, [
      { field: "birthYear", from: 1800, kind: "range", op: "before", to: null },
    ]);
    expect(early.length).toBeGreaterThan(0);
    expect(early.every((row) => (row.birthYear ?? 9999) < 1800)).toBe(true);

    const withPlace = rows.find((row) => row.birthPlacePath.length > 1);
    expect(withPlace).toBeDefined();
    const region = withPlace?.birthPlacePath.at(-1) ?? "";
    const inRegion = applyFilters(rows, fields, [
      { field: "birthPlace", kind: "values", op: "is", values: [region] },
    ]);
    expect(inRegion.some((row) => row.id === withPlace?.id)).toBe(true);
    expect(inRegion.every((row) => row.birthPlacePath.includes(region))).toBe(
      true
    );
    const nowhere = applyFilters(rows, fields, [
      { field: "birthPlace", kind: "values", op: "is", values: [""] },
    ]);
    expect(nowhere.every((row) => row.birthPlaceId === null)).toBe(true);
  });

  test("lists surnames by frequency", async () => {
    const { rows, snapshot } = await loadDemo();
    const fields = await loadFields(snapshot);
    const facets = facetOptions(rows, valuesFieldOf(fields, "surname"));
    expect(facets[0]?.value).toBe("Lindner");
    for (const [index, facet] of facets.entries()) {
      expect(facet.count).toBeLessThanOrEqual(
        facets[index - 1]?.count ?? Number.POSITIVE_INFINITY
      );
    }
    expect(facets.reduce((sum, facet) => sum + facet.count, 0)).toBe(
      rows.length
    );
  });

  test("offers presets that are plain filter sets over known fields", async () => {
    const { rows, snapshot } = await loadDemo();
    const fields = await loadFields(snapshot);
    const t = i18n.getFixedT("de", "registers");
    const presets = personPresets(t, true);
    expect(personPresets(t, false)).toEqual(
      presets.filter(({ id }) => id !== "line")
    );
    // The one of a person's line is offered only where a person is chosen.
    const ids = new Set([...fields.map((field) => field.id), "line"]);
    expect(presets[0]?.filters).toEqual([]);
    expect(new Set(presets.map((preset) => preset.id)).size).toBe(
      presets.length
    );
    for (const preset of presets) {
      expect(preset.label).not.toContain("presets.");
      expect(preset.filters.every((filter) => ids.has(filter.field))).toBe(
        true
      );
      expect(activePresetId(presets, preset.filters)).toBe(preset.id);
    }
    const orphans = applyFilters(
      rows,
      fields,
      presets.find((preset) => preset.id === "noParents")?.filters ?? []
    );
    expect(orphans.length).toBeGreaterThan(0);
    expect(orphans.every((row) => row.parentIds.length === 0)).toBe(true);
    // The demo was just created, so everything counts as recently changed.
    const recent = applyFilters(
      rows,
      fields,
      presets.find((preset) => preset.id === "recent")?.filters ?? []
    );
    expect(recent).toHaveLength(rows.length);
    expect(rows.every((row) => row.updatedAt > Date.now() - DAY_MS)).toBe(true);
  });
});

describe("register sorting", () => {
  test("sorts by birth with undated persons last", async () => {
    const { rows } = await loadDemo();
    const sorted = sortRows(
      rows,
      [{ id: "born", sortValue: (row: PersonRow) => row.birthSort }],
      { columnId: "born", direction: "asc" }
    );
    const dated = sorted.filter((row) => row.birthSort !== null);
    expect(sorted.slice(0, dated.length)).toEqual(dated);
    for (const [index, row] of dated.entries()) {
      const previous = dated[index - 1];
      if (previous) {
        expect(row.birthSort ?? 0).toBeGreaterThanOrEqual(
          previous.birthSort ?? 0
        );
      }
    }
    expect(sorted[0]?.name).toBe("Lindner, Johann Christoph");
  });

  test("sorts names with the locale collator", async () => {
    const { rows } = await loadDemo();
    const sorted = sortRows(
      rows,
      [{ id: "name", sortValue: (row: PersonRow) => row.name }],
      { columnId: "name", direction: "asc" }
    );
    const names = sorted.map((row) => row.name);
    expect(names).toEqual(
      names.toSorted(
        new Intl.Collator("de", { numeric: true, sensitivity: "base" }).compare
      )
    );
  });
});
