import { describe, expect, test } from "bun:test";

import {
  activePresetId,
  applyFilters,
  completeFilters,
  EMPTY_VALUE,
  facetOptions,
  isComplete,
  knownFilters,
  parseFilters,
  removeFilter,
  sameFilters,
  searchFacet,
  toggleValue,
  upsertFilter,
} from "../model";
import type {
  ActiveFilter,
  FilterField,
  FilterPreset,
  ValuesField,
} from "../model";

interface Row {
  name: string;
  surname: string;
  sex: "M" | "F";
  born: number | null;
  places: readonly string[];
  sourced: boolean;
}

const ROWS: Row[] = [
  {
    born: 1790,
    name: "Anna",
    places: ["dresden", "sachsen"],
    sex: "F",
    sourced: true,
    surname: "Müller",
  },
  {
    born: 1850,
    name: "Bruno",
    places: ["leipzig", "sachsen"],
    sex: "M",
    sourced: false,
    surname: "Müller",
  },
  {
    born: 1900,
    name: "Clara",
    places: ["wien"],
    sex: "F",
    sourced: false,
    surname: "Keller",
  },
  {
    born: null,
    name: "Dora",
    places: [],
    sex: "F",
    sourced: true,
    surname: "",
  },
];

const SURNAME: ValuesField<Row> = {
  id: "surname",
  kind: "values",
  label: "Surname",
  valuesOf: (row) => row.surname,
};
const SEX: ValuesField<Row> = {
  id: "sex",
  kind: "values",
  label: "Sex",
  options: ["M", "F", "X"],
  valueLabel: (value) =>
    ({ F: "female", M: "male", X: "diverse" })[value] ?? value,
  valuesOf: (row) => row.sex,
};
const FIELDS: FilterField<Row>[] = [
  SURNAME,
  SEX,
  { id: "born", kind: "range", label: "Born", numberOf: (row) => row.born },
  {
    id: "place",
    kind: "values",
    label: "Place",
    valuesOf: (row) => (row.places.length > 0 ? row.places : EMPTY_VALUE),
  },
  { id: "sourced", kind: "flag", label: "Sourced", test: (row) => row.sourced },
];

const names = (filters: ActiveFilter[]): string[] =>
  applyFilters(ROWS, FIELDS, filters).map((row) => row.name);

const values = (
  field: string,
  wanted: string[],
  op: "is" | "isNot" = "is"
): ActiveFilter => ({ field, kind: "values", op, values: wanted });

const range = (
  op: "before" | "after" | "between",
  from: number | null,
  to: number | null = null
): ActiveFilter => ({ field: "born", from, kind: "range", op, to });

describe("applyFilters", () => {
  test("returns all rows without filters", () => {
    expect(names([])).toEqual(["Anna", "Bruno", "Clara", "Dora"]);
  });

  test("matches any of several values, or none of them", () => {
    expect(names([values("surname", ["Müller"])])).toEqual(["Anna", "Bruno"]);
    expect(names([values("surname", ["Müller", "Keller"])])).toEqual([
      "Anna",
      "Bruno",
      "Clara",
    ]);
    expect(names([values("surname", ["Müller"], "isNot")])).toEqual([
      "Clara",
      "Dora",
    ]);
    expect(names([values("surname", [EMPTY_VALUE])])).toEqual(["Dora"]);
  });

  test("matches hierarchical values at every level", () => {
    expect(names([values("place", ["sachsen"])])).toEqual(["Anna", "Bruno"]);
    expect(names([values("place", ["dresden"])])).toEqual(["Anna"]);
    expect(names([values("place", ["sachsen"], "isNot")])).toEqual([
      "Clara",
      "Dora",
    ]);
    expect(names([values("place", [EMPTY_VALUE])])).toEqual(["Dora"]);
  });

  test("compares numbers before, after and between; unknown never matches", () => {
    expect(names([range("before", 1850)])).toEqual(["Anna"]);
    expect(names([range("after", 1850)])).toEqual(["Clara"]);
    expect(names([range("between", 1790, 1850)])).toEqual(["Anna", "Bruno"]);
    expect(names([range("between", 1850, null)])).toEqual(["Bruno", "Clara"]);
    expect(names([range("between", null, 1850)])).toEqual(["Anna", "Bruno"]);
  });

  test("tests flags both ways and combines filters with AND", () => {
    expect(names([{ field: "sourced", kind: "flag", value: true }])).toEqual([
      "Anna",
      "Dora",
    ]);
    expect(
      names([
        { field: "sourced", kind: "flag", value: false },
        values("sex", ["F"]),
      ])
    ).toEqual(["Clara"]);
  });

  test("ignores incomplete, unknown and mismatched filters", () => {
    expect(names([values("surname", [])])).toHaveLength(ROWS.length);
    expect(names([range("before", null)])).toHaveLength(ROWS.length);
    expect(names([values("gone", ["x"])])).toHaveLength(ROWS.length);
    expect(names([values("born", ["1790"])])).toHaveLength(ROWS.length);
    expect(isComplete(range("between", null, null))).toBe(false);
    expect(isComplete(range("between", null, 1800))).toBe(true);
    expect(
      knownFilters(FIELDS, [values("gone", ["x"]), range("after", 1)])
    ).toEqual([range("after", 1)]);
    expect(knownFilters(FIELDS, [values("born", ["1790"])])).toEqual([]);
  });
});

