import { describe, expect, test } from "bun:test";

import {
  addChild,
  addEvent,
  addFamily,
  addPerson,
  createDemoTree,
  openTreeStore,
  parseDate,
} from "@tilia/core";
import { createBunSqliteTestAdapter } from "@tilia/core/testing";

import { sortRows } from "../../../components/data-table/sort";
import {
  buildPersonRows,
  EMPTY_PERSON_FILTER,
  filterPersonRows,
  formatAge,
  isFilterActive,
  surnameFacets,
} from "../rows";
import type { PersonRow } from "../rows";

const loadDemo = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await createDemoTree(store);
  const snapshot = await store.snapshot();
  return { rows: buildPersonRows(snapshot, "?"), snapshot, store };
};

const named = (rows: readonly PersonRow[], name: string): PersonRow => {
  const row = rows.find((candidate) => candidate.name === name);
  if (!row) {
    throw new Error(`No row named ${name}`);
  }
  return row;
};

const search = (rows: readonly PersonRow[], query: string, phonetic = false) =>
  filterPersonRows(rows, { ...EMPTY_PERSON_FILTER, phonetic, query });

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
    expect(patriarch.deceased).toBe(true);
    expect(patriarch.living).toBe(false);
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

  test("counts citations on the person, names and own events", async () => {
    const { rows } = await loadDemo();
    expect(
      named(rows, "Lindner, Johann Christoph").citationCount
    ).toBeGreaterThanOrEqual(1);
    // Baptism and birth share one citation: counted once.
    expect(named(rows, "Lindner, Johann Gottlieb").citationCount).toBe(1);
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
    });
    const rows = buildPersonRows(await store.snapshot(), "Ohne Namen");
    const parent = named(rows, "Ohne Namen");
    expect(parent.living).toBe(true);
    expect(parent.childCount).toBe(1);
    expect(parent.searchText).toBe("");
    const child = named(rows, "Ida");
    expect(child.relatives).toBe("Ohne Namen");
    expect(child.living).toBe(false);
    expect(child.deceased).toBe(false);
    expect(child.ageAtDeath).toBeNull();
  });
});

describe("filterPersonRows", () => {
  test("matches without diacritics and across name variants", async () => {
    const { rows } = await loadDemo();
    expect(search(rows, "kuhn").map((row) => row.name)).toEqual([
      "Kühn, Maria Elisabeth",
    ]);
    expect(search(rows, "KÜHN maria")).toHaveLength(1);
    // "Baker" is only a married name of Emilie / Emily.
    const baker = search(rows, "baker");
    expect(baker).toHaveLength(1);
    expect(baker[0]?.name).not.toContain("Baker");
    expect(search(rows, "kuhn johann")).toHaveLength(0);
  });

  test("finds names that sound alike only in phonetic mode", async () => {
    const { rows } = await loadDemo();
    expect(search(rows, "Lintner")).toHaveLength(0);
    const alike = search(rows, "Lintner", true);
    expect(alike.length).toBeGreaterThan(3);
    expect(alike.every((row) => row.searchText.includes("lind"))).toBe(true);
    // A phonetic search still needs every word to match.
    expect(search(rows, "Lintner Xaver", true)).toHaveLength(0);
    // Words without letters never match phonetically.
    expect(search(rows, "1234", true)).toHaveLength(0);
  });

  test("filters by sex, life status, sources and surname", async () => {
    const { rows } = await loadDemo();
    const women = filterPersonRows(rows, { ...EMPTY_PERSON_FILTER, sex: "F" });
    expect(women.length).toBeGreaterThan(0);
    expect(women.every((row) => row.sex === "F")).toBe(true);

    const living = filterPersonRows(rows, {
      ...EMPTY_PERSON_FILTER,
      life: "living",
    });
    const deceased = filterPersonRows(rows, {
      ...EMPTY_PERSON_FILTER,
      life: "deceased",
    });
    expect(living.length).toBeGreaterThan(0);
    expect(living.every((row) => row.living && !row.deceased)).toBe(true);
    expect(deceased.every((row) => row.deceased)).toBe(true);
    expect(living.length + deceased.length).toBeLessThanOrEqual(rows.length);

    const unsourced = filterPersonRows(rows, {
      ...EMPTY_PERSON_FILTER,
      withoutSources: true,
    });
    expect(unsourced.length).toBeGreaterThan(0);
    expect(unsourced.every((row) => row.citationCount === 0)).toBe(true);

    const brandts = filterPersonRows(rows, {
      ...EMPTY_PERSON_FILTER,
      surname: "Brandt",
    });
    expect(brandts.length).toBeGreaterThan(1);
    expect(brandts.every((row) => row.surname === "Brandt")).toBe(true);
  });

  test("reports whether any filter is set", () => {
    expect(isFilterActive(EMPTY_PERSON_FILTER)).toBe(false);
    expect(isFilterActive({ ...EMPTY_PERSON_FILTER, query: "  " })).toBe(false);
    expect(isFilterActive({ ...EMPTY_PERSON_FILTER, query: "a" })).toBe(true);
    expect(isFilterActive({ ...EMPTY_PERSON_FILTER, surname: "X" })).toBe(true);
    // The phonetic switch alone filters nothing.
    expect(isFilterActive({ ...EMPTY_PERSON_FILTER, phonetic: true })).toBe(
      false
    );
  });
});

describe("register sorting and facets", () => {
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

  test("lists surnames by frequency", async () => {
    const { rows } = await loadDemo();
    const facets = surnameFacets(rows);
    expect(facets[0]?.surname).toBe("Lindner");
    for (const [index, facet] of facets.entries()) {
      expect(facet.count).toBeLessThanOrEqual(
        facets[index - 1]?.count ?? Number.POSITIVE_INFINITY
      );
    }
    expect(facets.reduce((sum, facet) => sum + facet.count, 0)).toBe(
      rows.filter((row) => row.surname !== "").length
    );
    expect(surnameFacets(rows, 2)).toHaveLength(2);
  });
});
