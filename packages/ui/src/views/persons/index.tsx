import { Button } from "@ui-sdk/react/button";
import { UserPlusIcon, UsersIcon } from "lucide-react";
import { useDeferredValue, useMemo } from "react";

import { DataTable } from "../../components/data-table/data-table";
import { SearchField } from "../../components/data-table/toolbar";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../../components/empty";
import { FilterBar, PresetBar } from "../../components/filters/filter-bar";
import {
  updateRegisterFilter,
  useFilteredRows,
  useRegisterFilter,
} from "../../components/filters/store";
import { SearchHighlight } from "../../components/highlight";
import { ActionLabel, Page } from "../../components/page";
import { openPersonMenu } from "../../components/person-menu";
import { useTranslation } from "../../i18n";
import { CommandButton } from "../../keys/command-button";
import { useLabels } from "../../lib/labels";
import { foundRows } from "../../lib/search";
import { useRegisterSearch } from "../../lib/use-register-search";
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
const personName = (row: PersonRow): string => row.name;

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

  const unnamed = t("common:unnamedPerson");
  const rows = useMemo(
    () => buildPersonRows(snapshot, unnamed),
    [snapshot, unnamed]
  );
  const fields = useMemo(
    () => personFilterFields(t, (placeId) => labels.place(placeId), OPENED_AT),
    [t, labels]
  );
  const presets = useMemo(() => personPresets(t), [t]);
  const search = useRegisterSearch(
    snapshot,
    deferred.query,
    buildPersonSearchIndex
  );
  const searched = useMemo(() => foundRows(rows, search), [rows, search]);
  const { canReset, context, glideKey, reset, visible } = useFilteredRows(
    PERSONS_REGISTER,
    fields,
    searched
  );
  const columns = useMemo(() => personColumns(t, labels), [t, labels]);
  // The number stands once, in the header: "412 von 2.963" only when narrowed.
  const countLabel =
    visible.length === rows.length
      ? t("common:count.persons", { count: rows.length })
      : t("persons.count", { shown: visible.length, total: rows.length });

  const newPerson = (
    <CommandButton
      command="list.new"
      data-variant="solid"
      label={t("persons.new")}
      run={openNewPerson}
    >
      <UserPlusIcon aria-hidden="true" />
      <ActionLabel>{t("persons.new")}</ActionLabel>
    </CommandButton>
  );

  const empty =
    rows.length === 0 ? (
      <Empty>
        <EmptyHeader>
          <EmptyMedia>
            <UsersIcon />
          </EmptyMedia>
          <EmptyTitle>{t("persons.empty.title")}</EmptyTitle>
          <EmptyDescription>{t("persons.empty.description")}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>{newPerson}</EmptyContent>
      </Empty>
    ) : (
      <Empty>
        <EmptyHeader>
          <EmptyMedia>
            <UsersIcon />
          </EmptyMedia>
          <EmptyTitle>{t("persons.noMatch.title")}</EmptyTitle>
          <EmptyDescription>
            {t("persons.noMatch.description")}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          {canReset ? (
            <Button onClick={reset}>{t("table.resetFilters")}</Button>
          ) : null}
        </EmptyContent>
      </Empty>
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
        <SearchHighlight search={search}>
          <DataTable
            glideKey={glideKey}
            columns={columns}
            findText={personName}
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
