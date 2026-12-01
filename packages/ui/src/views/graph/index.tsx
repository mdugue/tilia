import { Button } from "@ui-sdk/react/button";
import { InfoIcon } from "lucide-react";
import { useEffect, useMemo } from "react";

import { EmptyState, Page } from "../../components/page";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useIsMobile } from "../../lib/use-media-query";
import { useSnapshot } from "../../state/app";
import type { TreeChrome } from "../tree";
import { buildGraphModel } from "./model/build";
import { GraphCanvas } from "./view/canvas";
import { SidePanel } from "./view/side-panel";
import {
  GENERATIONS,
  NO_KEYS,
  resetExpansion,
  setDetailsOpen,
  useGraphView,
} from "./view/state";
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
  const { t } = useTranslation("graph");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const mobile = useIsMobile();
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
        down: GENERATIONS.down,
        expanded: shownExpanded,
        focusId,
        includePartners,
        includeSiblings,
        up: GENERATIONS.up,
      }),
    [
      snapshot,
      focusId,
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
              <GraphCanvas graph={graph} focusName={labels.person(focusId)} />
            </div>
          ) : null}
          {mobile ? (
            // The phone's header has no room for it next to the person.
            <div className="absolute end-3 top-3 z-10 flex gap-2">
              <Button
                aria-label={t("panel.title")}
                className="bg-elevated border-border min-h-11 min-w-11 border"
                onClick={() => {
                  setDetailsOpen(true);
                }}
              >
                <InfoIcon aria-hidden="true" />
              </Button>
              <ViewMenu />
            </div>
          ) : null}
          <StatusNote status={status} onRetry={retry} />
        </div>
        <SidePanel focusId={focusId} />
      </div>
    </Page>
  );
};