describe("editing filters", () => {
  test("keeps one filter per field in a stable order", () => {
    const first = upsertFilter([], values("surname", ["Müller"]));
    const second = upsertFilter(first, range("before", 1800));
    const replaced = upsertFilter(second, values("surname", ["Keller"]));
    expect(replaced).toEqual([
      values("surname", ["Keller"]),
      range("before", 1800),
    ]);
    expect(removeFilter(replaced, "surname")).toEqual([range("before", 1800)]);
  });

  test("toggles values and keeps the operator", () => {
    const one = toggleValue([], "surname", "Müller");
    expect(one).toEqual([values("surname", ["Müller"])]);
    const negated = upsertFilter(one, values("surname", ["Müller"], "isNot"));
    const two = toggleValue(negated, "surname", "Keller");
    expect(two).toEqual([values("surname", ["Müller", "Keller"], "isNot")]);
    const none = toggleValue(
      toggleValue(two, "surname", "Müller"),
      "surname",
      "Keller"
    );
    // Stays while its editor is open, but filters nothing and is pruned.
    expect(none).toEqual([values("surname", [], "isNot")]);
    expect(completeFilters(none)).toEqual([]);
  });
});

describe("facets", () => {
  test("counts values, most frequent first, the empty value included", () => {
    expect(facetOptions(ROWS, SURNAME)).toEqual([
      { count: 2, label: "Müller", value: "Müller" },
      { count: 1, label: "", value: "" },
      { count: 1, label: "Keller", value: "Keller" },
    ]);
  });

  test("keeps the fixed order of an enum, zero counts included", () => {
    expect(facetOptions(ROWS, SEX)).toEqual([
      { count: 1, label: "male", value: "M" },
      { count: 3, label: "female", value: "F" },
      { count: 0, label: "diverse", value: "X" },
    ]);
  });

  test("counts against the rows the other filters leave", () => {
    const filters = [values("surname", ["Keller"]), values("sex", ["F"])];
    // The own filter is left out, so the alternatives stay visible.
    const rows = applyFilters(ROWS, FIELDS, removeFilter(filters, "surname"));
    expect(rows.map((row) => row.name)).toEqual(["Anna", "Clara", "Dora"]);
    expect(facetOptions(rows, SURNAME).map((option) => option.count)).toEqual([
      1, 1, 1,
    ]);
  });

  test("never returns more than the limit, however many values exist", () => {
    const many = Array.from({ length: 5000 }, (_, index) => ({
      count: 5000 - index,
      label: `Name ${index}`,
      value: `n${index}`,
    }));
    const start = searchFacet(many, "", 50);
    expect(start.options).toHaveLength(50);
    expect(start.total).toBe(5000);
    expect(start.options[0]?.value).toBe("n0");

    const typed = searchFacet(many, "name 49", 50);
    expect(typed.options.length).toBeLessThanOrEqual(50);
    expect(typed.total).toBe(
      many.filter((option) => option.label.includes("49")).length
    );
    expect(typed.options.every((option) => option.label.includes("49"))).toBe(
      true
    );
  });

  test("lists selected values first, also ones that no longer occur", () => {
    const selected = ["Keller", "Gone"];
    const options = facetOptions(ROWS, SURNAME, "de", selected);
    const result = searchFacet(options, "", 2, selected);
    expect(result.options.map((option) => option.value)).toEqual([
      "Keller",
      "Gone",
    ]);
    expect(result.total).toBe(4);
  });

  test("offers an included value without rows under its label", () => {
    const labels: Record<string, string> = {
      "": "Not recorded",
      p1: "Leipzig",
    };
    const place: ValuesField<Row> = {
      id: "place",
      kind: "values",
      label: "Place",
      valueLabel: (value) => labels[value] ?? value,
      valuesOf: (row) => row.places,
    };
    expect(facetOptions([], place, "de", ["p1", ""])).toEqual([
      { count: 0, label: "Leipzig", value: "p1" },
      { count: 0, label: "Not recorded", value: "" },
    ]);
    expect(
      facetOptions(ROWS, SEX, "de", ["Q"]).map((option) => option.value)
    ).toEqual(["M", "F", "X", "Q"]);
  });

  test("searches without diacritics and ranks prefix matches first", () => {
    const options = [
      { count: 9, label: "Neumüller", value: "a" },
      { count: 5, label: "Müller", value: "b" },
      { count: 1, label: "Von Mueller", value: "c" },
      { count: 3, label: "Bad Mülheim", value: "d" },
    ];
    expect(
      searchFacet(options, "MUL", 10).options.map((option) => option.value)
    ).toEqual(["b", "d", "a"]);
    expect(searchFacet(options, "zzz", 10)).toEqual({ options: [], total: 0 });
  });
});

