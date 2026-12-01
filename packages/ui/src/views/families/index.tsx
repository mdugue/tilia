import { Button } from "@ui-sdk/react/button";
import { useShortcut } from "@ui-sdk/react/shortcuts";
import { PlusIcon, UsersRoundIcon } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";

import { SearchField } from "../../components/data-table/toolbar";
import { FilterBar, PresetBar } from "../../components/filters/filter-bar";
import {
  updateRegisterFilter,
  useFilteredRows,
  useRegisterFilter,
} from "../../components/filters/store";
import { EmptyState, Page } from "../../components/page";
import { RecordNotFound } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { navigate, useRoute } from "../../state/router";
import { FamilyEdit } from "./family-edit";
import { FamiliesCrumb, FamilyPage } from "./family-page";
import { FamilyRegister } from "./family-register";
import {
  FAMILIES_REGISTER,
  familyFilterFields,
  familyPresets,
} from "./filters";
import { NewFamilyDialog } from "./new-family-dialog";
import { buildFamilyRows, filterFamilyRows } from "./register";

const openFamily = (familyId: string): void => {
  navigate({ id: familyId, view: "families" });
};

/** The register: all families, in the full width. */
const FamiliesRegister = () => {
  const { t } = useTranslation("families");
  const snapshot = useSnapshot();
  const labels = useLabels();
  // Kept in a store, so search and filters survive opening a family.
  const state = useRegisterFilter(FAMILIES_REGISTER);
  const query = useDeferredValue(state.query);
  const [creating, setCreating] = useState(false);
  const rows = useMemo(() => buildFamilyRows(snapshot), [snapshot]);
  const { t: tr } = useTranslation("registers");
  const fields = useMemo(
    () => familyFilterFields(tr, (placeId) => labels.place(placeId)),
    [tr, labels]
  );
  const presets = useMemo(() => familyPresets(tr), [tr]);
  const searched = useMemo(() => filterFamilyRows(rows, query), [rows, query]);
  const { canReset, context, reset, visible } = useFilteredRows(
    FAMILIES_REGISTER,
    fields,
    searched
  );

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
  useShortcut("n", create, { description: t("new.action") });
  const newButton = (
    <Button aria-keyshortcuts="N" data-variant="solid" onClick={create}>
      <PlusIcon aria-hidden="true" />
      {t("new.action")}
    </Button>
  );

  if (rows.length === 0) {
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
            onChange={(next) => {
              updateRegisterFilter(FAMILIES_REGISTER, { query: next });
            }}
            value={state.query}
          />
          <FilterBar canReset={canReset} context={context} onReset={reset} />
        </>
      }
      variant="flush"
    >
      <div className="absolute inset-0">
        <FamilyRegister onSelect={openFamily} rows={visible} />
      </div>
      {dialog}
    </Page>
  );
};

/**
 * Families: `#/families` lists, `#/families/<id>` reads and
 * `#/families/<id>/edit` edits one.
 */
export const FamiliesView = () => {
  const route = useRoute();
  const snapshot = useSnapshot();
  const id = route.view === "families" ? route.id : undefined;
  if (!id) {
    return <FamiliesRegister />;
  }
  if (!snapshot.families.has(id)) {
    return (
      <RecordNotFound crumb={<FamiliesCrumb />} icon={<UsersRoundIcon />} />
    );
  }
  return route.view === "families" && route.edit ? (
    <FamilyEdit familyId={id} key={id} />
  ) : (
    <FamilyPage familyId={id} key={id} />
  );
};
