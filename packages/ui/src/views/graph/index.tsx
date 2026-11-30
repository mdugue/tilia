import { Button } from "@ui-sdk/react/button";
import { ReactFlowProvider } from "@xyflow/react";
import { NetworkIcon, UserPlusIcon } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";

import { EmptyState, Page } from "../../components/page";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { setFocusPerson, useApp, useSnapshot } from "../../state/app";
import { navigate, useRoute } from "../../state/router";
import { openNewPerson } from "../../state/ui";
import { buildGraphModel } from "./model/build";
import { GraphCanvas } from "./view/canvas";
import { DetailPanel } from "./view/detail-panel";
import { markRouteApplied, resetExpansion, useGraphView } from "./view/state";
import { GraphToolbar } from "./view/toolbar";
import { useGraphLayout } from "./view/use-graph-layout";
import type { LayoutStatus } from "./view/use-graph-layout";

/** Re-centres the graph; the route keeps the focus person shareable. */
const focusOn = (personId: string): void => {
  setFocusPerson(personId);
  navigate({ id: personId, view: "graph" });
};

/**
 * A route id is applied once, when it appears, and becomes the app-wide
 * focus person; after that the app-wide focus person leads again, so other
 * parts of the app can still change it while this route stays open.
 */
const useFocusId = (): string | null => {
  const snapshot = useSnapshot();
  const route = useRoute();
  const stored = useApp((state) => state.focusPersonId);
  const routeId = route.view === "graph" ? route.id : undefined;
  const fromRoute = routeId && snapshot.persons.has(routeId) ? routeId : null;
  const appliedRouteId = useGraphView((state) => state.appliedRouteId);
  useEffect(() => {
    if (fromRoute !== appliedRouteId) {
      if (fromRoute) {
        setFocusPerson(fromRoute);
      }
      markRouteApplied(fromRoute);
    }
  }, [fromRoute, appliedRouteId]);
  // Forget it when the view closes, so the same link applies again later.
  useEffect(
    () => () => {
      markRouteApplied(null);
    },
    []
  );
  if (fromRoute && fromRoute !== appliedRouteId) {
    return fromRoute;
  }
  if (stored && snapshot.persons.has(stored)) {
    return stored;
  }
  const [first] = snapshot.persons.keys();
  return first ?? null;
};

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

const GraphPage = ({ focusId }: { focusId: string }) => {
  const { t } = useTranslation("graph");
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
      title={t("title")}
      toolbar={<GraphToolbar focusId={focusId} />}
      variant="flush"
    >
      <div className="absolute inset-0 flex">
        <div className="relative min-w-0 flex-1">
          {graph ? (
            <GraphCanvas
              graph={graph}
              focusName={labels.person(focusId)}
              onFocusPerson={focusOn}
            />
          ) : null}
          <StatusNote status={status} onRetry={retry} />
        </div>
        <DetailPanel
          model={graph?.model ?? model}
          focusId={focusId}
          onFocusPerson={focusOn}
        />
      </div>
    </Page>
  );
};

export const GraphView = () => {
  const { t } = useTranslation("graph");
  const focusId = useFocusId();
  if (!focusId) {
    return (
      <Page title={t("title")}>
        <EmptyState
          icon={<NetworkIcon />}
          title={t("empty.title")}
          description={t("empty.description")}
          action={
            <Button
              data-variant="solid"
              onClick={() => {
                openNewPerson();
              }}
            >
              <UserPlusIcon aria-hidden="true" />
              {t("empty.action")}
            </Button>
          }
        />
      </Page>
    );
  }
  return (
    <ReactFlowProvider>
      <GraphPage focusId={focusId} />
    </ReactFlowProvider>
  );
};
