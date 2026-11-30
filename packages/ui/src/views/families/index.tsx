import { Button } from "@ui-sdk/react/button";
import { PlusIcon, UsersRoundIcon } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";

import { SearchField } from "../../components/data-table/toolbar";
import { FilterBar, PresetBar } from "../../components/filters/filter-bar";
import { applyFilters } from "../../components/filters/model";
import type {
  ActiveFilter,
  FilterContext,
} from "../../components/filters/model";
import {
  resetRegisterFilter,
  updateRegisterFilter,
  useRegisterFilter,
} from "../../components/filters/store";
import { EmptyState, Page } from "../../components/page";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useIsMobile } from "../../lib/use-media-query";
import { useSnapshot } from "../../state/app";
import { navigate, useRoute } from "../../state/router";
import { FamilyDetail } from "./family-detail";
import { FamilyRegister } from "./family-register";
import {
  FAMILIES_REGISTER,
  familyFilterFields,
  familyPresets,
} from "./filters";
import { NewFamilyDialog } from "./new-family-dialog";
import { buildFamilyRows, filterFamilyRows } from "./register";
import type { FamilyRow } from "./register";

const openFamily = (familyId: string): void => {
  navigate({ id: familyId, view: "families" });
};

const closeFamily = (): void => {
  navigate({ view: "families" });
};

const changeFilters = (
  update: (current: ActiveFilter[]) => ActiveFilter[]
): void => {
  updateRegisterFilter(FAMILIES_REGISTER, (current) => ({
    filters: update(current.filters),
  }));
};

const resetAll = (): void => {
  resetRegisterFilter(FAMILIES_REGISTER);
};

/** Register of all families with a detail pane, route `families/<id?>`. */
export const FamiliesView = () => {
  const { t } = useTranslation("families");
  const route = useRoute();
  const snapshot = useSnapshot();
  const isMobile = useIsMobile();
  const labels = useLabels();
  // Kept in a store, so search and filters survive opening a family.
  const state = useRegisterFilter(FAMILIES_REGISTER);
  const deferred = useDeferredValue(state);
  const [creating, setCreating] = useState(false);
  const familyId = route.view === "families" ? (route.id ?? null) : null;
  const rows = useMemo(() => buildFamilyRows(snapshot), [snapshot]);
  const { t: tr } = useTranslation("registers");
  const fields = useMemo(
    () => familyFilterFields(tr, (placeId) => labels.place(placeId)),
    [tr, labels]
  );
  const presets = useMemo(() => familyPresets(tr), [tr]);
  const searched = useMemo(
    () => filterFamilyRows(rows, deferred.query),
    [rows, deferred.query]
  );
  const visible = useMemo(
    () => applyFilters(searched, fields, deferred.filters),
    [searched, fields, deferred.filters]
  );
  const context = useMemo<FilterContext<FamilyRow>>(
    () => ({
      fields,
      filters: state.filters,
      onChange: changeFilters,
      rows: searched,
    }),
    [fields, state.filters, searched]
  );
  const canReset = state.filters.length > 0 || state.query.trim() !== "";

  const dialog = (
    <NewFamilyDialog
      onCreated={openFamily}
      onOpenChange={setCreating}
      open={creating}
    />
  );
  const newButton = (
    <Button
      data-variant="solid"
      onClick={() => {
        setCreating(true);
      }}
    >
      <PlusIcon aria-hidden="true" />
      {t("new.action")}
    </Button>
  );

  if (isMobile && familyId) {
    return <FamilyDetail familyId={familyId} mobile onClose={closeFamily} />;
  }

  if (rows.length === 0 && !familyId) {
    return (
      <Page title={t("title")}>
        <EmptyState
          action={newButton}
          description={t("register.emptyHint")}
          icon={<UsersRoundIcon />}
          title={t("register.empty")}
        />
        {dialog}
      </Page>
    );
  }

  return (
    <Page
      actions={newButton}
      subtitle={
        canReset
          ? tr("filters.count", { shown: visible.length, total: rows.length })
          : t("common:count.families", { count: rows.length })
      }
      title={t("title")}
      toolbar={
        <>
          <PresetBar context={context} presets={presets} />
          <SearchField
            label={t("register.search")}
            onChange={(query) => {
              updateRegisterFilter(FAMILIES_REGISTER, { query });
            }}
            value={state.query}
          />
          <FilterBar canReset={canReset} context={context} onReset={resetAll} />
        </>
      }
      variant="flush"
    >
      <div className="absolute inset-0 flex">
        <div className={`min-w-0 flex-1 ${familyId ? "hidden lg:block" : ""}`}>
          <FamilyRegister
            compact={familyId !== null}
            onSelect={openFamily}
            rows={visible}
            selectedId={familyId}
          />
        </div>
        {familyId ? (
          <aside className="border-border min-w-0 flex-1 lg:w-[26rem] lg:flex-none lg:border-s xl:w-[30rem]">
            <FamilyDetail
              familyId={familyId}
              key={familyId}
              onClose={closeFamily}
            />
          </aside>
        ) : null}
      </div>
      {dialog}
    </Page>
  );
};
