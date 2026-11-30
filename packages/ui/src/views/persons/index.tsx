import { SEXES } from "@tilia/core";
import type { Sex } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { Toggle } from "@ui-sdk/react/toggle";
import {
  EarIcon,
  FileQuestionIcon,
  UserPlusIcon,
  UsersIcon,
} from "lucide-react";
import { useDeferredValue, useMemo } from "react";
import { create } from "zustand";

import { DataTable } from "../../components/data-table/data-table";
import { FilterSelect, SearchField } from "../../components/data-table/toolbar";
import { EmptyState, Page } from "../../components/page";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { useHistory } from "../../state/history";
import { navigate } from "../../state/router";
import { openNewPerson } from "../../state/ui";
import { personColumns } from "./columns";
import {
  buildPersonRows,
  EMPTY_PERSON_FILTER,
  filterPersonRows,
  isFilterActive,
  surnameFacets,
} from "./rows";
import type { LifeFilter, PersonFilter, PersonRow } from "./rows";

const ALL = "all";
const ANY_SURNAME = "\u0000any";
const FACET_LIMIT = 150;
const LIFE_FILTERS: readonly LifeFilter[] = ["all", "living", "deceased"];
const SEX_FILTERS: readonly (Sex | typeof ALL)[] = [ALL, ...SEXES];

const rowId = (row: PersonRow): string => row.id;

const openPerson = (row: PersonRow): void => {
  navigate({ id: row.id, view: "person" });
};

interface FiltersProps {
  filter: PersonFilter;
  rows: readonly PersonRow[];
  onChange: (changes: Partial<PersonFilter>) => void;
}

const PersonFilters = ({ filter, rows, onChange }: FiltersProps) => {
  const { t } = useTranslation("registers");
  const surnames = useMemo(
    () => [
      { label: t("persons.filter.anySurname"), value: ANY_SURNAME },
      ...surnameFacets(rows, FACET_LIMIT).map((facet) => ({
        label: `${facet.surname} · ${facet.count}`,
        value: facet.surname,
      })),
    ],
    [rows, t]
  );
  return (
    <>
      <SearchField
        label={t("persons.search")}
        onChange={(query) => {
          onChange({ query });
        }}
        value={filter.query}
      />
      <Toggle
        onPressedChange={(phonetic: boolean) => {
          onChange({ phonetic });
        }}
        pressed={filter.phonetic}
        title={t("persons.filter.phoneticHint")}
      >
        <EarIcon aria-hidden="true" />
        {t("persons.filter.phonetic")}
      </Toggle>
      <FilterSelect
        label={t("persons.filter.sex")}
        onChange={(sex) => {
          onChange({ sex });
        }}
        options={SEX_FILTERS.map((sex) => ({
          label:
            sex === ALL ? t("persons.filter.anySex") : t(`domain:sex.${sex}`),
          value: sex,
        }))}
        value={filter.sex}
      />
      <FilterSelect
        label={t("persons.filter.life")}
        onChange={(life) => {
          onChange({ life });
        }}
        options={LIFE_FILTERS.map((life) => ({
          label: t(`persons.filter.lifeOptions.${life}`),
          value: life,
        }))}
        value={filter.life}
      />
      <FilterSelect
        label={t("persons.filter.surname")}
        onChange={(surname) => {
          onChange({ surname: surname === ANY_SURNAME ? null : surname });
        }}
        options={surnames}
        value={filter.surname ?? ANY_SURNAME}
      />
      <Toggle
        onPressedChange={(withoutSources: boolean) => {
          onChange({ withoutSources });
        }}
        pressed={filter.withoutSources}
      >
        <FileQuestionIcon aria-hidden="true" />
        {t("persons.filter.withoutSources")}
      </Toggle>
    </>
  );
};

const usePersonsRegister = create<{ filter: PersonFilter }>(() => ({
  filter: EMPTY_PERSON_FILTER,
}));

const setFilter = (
  next: PersonFilter | ((current: PersonFilter) => PersonFilter)
): void => {
  usePersonsRegister.setState((state) => ({
    filter: typeof next === "function" ? next(state.filter) : next,
  }));
};

/** Register of all persons: instant search, filters and a sortable table. */
export const PersonsView = () => {
  const { t } = useTranslation("registers");
  const snapshot = useSnapshot();
  const labels = useLabels();
  // Kept outside the component, so search, filters and the last opened
  // person are still there when the user comes back from a person page.
  const filter = usePersonsRegister((state) => state.filter);
  const lastOpenedId = useHistory(
    (state) => state.visits.find((visit) => visit.kind === "person")?.id ?? null
  );
  const deferredFilter = useDeferredValue(filter);

  const unnamed = t("common:unnamed");
  const rows = useMemo(
    () => buildPersonRows(snapshot, unnamed),
    [snapshot, unnamed]
  );
  const visible = useMemo(
    () => filterPersonRows(rows, deferredFilter),
    [rows, deferredFilter]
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
          isFilterActive(filter) ? (
            <Button
              onClick={() => {
                setFilter(EMPTY_PERSON_FILTER);
              }}
            >
              {t("table.resetFilters")}
            </Button>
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
        <PersonFilters
          filter={filter}
          onChange={(changes) => {
            setFilter((current) => ({ ...current, ...changes }));
          }}
          rows={rows}
        />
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
          minWidth="56rem"
          onRowAction={openPerson}
          rowId={rowId}
          rows={visible}
          selectedId={lastOpenedId}
        />
      </div>
    </Page>
  );
};
