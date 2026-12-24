import { PlusIcon } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "../../components/empty";
import { EmptyPicture } from "../../components/empty-picture";
import { FilterBar, PresetBar } from "../../components/filters/filter-bar";
import { applyFilters } from "../../components/filters/model";
import { useFilteredRows } from "../../components/filters/store";
import { SearchHighlight } from "../../components/highlight";
import { ActionLabel, Page } from "../../components/page";
import { useTranslation } from "../../i18n";
import { CommandButton } from "../../keys/command-button";
import { useLabels } from "../../lib/labels";
import { foundRows } from "../../lib/search";
import { useRegisterSearch } from "../../lib/use-register-search";
import { useSnapshot } from "../../state/app";
import { navigate } from "../../state/router";
import type { LensChrome } from "../family/chrome";
import { FamilyBar, NarrowChip } from "../family/family-bar";
import { useFamilyFilter } from "../family/filter";
import { ListGroup } from "../family/list-group";
import { allYearsOf } from "../family/rows";
import { livedIn } from "../family/years";
import { FamilyRegister } from "./family-register";
import {
  FAMILIES_REGISTER,
  familyFilterFields,
  familyPresets,
} from "./filters";
import { NewFamilyDialog } from "./new-family-dialog";
import { buildFamilyRows } from "./register";
import type { FamilyRow } from "./register";
import { buildFamilySearchIndex } from "./search";

const openFamily = (familyId: string): void => {
  navigate({ id: familyId, view: "families" });
};

/** Whether one of the partners is among the persons the filter lets through. */
const withPartnerIn = (
  rows: readonly FamilyRow[],
  persons: ReadonlySet<string> | null
): readonly FamilyRow[] =>
  persons
    ? rows.filter(({ partnerIds }) =>
        partnerIds.some((id) => id !== null && persons.has(id))
      )
    : rows;

/**
 * Who passes the persons' filters and the year. The search text is left
 * out: it is looked for in the families themselves.
 */
const usePersonsChosen = (): ReadonlySet<string> | null => {
  const snapshot = useSnapshot();
  const { context, year } = useFamilyFilter();
  const { fields, filters, rows } = context;
  return useMemo(() => {
    const chosen = applyFilters(rows, fields, filters);
    if (chosen === rows && year === null) {
      return null;
    }
    const years = allYearsOf(snapshot);
    return new Set(
      chosen.flatMap(({ id }) =>
        year === null || livedIn(years.get(id), year) ? [id] : []
      )
    );
  }, [rows, fields, filters, year, snapshot]);
};

/**
 * The list with a row for each family instead of each person. The search
 * and the persons' filter stay: a family is there when one of its partners
 * is. What only a family has (a wedding, its kind) has filters of its own.
 */
export const FamiliesList = ({ chrome }: { chrome: LensChrome }) => {
  const { t } = useTranslation("families");
  const { t: tr } = useTranslation("registers");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const filter = useFamilyFilter();
  const query = useDeferredValue(filter.query);
  const [creating, setCreating] = useState(false);
  const all = useMemo(() => buildFamilyRows(snapshot), [snapshot]);
  const persons = usePersonsChosen();
  const rows = useMemo(() => withPartnerIn(all, persons), [all, persons]);
  const fields = useMemo(
    () => familyFilterFields(tr, (placeId) => labels.place(placeId)),
    [tr, labels]
  );
  const presets = useMemo(() => familyPresets(tr), [tr]);
  const search = useRegisterSearch(snapshot, query, buildFamilySearchIndex);
  const searched = useMemo(() => foundRows(rows, search), [rows, search]);
  const { canReset, context, glideKey, reset, visible } = useFilteredRows(
    FAMILIES_REGISTER,
    fields,
    searched
  );
  const narrowed = filter.context.filters.length > 0;

  const dialog = (
    <NewFamilyDialog
      onCreated={openFamily}
      onOpenChange={setCreating}
      open={creating}
    />
  );
  const create = () => {
    setCreating(true);
  };
  const newButton = (
    <CommandButton
      command="list.new"
      data-variant="solid"
      label={t("new.action")}
      run={create}
    >
      <PlusIcon aria-hidden="true" />
      <ActionLabel>{t("new.action")}</ActionLabel>
    </CommandButton>
  );

  const countLabel =
    visible.length < all.length
      ? tr("filters.count", { shown: visible.length, total: all.length })
      : t("common:count.families", { count: all.length });

  const empty =
    all.length === 0 ? (
      <Empty>
        <EmptyHeader>
          <EmptyPicture motif="families" />
          <EmptyTitle>{t("register.empty")}</EmptyTitle>
          <EmptyDescription>{t("register.emptyHint")}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>{newButton}</EmptyContent>
      </Empty>
    ) : null;

  return (
    <Page
      {...chrome}
      actions={newButton}
      subtitle={countLabel}
      toolbar={
        <>
          <FamilyBar
            filter={
              <>
                <FilterBar
                  canReset={canReset || filter.canReset}
                  context={context}
                  onReset={() => {
                    reset();
                    filter.reset();
                  }}
                />
                {narrowed && persons ? (
                  <NarrowChip
                    label={tr("filters.clearAll")}
                    onRemove={() => {
                      filter.reset();
                    }}
                  >
                    {t("common:count.persons", { count: persons.size })}
                  </NarrowChip>
                ) : null}
              </>
            }
            searchLabel={t("register.search")}
          />
          <div className="flex min-w-0 basis-full items-center gap-2 max-md:flex-wrap">
            <ListGroup />
            <PresetBar context={context} presets={presets} />
          </div>
        </>
      }
      variant="flush"
    >
      <div className="absolute inset-0">
        {empty ?? (
          <SearchHighlight search={search}>
            <FamilyRegister
              glideKey={glideKey}
              rank={search?.rank}
              rows={visible}
            />
          </SearchHighlight>
        )}
      </div>
      {dialog}
    </Page>
  );
};
