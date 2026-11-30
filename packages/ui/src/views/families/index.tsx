import { Button } from "@ui-sdk/react/button";
import { PlusIcon, UsersRoundIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { SearchField } from "../../components/data-table/toolbar";
import { EmptyState, Page } from "../../components/page";
import { useTranslation } from "../../i18n";
import { useIsMobile } from "../../lib/use-media-query";
import { useSnapshot } from "../../state/app";
import { navigate, useRoute } from "../../state/router";
import { FamilyDetail } from "./family-detail";
import { FamilyRegister } from "./family-register";
import { NewFamilyDialog } from "./new-family-dialog";
import { buildFamilyRows, filterFamilyRows } from "./register";

const openFamily = (familyId: string): void => {
  navigate({ id: familyId, view: "families" });
};

const closeFamily = (): void => {
  navigate({ view: "families" });
};

/** Register of all families with a detail pane, route `families/<id?>`. */
export const FamiliesView = () => {
  const { t } = useTranslation("families");
  const route = useRoute();
  const snapshot = useSnapshot();
  const isMobile = useIsMobile();
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const familyId = route.view === "families" ? (route.id ?? null) : null;
  const rows = useMemo(() => buildFamilyRows(snapshot), [snapshot]);
  const visible = useMemo(() => filterFamilyRows(rows, query), [rows, query]);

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
      subtitle={t("common:count.families", { count: rows.length })}
      title={t("title")}
      toolbar={
        <SearchField
          label={t("register.search")}
          onChange={setQuery}
          value={query}
        />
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
