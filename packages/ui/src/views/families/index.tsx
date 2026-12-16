import { PlusIcon, UsersRoundIcon } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";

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
import { RecordMissing, useRecordRoute } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { CommandButton } from "../../keys/command-button";
import { useLabels } from "../../lib/labels";
import { foundRows } from "../../lib/search";
import { useRegisterSearch } from "../../lib/use-register-search";
import { useSnapshot } from "../../state/app";
import { navigate } from "../../state/router";
import { FamilyRecord } from "./family-record";
import { FamilyRegister } from "./family-register";
import {
  FAMILIES_REGISTER,
  familyFilterFields,
  familyPresets,
} from "./filters";
import { NewFamilyDialog } from "./new-family-dialog";
import { buildFamilyRows } from "./register";
import { buildFamilySearchIndex } from "./search";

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
  const search = useRegisterSearch(snapshot, query, buildFamilySearchIndex);
  const searched = useMemo(() => foundRows(rows, search), [rows, search]);
  const { canReset, context, glideKey, reset, visible } = useFilteredRows(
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
    visible.length < rows.length
      ? tr("filters.count", { shown: visible.length, total: rows.length })
      : t("common:count.families", { count: rows.length });

  if (rows.length === 0) {
    return (
      <Page title={t("title")}>
        <Empty>
          <EmptyHeader>
            <EmptyMedia>
              <UsersRoundIcon />
            </EmptyMedia>
            <EmptyTitle>{t("register.empty")}</EmptyTitle>
            <EmptyDescription>{t("register.emptyHint")}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>{newButton}</EmptyContent>
        </Empty>
        {dialog}
      </Page>
    );
  }

  return (
    <Page
      actions={newButton}
      subtitle={countLabel}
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
        <SearchHighlight search={search}>
          <FamilyRegister
            glideKey={glideKey}
            onSelect={openFamily}
            rank={search?.rank}
            rows={visible}
          />
        </SearchHighlight>
      </div>
      {dialog}
    </Page>
  );
};

/** Families: the register, one family for reading, and its edit page. */
export const FamiliesView = () => {
  const snapshot = useSnapshot();
  const open = useRecordRoute("families");
  if (!open) {
    return <FamiliesRegister />;
  }
  if (!snapshot.families.has(open.id)) {
    return <RecordMissing icon={<UsersRoundIcon />} section="families" />;
  }
  return <FamilyRecord editing={open.edit} familyId={open.id} key={open.id} />;
};
