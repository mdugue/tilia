import { normalizeName } from "@urahn/core";

import { searchWords } from "../../lib/search";

/**
 * Filter model of the registers (D-31): a register declares its filterable
 * properties as fields, the user's choice is a list of serialisable active
 * filters (at most one per field, combined with AND). Everything here is
 * pure, so it can be tested and persisted without the UI.
 */

/** Stands for "nothing recorded" in a values field (no surname, no place). */
export const EMPTY_VALUE = "";

export type ValuesOperator = "is" | "isNot";
export type RangeOperator = "before" | "after" | "between";

export interface ValuesFilter {
  kind: "values";
  field: string;
  op: ValuesOperator;
  /** Matches when the row has any of them. */
  values: string[];
}

export interface RangeFilter {
  kind: "range";
  field: string;
  op: RangeOperator;
  /** The bound of "before" / "after", the lower bound of "between". */
  from: number | null;
  /** The upper bound of "between" (inclusive, like the lower one). */
  to: number | null;
}

export interface FlagFilter {
  kind: "flag";
  field: string;
  value: boolean;
}

export type ActiveFilter = ValuesFilter | RangeFilter | FlagFilter;

interface FieldBase {
  id: string;
  label: string;
}

export interface ValuesField<Row> extends FieldBase {
  kind: "values";
  /** The value(s) of a row; several for hierarchies (a place and its parents). */
  valuesOf: (row: Row) => string | readonly string[];
  /** Display text of a value; the value itself when omitted. */
  valueLabel?: (value: string) => string;
  /**
   * A few fixed options, listed in this order. Without them the values are
   * open-ended: taken from the rows, most frequent first.
   */
  options?: readonly string[];
}

/** A year per row (birth, death, marriage), edited with the year editor. */
export interface RangeField<Row> extends FieldBase {
  kind: "range";
  numberOf: (row: Row) => number | null;
}

export interface FlagField<Row> extends FieldBase {
  kind: "flag";
  test: (row: Row) => boolean;
}

export type FilterField<Row> =
  | ValuesField<Row>
  | RangeField<Row>
  | FlagField<Row>;

/** A ready-made view: nothing but a named set of filters. */
export interface FilterPreset {
  id: string;
  label: string;
  filters: readonly ActiveFilter[];
}

/** `valueLabel` for fixed options: their text, anything else as it is. */
export const labelOf =
  <Value extends string>(
    values: readonly Value[],
    text: (value: Value) => string
  ) =>
  (value: string): string => {
    const known = values.find((entry) => entry === value);
    return known ? text(known) : value;
  };

/** The filters of a preset that wants one value of one field. */
export const valueIs = (field: string, value: string): ActiveFilter[] => [
  { field, kind: "values", op: "is", values: [value] },
];

type Predicate<Row> = (row: Row) => boolean;

const asList = (value: string | readonly string[]): readonly string[] =>
  typeof value === "string" ? [value] : value;

/** Whether the filter narrows anything yet (a range needs its bounds). */
export const isComplete = (filter: ActiveFilter): boolean => {
  if (filter.kind === "values") {
    return filter.values.length > 0;
  }
  if (filter.kind === "flag") {
    return true;
  }
  if (filter.op === "between") {
    return filter.from !== null || filter.to !== null;
  }
  return filter.from !== null;
};

const valuesPredicate = <Row>(
  field: ValuesField<Row>,
  filter: ValuesFilter
): Predicate<Row> => {
  const wanted = new Set(filter.values);
  const expected = filter.op === "is";
  return (row) =>
    asList(field.valuesOf(row)).some((value) => wanted.has(value)) === expected;
};

const rangePredicate = <Row>(
  field: RangeField<Row>,
  filter: RangeFilter
): Predicate<Row> => {
  const { from, op, to } = filter;
  return (row) => {
    const value = field.numberOf(row);
    if (value === null) {
      return false;
    }
    if (op === "before") {
      return from === null || value < from;
    }
    if (op === "after") {
      return from === null || value > from;
    }
    return (from === null || value >= from) && (to === null || value <= to);
  };
};

const predicateOf = <Row>(
  field: FilterField<Row> | undefined,
  filter: ActiveFilter
): Predicate<Row> | null => {
  if (!(field && isComplete(filter))) {
    return null;
  }
  if (field.kind === "range") {
    return filter.kind === "range" ? rangePredicate(field, filter) : null;
  }
  if (field.kind === "flag") {
    return filter.kind === "flag"
      ? (row) => field.test(row) === filter.value
      : null;
  }
  return filter.kind === "values" ? valuesPredicate(field, filter) : null;
};

