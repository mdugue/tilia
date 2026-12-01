import { Button } from "@ui-sdk/react/button";
import { useEffect, useMemo } from "react";

import { EmptyState, Page } from "../../components/page";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useIsMobile } from "../../lib/use-media-query";
import { useSnapshot } from "../../state/app";
import type { TreeChrome } from "../tree";
import { showInTree } from "../tree/root";
import { buildGraphModel } from "./model/build";
import { GraphCanvas } from "./view/canvas";
import { DetailPanel } from "./view/detail-panel";
import { NO_KEYS, resetExpansion, useGraphView } from "./view/state";
import { ViewMenu } from "./view/toolbar";
import { useGraphLayout } from "./view/use-graph-layout";
import type { LayoutStatus } from "./view/use-graph-layout";

const StatusNote = ({
  status,
  onRetry,
}: {
  status: LayoutStatus;
  onRetry: () => void;
}) => {
  const { t } = useTranslation("graph");
  if (status === "ready") {
    return null;
  }
  if (status === "computing") {
    return (
      <output className="tilia-late border-border bg-elevated text-muted-foreground absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-full border px-3 py-1 text-xs shadow-sm">
        {t("status.computing")}
      </output>
    );
  }
  return (
    <div
      role="alert"
      className="bg-background/80 absolute inset-0 z-20 flex items-center justify-center"
    >
      <EmptyState
        title={t("status.failed")}
        description={t("status.failedHint")}
        action={<Button onClick={onRetry}>{t("status.retry")}</Button>}
      />
    </div>
  );
};

/** The family graph around one person: ancestors, partners, descendants. */
export const GraphPage = ({
  chrome,
  focusId,
}: {
  chrome: TreeChrome;
  focusId: string;
}) => {
  const snapshot = useSnapshot();
  const labels = useLabels();
  const mobile = useIsMobile();
  const up = useGraphView((state) => state.up);
  const down = useGraphView((state) => state.down);
  const expanded = useGraphView((state) => state.expanded);
  const collapsed = useGraphView((state) => state.collapsed);
  const includeSiblings = useGraphView((state) => state.includeSiblings);
  const includePartners = useGraphView((state) => state.includePartners);

  // Opened and closed branches belong to one focus person: for a new one
  // they are left out at once and then forgotten, so the tree is laid out
  // once and not first with the old branches.
  const stale = useGraphView((state) => state.branchesOf !== focusId);
  useEffect(() => {
    if (stale) {
      resetExpansion(focusId);
    }
  }, [stale, focusId]);
  const shownExpanded = stale ? NO_KEYS : expanded;
  const shownCollapsed = stale ? NO_KEYS : collapsed;

  const model = useMemo(
    () =>
      buildGraphModel(snapshot, {
        collapsed: shownCollapsed,
        down,
        expanded: shownExpanded,
        focusId,
        includePartners,
        includeSiblings,
        up,
      }),
    [
      snapshot,
      focusId,
      up,
      down,
      shownExpanded,
      shownCollapsed,
      includeSiblings,
      includePartners,
    ]
  );
  const { graph, status, retry } = useGraphLayout(model);

  return (
    <Page
      {...chrome}
      actions={
        mobile ? (
          chrome.actions
        ) : (
          <>
            <ViewMenu />
            {chrome.actions}
          </>
        )
      }
      variant="flush"
    >
      <div className="absolute inset-0 flex">
        <div className="relative min-w-0 flex-1">
          {graph ? (
            // The layout arrives after the page: the tree fades in, it does not pop.
            <div className="tilia-appear absolute inset-0">
              <GraphCanvas
                graph={graph}
                focusName={labels.person(focusId)}
                onFocusPerson={showInTree}
              />
            </div>
          ) : null}
          {mobile ? (
            // The phone's header has no room for it next to the person.
            <div className="absolute end-3 top-3 z-10">
              <ViewMenu />
            </div>
          ) : null}
          <StatusNote status={status} onRetry={retry} />
        </div>
        <DetailPanel
          model={graph?.model ?? model}
          focusId={focusId}
          onFocusPerson={showInTree}
        />
      </div>
    </Page>
  );
};
