import { createLocalStorage } from "@ui-sdk/core";
import { useCallback, useDeferredValue, useMemo, useState } from "react";
import { create } from "zustand";

import { isRecord } from "../../lib/stored";
import { useHistory } from "../../state/history";
import { projectKey } from "../../state/storage-keys";
import { applyFilters, completeFilters, parseFilters } from "./model";
import type { ActiveFilter, FilterContext, FilterField } from "./model";

/** What a register remembers: its search box and its filters. */
export interface RegisterFilterState {
  query: string;
  filters: ActiveFilter[];
}

export const EMPTY_REGISTER_FILTER: RegisterFilterState = {
  filters: [],
  query: "",
};

type Registers = Record<string, RegisterFilterState>;

interface FilterStoreState {
  projectId: string | null;
  registers: Registers;
}

const filtersOf = (projectId: string) =>
  createLocalStorage(projectKey("filters", projectId));

/**
 * What narrows every lens of "Familie" at once ends with the session: a tree
 * that opens half pale because of a filter set last week looks broken
 * (ADR 020).
 */
const SESSION_ONLY: ReadonlySet<string> = new Set(["persons", "families"]);

/**
 * What goes to storage: the filters. The search text is
 * kept for the session only, so a forgotten query never hides records the
 * next day.
 */
export const serializeRegisters = (registers: Registers): string =>
  JSON.stringify(
    Object.fromEntries(
      Object.entries(registers)
        .filter(([register]) => !SESSION_ONLY.has(register))
        .map(([register, state]) => [register, { filters: state.filters }])
    )
  );

/** Reads stored registers; malformed parts fall back to "no filter". */
export const parseRegisters = (raw: string | null | undefined): Registers => {
  if (!raw) {
    return {};
  }
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {};
  }
  if (!isRecord(parsed)) {
    return {};
  }
  const registers: Registers = {};
  for (const [register, value] of Object.entries(parsed)) {
    if (isRecord(value) && !SESSION_ONLY.has(register)) {
      registers[register] = {
        filters: completeFilters(parseFilters(value.filters)),
        query: "",
      };
    }
  }
  return registers;
};

const read = (projectId: string | null): Registers => {
  if (!projectId) {
    return {};
  }
  return parseRegisters(filtersOf(projectId).get());
};

const write = (projectId: string | null, registers: Registers): void => {
  if (!projectId) {
    return;
  }
  // A full or blocked storage only costs the persistence, not the filter.
  filtersOf(projectId).set(serializeRegisters(registers));
};

const initialProjectId = useHistory.getState().projectId;

/**
 * Filters of all registers of the open project. They live outside the
 * views, so they survive opening a record and coming back, and those of the
 * registers are stored per project.
 */
export const useRegisterFilters = create<FilterStoreState>(() => ({
  projectId: initialProjectId,
  registers: read(initialProjectId),
}));

useHistory.subscribe((state) => {
  if (state.projectId !== useRegisterFilters.getState().projectId) {
    useRegisterFilters.setState({
      projectId: state.projectId,
      registers: read(state.projectId),
    });
  }
});

export const useRegisterFilter = (register: string): RegisterFilterState =>
  useRegisterFilters(
    (state) => state.registers[register] ?? EMPTY_REGISTER_FILTER
  );

type Update =
  | Partial<RegisterFilterState>
  | ((current: RegisterFilterState) => Partial<RegisterFilterState>);

export const updateRegisterFilter = (
  register: string,
  update: Update
): void => {
  const { projectId, registers } = useRegisterFilters.getState();
  const current = registers[register] ?? EMPTY_REGISTER_FILTER;
  const changes = typeof update === "function" ? update(current) : update;
  const changed = { ...current, ...changes };
  if (changed.filters === current.filters && changed.query === current.query) {
    return;
  }
  const next = { ...registers, [register]: changed };
  useRegisterFilters.setState({ registers: next });
  if (changes.filters !== undefined) {
    write(projectId, next);
  }
};

/**
 * Narrows a register to `filters`: from everything, or, for a figure that
 * was counted among what is let through already, further than it is.
 */
export const narrowRegister = (
  register: string,
  filters: readonly ActiveFilter[],
  isFurther: boolean
): void => {
  updateRegisterFilter(register, (current) =>
    isFurther
      ? {
          filters: [
            ...current.filters.filter(
              ({ field }) => !filters.some((next) => next.field === field)
            ),
            ...filters,
          ],
        }
      : { filters: [...filters], query: "" }
  );
};

/** Clears search and filters of a register. */
export const resetRegisterFilter = (register: string): void => {
  updateRegisterFilter(register, { filters: [], query: "" });
};

/**
 * The filters of a register applied to `rows` (what the text search left),
 * with what the filter controls need to show and change them.
 */
export const useFilteredRows = <Row>(
  register: string,
  fields: readonly FilterField<Row>[],
  rows: readonly Row[]
) => {
  const state = useRegisterFilter(register);
  const filters = useDeferredValue(state.filters);
  const onChange = useCallback<FilterContext<Row>["onChange"]>(
    (update) => {
      updateRegisterFilter(register, (current) => ({
        filters: update(current.filters),
      }));
    },
    [register]
  );
  const reset = useCallback(() => {
    resetRegisterFilter(register);
  }, [register]);
  const found = useMemo(
    () => applyFilters(rows, fields, filters),
    [rows, fields, filters]
  );
  // The same rows are the same list, whatever they were worked out for:
  // what is drawn from them then stays as it is.
  const [visible, setVisible] = useState(found);
  const isSame =
    found.length === visible.length &&
    found.every((row, index) => row === visible[index]);
  if (!isSame) {
    setVisible(found);
  }
  const context = useMemo<FilterContext<Row>>(
    () => ({ fields, filters: state.filters, onChange, rows }),
    [fields, state.filters, onChange, rows]
  );
  return {
    /** Whether there is anything to reset: filters or a search text. */
    canReset: state.filters.length > 0 || state.query.trim() !== "",
    context,
    /** For `glideKey`: the filters the rows were narrowed by. */
    glideKey: filters,
    reset,
    visible: isSame ? visible : found,
  };
};