const predicatesOf = <Row>(
  fields: readonly FilterField<Row>[],
  filters: readonly ActiveFilter[]
): Predicate<Row>[] => {
  const byId = new Map(fields.map((field) => [field.id, field]));
  const predicates: Predicate<Row>[] = [];
  for (const filter of filters) {
    const predicate = predicateOf(byId.get(filter.field), filter);
    if (predicate) {
      predicates.push(predicate);
    }
  }
  return predicates;
};

/**
 * Rows that pass every filter; unknown and incomplete filters are ignored.
 * The rows themselves when nothing filters, so nothing downstream re-sorts.
 */
export const applyFilters = <Row>(
  rows: readonly Row[],
  fields: readonly FilterField<Row>[],
  filters: readonly ActiveFilter[]
): readonly Row[] => {
  const predicates = predicatesOf(fields, filters);
  return predicates.length === 0
    ? rows
    : rows.filter((row) => predicates.every((test) => test(row)));
};

/** How many rows pass the filters, without building the list. */
export const countFiltered = <Row>(
  rows: readonly Row[],
  fields: readonly FilterField<Row>[],
  filters: readonly ActiveFilter[]
): number => {
  const predicates = predicatesOf(fields, filters);
  if (predicates.length === 0) {
    return rows.length;
  }
  let count = 0;
  for (const row of rows) {
    if (predicates.every((test) => test(row))) {
      count += 1;
    }
  }
  return count;
};

/** Drops filters whose field no longer exists or changed its kind. */
export const knownFilters = <Row>(
  fields: readonly FilterField<Row>[],
  filters: readonly ActiveFilter[]
): ActiveFilter[] => {
  const kinds = new Map(fields.map((field) => [field.id, field.kind]));
  return filters.filter((filter) => kinds.get(filter.field) === filter.kind);
};

/** The filter of a field, if it has one. */
export const filterOf = (
  filters: readonly ActiveFilter[],
  fieldId: string
): ActiveFilter | undefined =>
  filters.find((filter) => filter.field === fieldId);

/** Replaces the filter of the same field, or appends; order stays stable. */
export const upsertFilter = (
  filters: readonly ActiveFilter[],
  next: ActiveFilter
): ActiveFilter[] => {
  const exists = filters.some((filter) => filter.field === next.field);
  return exists
    ? filters.map((filter) => (filter.field === next.field ? next : filter))
    : [...filters, next];
};

export const removeFilter = (
  filters: readonly ActiveFilter[],
  fieldId: string
): ActiveFilter[] => filters.filter((filter) => filter.field !== fieldId);

/**
 * Adds or removes one value of a values filter. A filter left without
 * values stays in the list (incomplete, so it filters nothing) while its
 * editor is open; `completeFilters` drops it when the editor closes.
 */
export const toggleValue = (
  filters: readonly ActiveFilter[],
  fieldId: string,
  value: string
): ActiveFilter[] => {
  const current = filterOf(filters, fieldId);
  if (current?.kind !== "values") {
    return upsertFilter(filters, {
      field: fieldId,
      kind: "values",
      op: "is",
      values: [value],
    });
  }
  const values = current.values.includes(value)
    ? current.values.filter((entry) => entry !== value)
    : [...current.values, value];
  return upsertFilter(filters, { ...current, values });
};

/** Only the filters that narrow something; the same list when all do. */
export const completeFilters = (filters: ActiveFilter[]): ActiveFilter[] =>
  filters.every(isComplete) ? filters : filters.filter(isComplete);

export interface FacetOption {
  value: string;
  label: string;
  count: number;
}

/**
 * The values of a field among `rows` with their frequency. Pass the rows
 * that pass all *other* filters, so the counts tell what a choice would
 * yield. Fixed options keep their order (zero counts included), open-ended
 * values are sorted by frequency, then alphabetically. `include` lists
 * values to offer even when no row has them (the selected ones).
 */
export const facetOptions = <Row>(
  rows: readonly Row[],
  field: ValuesField<Row>,
  locale = "de",
  include: readonly string[] = []
): FacetOption[] => {
  const counts = new Map<string, number>(include.map((value) => [value, 0]));
  for (const row of rows) {
    for (const value of asList(field.valuesOf(row))) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }
  const textOf = (value: string): string => field.valueLabel?.(value) ?? value;
  if (field.options) {
    return [...new Set([...field.options, ...include])].map((value) => ({
      count: counts.get(value) ?? 0,
      label: textOf(value),
      value,
    }));
  }
  const collator = new Intl.Collator(locale, { sensitivity: "base" });
  return [...counts]
    .map(([value, count]) => ({ count, label: textOf(value), value }))
    .toSorted(
      (a, b) => b.count - a.count || collator.compare(a.label, b.label)
    );
};

