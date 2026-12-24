import { Button } from "@ui-sdk/react/button";
import { UserPlusIcon } from "lucide-react";
import { lazy } from "react";

import { ActionBar } from "../../components/action-bar";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "../../components/empty";
import { EmptyPicture } from "../../components/empty-picture";
import { PaneSwap } from "../../components/morph";
import { Page } from "../../components/page";
import { RootPersonButton } from "../../components/person-picker/root-button";
import { useTranslation } from "../../i18n";
import { isEditableTree } from "../../state/router";
import type { TreeMode } from "../../state/router";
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
const CirclePage = lazy(async () => {
  const module = await import("../circle");
  return { default: module.CirclePage };
});

const MapPage = lazy(async () => {
  const module = await import("../tree-map");
  return { default: module.MapPage };
});

/** Which page a variant is: the charts share one, so they can glide. */
const paneOf = (mode: TreeMode): string =>
  mode === "fan" || mode === "pedigree" ? "chart" : mode;

/** What the variants share: whose tree it is and which variant shows. */
export interface TreeChrome {
  title: string;
  /** While the tree is edited: how many changes wait to be saved. */
  subtitle?: string;
  lead: React.ReactNode;
  actions: React.ReactNode;
  stack: boolean;
}

const TreePane = ({
  chrome,
  mode,
  rootId,
}: {
  chrome: TreeChrome;
  mode: TreeMode;
  rootId: string;
}) => {
  if (mode === "graph") {
    return <GraphPage chrome={chrome} focusId={rootId} />;
  }
  if (mode === "circle") {
    return <CirclePage chrome={chrome} rootId={rootId} />;
  }
  if (mode === "map") {
    return <MapPage chrome={chrome} rootId={rootId} />;
  }
  return <ChartPage chrome={chrome} mode={mode} rootId={rootId} />;
};

/** The tree of one person: family graph, fan chart, pedigree, circle or map. */
export const TreeView = () => {
  const { t } = useTranslation("shell");
  const mode = useTreeMode();
  const rootId = useTreeRootId();
  const editing = useTreeEditing();
  const session = useTreeEditSession();
  if (!rootId) {
    return (
      <Page title={t("nav.tree")}>
        <Empty>
          <EmptyHeader>
            <EmptyPicture motif="tree" />
            <EmptyTitle>{t("tree.empty")}</EmptyTitle>
            <EmptyDescription>{t("tree.emptyHint")}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              data-variant="solid"
              onClick={() => {
                openNewPerson();
              }}
            >
              <UserPlusIcon aria-hidden="true" />
              {t("overview.quickAdd")}
            </Button>
          </EmptyContent>
        </Empty>
      </Page>
    );
  }
  const title = editing ? t("tree.editTitle") : t("nav.tree");
  const chrome: TreeChrome = {
    actions: (
      <>
        <TreeModeSwitch />
        {editing ? <ActionBar actions={session.actions} label={title} /> : null}
        {!editing && isEditableTree(mode) ? <TreeEditButton /> : null}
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
      <PaneSwap key={paneOf(mode)}>
        <div className="h-full">
          <TreePane chrome={chrome} mode={mode} rootId={rootId} />
        </div>
      </PaneSwap>
      <TreeLinkDialog />
      <TreeKeys rootId={rootId} />
    </>
  );
};
