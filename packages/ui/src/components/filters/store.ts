import { create } from "zustand";

import { useHistory } from "../../state/history";
import { completeFilters, parseFilters } from "./model";
import type { ActiveFilter } from "./model";

/** What a register remembers: its search box and its filters. */
export interface RegisterFilterState {
  query: string;
  /** Also match names that sound like the query (Cologne phonetics). */
  phonetic: boolean;
  filters: ActiveFilter[];
}

export const EMPTY_REGISTER_FILTER: RegisterFilterState = {
  filters: [],
  phonetic: false,
  query: "",
};

type Registers = Record<string, RegisterFilterState>;

interface FilterStoreState {
  projectId: string | null;
  registers: Registers;
}

const STORAGE_PREFIX = "tilia.filters.";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * What goes to storage: filters and the phonetic switch. The search text is
 * kept for the session only, so a forgotten query never hides records the
 * next day.
 */
export const serializeRegisters = (registers: Registers): string =>
  JSON.stringify(
    Object.fromEntries(
      Object.entries(registers).map(([register, state]) => [
        register,
        { filters: state.filters, phonetic: state.phonetic },
      ])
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
    if (isRecord(value)) {
      registers[register] = {
        filters: completeFilters(parseFilters(value.filters)),
        phonetic: value.phonetic === true,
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
  try {
    return parseRegisters(
      globalThis.localStorage?.getItem(STORAGE_PREFIX + projectId)
    );
  } catch {
    return {};
  }
};

const write = (projectId: string | null, registers: Registers): void => {
  if (!projectId) {
    return;
  }
  try {
    globalThis.localStorage?.setItem(
      STORAGE_PREFIX + projectId,
      serializeRegisters(registers)
    );
  } catch {
    // A full or blocked storage only costs the persistence, not the filter.
  }
};

const initialProjectId = useHistory.getState().projectId;

/**
 * Filters of all registers of the open project. They live outside the
 * views, so they survive opening a record and coming back, and they are
 * stored per project.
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
  const next = { ...registers, [register]: { ...current, ...changes } };
  useRegisterFilters.setState({ registers: next });
  if (changes.filters !== undefined || changes.phonetic !== undefined) {
    write(projectId, next);
  }
};

/** Clears search and filters of a register; the phonetic switch stays. */
export const resetRegisterFilter = (register: string): void => {
  updateRegisterFilter(register, { filters: [], query: "" });
};
