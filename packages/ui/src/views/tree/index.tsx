import { Button } from "@ui-sdk/react/button";
import { NetworkIcon, UserPlusIcon } from "lucide-react";
import { lazy } from "react";

import { ActionBar } from "../../components/action-bar";
import { PaneSwap } from "../../components/morph";
import { EmptyState, Page } from "../../components/page";
import { RootPersonButton } from "../../components/person-picker/root-button";
import { useTranslation } from "../../i18n";
import { openNewPerson } from "../../state/ui";
import { TreeEditButton, TreeLinkDialog, useTreeEditSession } from "./edit";
import { TreeKeys } from "./keys";
import { TreeModeSwitch } from "./mode-switch";
import { showInTree, useTreeEditing, useTreeMode, useTreeRootId } from "./root";

// ELK on one side, D3 on the other: each loads on demand.
const GraphPage = lazy(async () => {
  const module = await import("../graph");
  return { default: module.GraphPage };
});
const ChartPage = lazy(async () => {
  const module = await import("../fan");
  return { default: module.ChartPage };
});

/** What the variants share: whose tree it is and which variant shows. */
export interface TreeChrome {
  title: string;
  /** While the tree is edited: how many changes wait to be saved. */
  subtitle?: string;
  lead: React.ReactNode;
  actions: React.ReactNode;
  stack: boolean;
}

/** The tree of one person: family graph, fan chart or pedigree. */
export const TreeView = () => {
  const { t } = useTranslation("shell");
  const mode = useTreeMode();
  const rootId = useTreeRootId();
  const editing = useTreeEditing();
  const session = useTreeEditSession();
  if (!rootId) {
    return (
      <Page title={t("nav.tree")}>
        <EmptyState
          action={
            <Button
              data-variant="solid"
              onClick={() => {
                openNewPerson();
              }}
            >
              <UserPlusIcon aria-hidden="true" />
              {t("overview.quickAdd")}
            </Button>
          }
          description={t("tree.emptyHint")}
          icon={<NetworkIcon />}
          title={t("tree.empty")}
        />
      </Page>
    );
  }
  const title = editing ? t("tree.editTitle") : t("nav.tree");
  const chrome: TreeChrome = {
    actions: (
      <>
        <TreeModeSwitch />
        {editing ? (
          <ActionBar actions={session.actions} label={title} />
        ) : (
          <TreeEditButton />
        )}
      </>
    ),
    lead: (
      <RootPersonButton
        label={t("tree.changeRoot")}
        onChange={showInTree}
        personId={rootId}
      />
    ),
    // Save joins the header while editing: the person then keeps a line.
    stack: true,
    subtitle: editing ? session.status : undefined,
    title,
  };
  // Graph and charts are different pages under one header: the header stays
  // (every `Page` header does), what is below it changes. A chart stays
  // mounted when its person changes, so it can move to the new one.
  return (
    <>
      <PaneSwap key={mode === "graph" ? "graph" : "chart"}>
        <div className="h-full">
          {mode === "graph" ? (
            <GraphPage chrome={chrome} focusId={rootId} />
          ) : (
            <ChartPage chrome={chrome} mode={mode} rootId={rootId} />
          )}
        </div>
      </PaneSwap>
      <TreeLinkDialog />
      <TreeKeys rootId={rootId} />
    </>
  );
};