export interface FacetSearchResult {
  options: FacetOption[];
  /** How many options match in total; `options` is capped at the limit. */
  total: number;
}

const rankOf = (label: string, words: readonly string[]): number => {
  const [first] = words;
  if (first === undefined || label.startsWith(first)) {
    return 0;
  }
  return label.includes(` ${first}`) ? 1 : 2;
};

/**
 * The options to render: at most `limit`, never the whole list. Without a
 * query the selected ones come first, then the most frequent. With a query
 * every word must occur (diacritics ignored); prefix matches rank first.
 */
export const searchFacet = (
  options: readonly FacetOption[],
  query: string,
  limit: number,
  selected: readonly string[] = []
): FacetSearchResult => {
  const words = searchWords(query);
  if (words.length === 0) {
    const chosen = new Set(selected);
    const ordered = [
      ...options.filter((option) => chosen.has(option.value)),
      ...options.filter((option) => !chosen.has(option.value)),
    ];
    return { options: ordered.slice(0, limit), total: ordered.length };
  }
  const hits: { option: FacetOption; rank: number }[] = [];
  for (const option of options) {
    const label = normalizeName(option.label);
    if (words.every((word) => label.includes(word))) {
      hits.push({ option, rank: rankOf(label, words) });
    }
  }
  // The sort is stable, so equal ranks keep the frequency order.
  const ranked = hits.toSorted((a, b) => a.rank - b.rank);
  return {
    options: ranked.slice(0, limit).map((hit) => hit.option),
    total: ranked.length,
  };
};

const canonical = (filter: ActiveFilter): string => {
  if (filter.kind === "values") {
    return JSON.stringify([
      filter.field,
      filter.op,
      filter.values.toSorted((a, b) => a.localeCompare(b)),
    ]);
  }
  if (filter.kind === "flag") {
    return JSON.stringify([filter.field, filter.value]);
  }
  return JSON.stringify([filter.field, filter.op, filter.from, filter.to]);
};

/** Same filters, whatever their order and the order of their values. */
export const sameFilters = (
  a: readonly ActiveFilter[],
  b: readonly ActiveFilter[]
): boolean => {
  if (a.length !== b.length) {
    return false;
  }
  const left = a.map(canonical).toSorted((x, y) => x.localeCompare(y));
  const right = b.map(canonical).toSorted((x, y) => x.localeCompare(y));
  return left.every((entry, index) => entry === right[index]);
};

/** The preset the filters equal exactly; `null` for a custom combination. */
export const activePresetId = (
  presets: readonly FilterPreset[],
  filters: readonly ActiveFilter[]
): string | null =>
  presets.find((preset) => sameFilters(preset.filters, filters))?.id ?? null;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isBound = (value: unknown): value is number | null =>
  value === null || (typeof value === "number" && Number.isFinite(value));

const isRangeOperator = (value: unknown): value is RangeOperator =>
  value === "before" || value === "after" || value === "between";

const parseFilter = (value: unknown): ActiveFilter | null => {
  if (!(isRecord(value) && typeof value.field === "string")) {
    return null;
  }
  const { field } = value;
  if (value.kind === "flag" && typeof value.value === "boolean") {
    return { field, kind: "flag", value: value.value };
  }
  if (
    value.kind === "values" &&
    (value.op === "is" || value.op === "isNot") &&
    Array.isArray(value.values)
  ) {
    const values = value.values.filter(
      (entry): entry is string => typeof entry === "string"
    );
    return { field, kind: "values", op: value.op, values };
  }
  if (
    value.kind === "range" &&
    isRangeOperator(value.op) &&
    isBound(value.from) &&
    isBound(value.to)
  ) {
    return {
      field,
      from: value.from,
      kind: "range",
      op: value.op,
      to: value.to,
    };
  }
  return null;
};

/** Reads filters from storage; anything malformed is dropped, one per field. */
export const parseFilters = (value: unknown): ActiveFilter[] => {
  if (!Array.isArray(value)) {
    return [];
  }
  let filters: ActiveFilter[] = [];
  for (const entry of value) {
    const filter = parseFilter(entry);
    if (filter) {
      filters = upsertFilter(filters, filter);
    }
  }
  return filters;
};

/** Everything a filter control needs to know about its register. */
export interface FilterContext<Row> {
  fields: readonly FilterField<Row>[];
  filters: readonly ActiveFilter[];
  /** The rows the filters apply to (after the text search). */
  rows: readonly Row[];
  /**
   * Changes the filters. An updater, so two changes in one event (a field
   * closing while a value is toggled) build on each other. Keep its
   * identity stable: an editor tidies up through it when it closes.
   */
  onChange: (update: (current: ActiveFilter[]) => ActiveFilter[]) => void;
}