describe("presets", () => {
  const presets: FilterPreset[] = [
    { filters: [], id: "all", label: "All" },
    {
      filters: [
        values("surname", ["Müller", "Keller"]),
        { field: "sourced", kind: "flag", value: false },
      ],
      id: "open",
      label: "Open",
    },
  ];

  test("recognises a preset whatever the order of filters and values", () => {
    expect(activePresetId(presets, [])).toBe("all");
    expect(
      activePresetId(presets, [
        { field: "sourced", kind: "flag", value: false },
        values("surname", ["Keller", "Müller"]),
      ])
    ).toBe("open");
  });

  test("reports a modified preset as custom", () => {
    expect(
      activePresetId(presets, [{ field: "sourced", kind: "flag", value: true }])
    ).toBeNull();
    expect(
      sameFilters(
        [values("surname", ["Müller"])],
        [values("surname", ["Müller"], "isNot")]
      )
    ).toBe(false);
    expect(sameFilters([range("before", 1800)], [range("after", 1800)])).toBe(
      false
    );
  });
});

describe("parseFilters", () => {
  test("round-trips valid filters through JSON", () => {
    const filters: ActiveFilter[] = [
      values("surname", ["Müller"], "isNot"),
      range("between", 1800, 1850),
      { field: "sourced", kind: "flag", value: false },
    ];
    const stored = JSON.stringify(filters);
    const restored: unknown = JSON.parse(stored);
    expect(parseFilters(restored)).toEqual(filters);
  });

  test("drops malformed entries and duplicates of a field", () => {
    expect(parseFilters(null)).toEqual([]);
    expect(parseFilters("x")).toEqual([]);
    expect(
      parseFilters([
        null,
        { field: 1, kind: "flag", value: true },
        { field: "a", kind: "flag", value: "yes" },
        { field: "a", kind: "values", op: "has", values: [] },
        { field: "a", from: "1", kind: "range", op: "before", to: null },
        { field: "a", kind: "values", op: "is", values: ["x", 2] },
        { field: "a", kind: "values", op: "is", values: ["y"] },
      ])
    ).toEqual([values("a", ["y"])]);
  });
});
