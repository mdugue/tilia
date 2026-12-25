import { ancestorsOf, descendantsOf } from "@urahn/core";
import {
  createContext,
  use,
  useDeferredValue,
  useEffect,
  useMemo,
} from "react";
import type { ReactNode } from "react";

import type { FilterContext } from "../../components/filters/model";
import {
  updateRegisterFilter,
  useFilteredRows,
  useRegisterFilter,
} from "../../components/filters/store";
import { SearchHighlight } from "../../components/highlight";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { foundRows } from "../../lib/search";
import type { SearchResult } from "../../lib/search";
import { useRegisterSearch } from "../../lib/use-register-search";
import { useRoute } from "../../state/router";
import {
  LINE_SIDES,
  personFilterFields,
  PERSONS_REGISTER,
} from "../persons/filters";
import type { LineSide } from "../persons/filters";
import type { PersonRow } from "../persons/rows";
import { buildPersonSearchIndex } from "../persons/search";
import { livingIn, personRowsOf, useFamilySnapshot } from "./rows";

/** Anchor of "changed in the last 30 days"; a session is short enough. */
const OPENED_AT = Date.now();

/*
 * One search and one set of filters for every lens (ADR 020). Lenses that
 * show everybody (list, map, time) leave out who does not match; pictures
 * around a person keep them, pale, since a tree with holes is no tree.
 */
interface FamilyFilter {
  search: SearchResult | null;
  context: FilterContext<PersonRow>;
  /** Whether there is anything to reset: a search, a filter. */
  canReset: boolean;
  reset: () => void;
  glideKey: unknown;
  /** The year every lens stands still at; all times without one. */
  year: number | null;
  /** Everyone in the project. */
  rows: readonly PersonRow[];
  /** Who matches the search and the filters, whenever they lived. */
  matching: readonly PersonRow[];
  /** Of those, who lived in the year. */
  visible: readonly PersonRow[];
}

/** What is typed, apart: it changes with each letter, the matches after. */
interface FamilyQuery {
  /** The search text as typed. */
  query: string;
  /** Whether the matches are those of the text as it stands now. */
  settled: boolean;
}

const FamilyQueryContext = createContext<FamilyQuery>({
  query: "",
  settled: true,
});

export const useFamilyQuery = (): FamilyQuery => use(FamilyQueryContext);

const FamilyFilterContext = createContext<FamilyFilter | null>(null);

export const useFamilyFilter = (): FamilyFilter => {
  const filter = use(FamilyFilterContext);
  if (!filter) {
    throw new Error("useFamilyFilter outside of FamilyFilterProvider");
  }
  return filter;
};

export const setFamilyQuery = (query: string): void => {
  updateRegisterFilter(PERSONS_REGISTER, { query });
};

/**
 * Where everybody stands to the straight line of the chosen person. Without
 * one there is no line to filter by, and such a filter goes.
 */
const useLineOf = (
  rootId: string | null
): ((personId: string) => readonly LineSide[]) | null => {
  const snapshot = useFamilySnapshot();
  useEffect(() => {
    if (rootId === null) {
      updateRegisterFilter(PERSONS_REGISTER, ({ filters }) => {
        const others = filters.filter(({ field }) => field !== "line");
        return { filters: others.length < filters.length ? others : filters };
      });
    }
  }, [rootId]);
  return useMemo(() => {
    if (rootId === null) {
      return null;
    }
    const up = ancestorsOf(snapshot, rootId);
    const down = descendantsOf(snapshot, rootId);
    return (personId) =>
      personId === rootId
        ? LINE_SIDES
        : LINE_SIDES.filter((side) =>
            (side === "ancestors" ? up : down).has(personId)
          );
  }, [snapshot, rootId]);
};

export const FamilyFilterProvider = ({
  rootId,
  children,
}: {
  rootId: string | null;
  children: ReactNode;
}) => {
  const { t } = useTranslation("registers");
  const snapshot = useFamilySnapshot();
  const labels = useLabels();
  const route = useRoute();
  const { query } = useRegisterFilter(PERSONS_REGISTER);
  const deferred = useDeferredValue(query);
  const unnamed = t("common:unnamedPerson");
  const rows = personRowsOf(snapshot, unnamed);
  const lineOf = useLineOf(rootId);
  const fields = useMemo(
    () =>
      personFilterFields(
        t,
        (placeId) => labels.place(placeId),
        OPENED_AT,
        lineOf
      ),
    [t, labels, lineOf]
  );
  const search = useRegisterSearch(snapshot, deferred, buildPersonSearchIndex);
  const searched = useMemo(() => foundRows(rows, search), [rows, search]);
  const { canReset, context, glideKey, reset, visible } = useFilteredRows(
    PERSONS_REGISTER,
    fields,
    searched
  );
  const year = (route.view === "family" ? route.year : undefined) ?? null;
  const alive = useMemo(
    () => livingIn(snapshot, visible, year),
    [visible, year, snapshot]
  );
  const settled = query === deferred;
  const typed = useMemo(() => ({ query, settled }), [query, settled]);
  const filter = useMemo<FamilyFilter>(
    () => ({
      canReset,
      context,
      glideKey,
      matching: visible,
      reset,
      rows,
      search,
      visible: alive,
      year,
    }),
    [canReset, context, glideKey, reset, rows, search, visible, alive, year]
  );
  return (
    <FamilyFilterContext value={filter}>
      <FamilyQueryContext value={typed}>
        <SearchHighlight search={search}>{children}</SearchHighlight>
      </FamilyQueryContext>
    </FamilyFilterContext>
  );
};
