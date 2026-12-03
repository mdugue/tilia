import { Button } from "@ui-sdk/react/button";
import { UserPlusIcon, UsersIcon } from "lucide-react";
import { useDeferredValue, useMemo } from "react";

import { DataTable } from "../../components/data-table/data-table";
import { SearchField } from "../../components/data-table/toolbar";
import { FilterBar, PresetBar } from "../../components/filters/filter-bar";
import {
  updateRegisterFilter,
  useFilteredRows,
  useRegisterFilter,
} from "../../components/filters/store";
import { SearchHighlight } from "../../components/highlight";
import { EmptyState, Page } from "../../components/page";
import { openPersonMenu } from "../../components/person-menu";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { searchEntries } from "../../lib/search";
import { useSnapshot } from "../../state/app";
import { useHistory } from "../../state/history";
import { rememberOrder } from "../../state/lists";
import { navigate } from "../../state/router";
import { openNewPerson } from "../../state/ui";
import { personColumns } from "./columns";
import { personFilterFields, personPresets, PERSONS_REGISTER } from "./filters";
import { buildPersonRows } from "./rows";
import type { PersonRow } from "./rows";
import { buildPersonSearchIndex } from "./search";
import { SpellingHints } from "./spelling-hints";

/** Anchor of "changed in the last 30 days"; a session is short enough. */
const OPENED_AT = Date.now();

const rowId = (row: PersonRow): string => row.id;

const openRow = (row: PersonRow): void => {
  // The table has marked the row as the place the profile opens from.
  navigate({ id: row.id, view: "person" });
};

const rememberPersons = (rows: readonly PersonRow[]): void => {
  rememberOrder(
    "persons",
    rows.map((row) => row.id)
  );
};

/**
 * Register of all persons: instant search, preset views, composable
 * filters and a sortable table.
 */
export const PersonsView = () => {
  const { t } = useTranslation("registers");
  const snapshot = useSnapshot();
  const labels = useLabels();
  // Kept in a store (and per project in localStorage), so search, filters
  // and the last opened person are still there when the user comes back.
  const state = useRegisterFilter(PERSONS_REGISTER);
  const lastOpenedId = useHistory(
    (history) =>
      history.visits.find((visit) => visit.kind === "person")?.id ?? null
  );
  const deferred = useDeferredValue(state);

  const unnamed = t("common:unnamed");
  const rows = useMemo(
    () => buildPersonRows(snapshot, unnamed),
    [snapshot, unnamed]
  );
  const fields = useMemo(
    () => personFilterFields(t, (placeId) => labels.place(placeId), OPENED_AT),
    [t, labels]
  );
  const presets = useMemo(() => personPresets(t), [t]);
  // The index holds every note and transcription; built once a search starts.
  const searching = deferred.query.trim() !== "";
  const index = useMemo(
    () => (searching ? buildPersonSearchIndex(snapshot) : null),
    [snapshot, searching]
  );
  const search = useMemo(
    () => (index ? searchEntries(index, deferred.query) : null),
    [index, deferred.query]
  );
  const searched = useMemo(
    () => (search ? rows.filter((row) => search.finds.has(row.id)) : rows),
    [rows, search]
  );
  const { canReset, context, reset, visible } = useFilteredRows(
    PERSONS_REGISTER,
    fields,
    searched
  );
  const columns = useMemo(() => personColumns(t, labels), [t, labels]);
  const countLabel = t("persons.count", {
    shown: visible.length,
    total: rows.length,
  });

  const newPerson = (
    <Button
      data-variant="solid"
      onClick={() => {
        openNewPerson();
      }}
    >
      <UserPlusIcon aria-hidden="true" />
      {t("persons.new")}
    </Button>
  );

  const empty =
    rows.length === 0 ? (
      <EmptyState
        action={newPerson}
        description={t("persons.empty.description")}
        icon={<UsersIcon />}
        title={t("persons.empty.title")}
      />
    ) : (
      <EmptyState
        action={
          canReset ? (
            <Button onClick={reset}>{t("table.resetFilters")}</Button>
          ) : null
        }
        description={t("persons.noMatch.description")}
        icon={<UsersIcon />}
        title={t("persons.noMatch.title")}
      />
    );

  return (
    <Page
      actions={newPerson}
      subtitle={countLabel}
      title={t("persons.title")}
      toolbar={
        <>
          <PresetBar context={context} presets={presets} />
          <SearchField
            label={t("persons.search")}
            onChange={(query) => {
              updateRegisterFilter(PERSONS_REGISTER, { query });
            }}
            value={state.query}
          />
          <FilterBar canReset={canReset} context={context} onReset={reset} />
          <SpellingHints query={deferred.query} />
        </>
      }
      variant="flush"
    >
      <div className="absolute inset-0">
        <SearchHighlight finds={search?.finds} query={deferred.query}>
          <DataTable
            columns={columns}
            countLabel={countLabel}
            defaultSort={{ columnId: "name", direction: "asc" }}
            empty={empty}
            label={t("persons.title")}
            minWidth="60rem"
            onOrder={rememberPersons}
            morphSection="persons"
            onRowAction={openRow}
            onRowContextMenu={(row, event) => {
              openPersonMenu(row.id, event);
            }}
            rank={search?.rank}
            rowId={rowId}
            rows={visible}
            selectedId={lastOpenedId}
          />
        </SearchHighlight>
      </div>
    </Page>
  );
};
