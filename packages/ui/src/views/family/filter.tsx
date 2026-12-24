import { ancestorsOf, descendantsOf } from "@urahn/core";
import { createContext, use, useDeferredValue, useMemo } from "react";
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
import { useSnapshot } from "../../state/app";
import { useRoute } from "../../state/router";
import {
  LINE_SIDES,
  personFilterFields,
  PERSONS_REGISTER,
} from "../persons/filters";
import type { LineSide } from "../persons/filters";
import type { PersonRow } from "../persons/rows";
import { buildPersonSearchIndex } from "../persons/search";
import { allYearsOf, personRowsOf } from "./rows";
import { livedIn } from "./years";

/** Anchor of "changed in the last 30 days"; a session is short enough. */
const OPENED_AT = Date.now();

/*
 * One search and one set of filters for every lens (ADR 020). Lenses that
 * show everybody (list, map, time) leave out who does not match; pictures
 * around a person keep them, pale, since a tree with holes is no tree.
 */
interface FamilyFilter {
  /** The search text as typed. */
  query: string;
  search: SearchResult | null;
  /** Whether the matches are those of the text as it stands now. */
  settled: boolean;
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

/** Where everybody stands to the straight line of the person in the centre. */
const useLineOf = (
  rootId: string
): ((personId: string) => readonly LineSide[]) => {
  const snapshot = useSnapshot();
  return useMemo(() => {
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
  rootId: string;
  children: ReactNode;
}) => {
  const { t } = useTranslation("registers");
  const snapshot = useSnapshot();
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
  const alive = useMemo(() => {
    if (year === null) {
      return visible;
    }
    const years = allYearsOf(snapshot);
    return visible.filter((row) => livedIn(years.get(row.id), year));
  }, [visible, year, snapshot]);
  const filter = useMemo<FamilyFilter>(
    () => ({
      canReset,
      context,
      glideKey,
      matching: visible,
      query,
      reset,
      rows,
      search,
      settled: query === deferred,
      visible: alive,
      year,
    }),
    [
      canReset,
      context,
      deferred,
      glideKey,
      query,
      reset,
      rows,
      search,
      visible,
      alive,
      year,
    ]
  );
  return (
    <FamilyFilterContext value={filter}>
      <SearchHighlight search={search}>{children}</SearchHighlight>
    </FamilyFilterContext>
  );
};
