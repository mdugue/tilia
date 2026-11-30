import { Button } from "@ui-sdk/react/button";
import { Toggle } from "@ui-sdk/react/toggle";
import { EarIcon, UserPlusIcon, UsersIcon } from "lucide-react";
import { useDeferredValue, useMemo } from "react";

import { DataTable } from "../../components/data-table/data-table";
import { SearchField } from "../../components/data-table/toolbar";
import { FilterBar, PresetBar } from "../../components/filters/filter-bar";
import {
  updateRegisterFilter,
  useFilteredRows,
  useRegisterFilter,
} from "../../components/filters/store";
import { markMorph } from "../../components/morph";
import { EmptyState, Page } from "../../components/page";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { useHistory } from "../../state/history";
import { navigate } from "../../state/router";
import { openNewPerson } from "../../state/ui";
import { personColumns, REGISTER_SLOT } from "./columns";
import { personFilterFields, personPresets, PERSONS_REGISTER } from "./filters";
import { buildPersonRows, searchPersonRows } from "./rows";
import type { PersonRow } from "./rows";

/** Anchor of "changed in the last 30 days"; a session is short enough. */
const OPENED_AT = Date.now();

const rowId = (row: PersonRow): string => row.id;

const openPerson = (row: PersonRow): void => {
  markMorph("person", row.id, REGISTER_SLOT);
  navigate({ id: row.id, view: "person" });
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
  const searched = useMemo(
    () => searchPersonRows(rows, deferred.query, deferred.phonetic),
    [rows, deferred.query, deferred.phonetic]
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
          <Toggle
            onPressedChange={(phonetic: boolean) => {
              updateRegisterFilter(PERSONS_REGISTER, { phonetic });
            }}
            pressed={state.phonetic}
            title={t("persons.filter.phoneticHint")}
          >
            <EarIcon aria-hidden="true" />
            {t("persons.filter.phonetic")}
          </Toggle>
          <FilterBar canReset={canReset} context={context} onReset={reset} />
        </>
      }
      variant="flush"
    >
      <div className="absolute inset-0">
        <DataTable
          columns={columns}
          countLabel={countLabel}
          defaultSort={{ columnId: "name", direction: "asc" }}
          empty={empty}
          label={t("persons.title")}
          minWidth="60rem"
          onRowAction={openPerson}
          rowId={rowId}
          rows={visible}
          selectedId={lastOpenedId}
        />
      </div>
    </Page>
  );
};
