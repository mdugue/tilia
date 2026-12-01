import { Button } from "@ui-sdk/react/button";
import { ReactFlowProvider } from "@xyflow/react";
import { useEffect, useMemo, useRef } from "react";

import { EmptyState, Page } from "../../components/page";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import type { TreeChrome } from "../tree";
import { showInTree } from "../tree/root";
import { buildGraphModel } from "./model/build";
import { GraphCanvas } from "./view/canvas";
import { DetailPanel } from "./view/detail-panel";
import { resetExpansion, useGraphView } from "./view/state";
import { GraphToolbar } from "./view/toolbar";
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
      <output className="border-border bg-elevated text-muted-foreground absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-full border px-3 py-1 text-xs shadow-sm">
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

const GraphWorkspace = ({
  chrome,
  focusId,
}: {
  chrome: TreeChrome;
  focusId: string;
}) => {
  const snapshot = useSnapshot();
  const labels = useLabels();
  const up = useGraphView((state) => state.up);
  const down = useGraphView((state) => state.down);
  const expanded = useGraphView((state) => state.expanded);
  const collapsed = useGraphView((state) => state.collapsed);
  const includeSiblings = useGraphView((state) => state.includeSiblings);
  const includePartners = useGraphView((state) => state.includePartners);

  // Opened and closed branches belong to one focus person.
  const shownFocusId = useRef(focusId);
  useEffect(() => {
    if (shownFocusId.current !== focusId) {
      shownFocusId.current = focusId;
      resetExpansion();
    }
  }, [focusId]);

  const model = useMemo(
    () =>
      buildGraphModel(snapshot, {
        collapsed,
        down,
        expanded,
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
      expanded,
      collapsed,
      includeSiblings,
      includePartners,
    ]
  );
  const { graph, status, retry } = useGraphLayout(model);

  return (
    <Page
      actions={chrome.actions}
      lead={chrome.lead}
      title={chrome.title}
      toolbar={<GraphToolbar />}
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

/** The family graph around one person: ancestors, partners, descendants. */
export const GraphPage = (props: { chrome: TreeChrome; focusId: string }) => (
  <ReactFlowProvider>
    <GraphWorkspace {...props} />
  </ReactFlowProvider>
);
