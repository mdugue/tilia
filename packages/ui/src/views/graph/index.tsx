import { Button } from "@ui-sdk/react/button";
import { useEffect, useMemo } from "react";

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "../../components/empty";
import { Page } from "../../components/page";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import type { LensChrome } from "../family/chrome";
import { PictureTop } from "../family/picture-top";
import { useTreeEditing } from "../tree/root";
import { useViewMenu } from "../tree/view-menu";
import { graphModelOf } from "./model/remember";
import { GraphCanvas } from "./view/canvas";
import { GraphLifeCard } from "./view/graph-life-card";
import { graphOptions, startTree, useGraphLook } from "./view/state";
import { ViewOptions } from "./view/toolbar";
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
      <output className="urahn-late border-border bg-elevated text-muted-foreground absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-full border px-3 py-1 text-xs shadow-sm">
        {t("status.computing")}
      </output>
    );
  }
  return (
    <div
      role="alert"
      className="bg-background/80 absolute inset-0 z-20 flex items-center justify-center"
    >
      <Empty>
        <EmptyHeader>
          <EmptyTitle>{t("status.failed")}</EmptyTitle>
          <EmptyDescription>{t("status.failedHint")}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={onRetry}>{t("status.retry")}</Button>
        </EmptyContent>
      </Empty>
    </div>
  );
};

/** The family graph around one person: ancestors, partners, descendants. */
export const GraphPage = ({
  chrome,
  focusId,
}: {
  chrome: LensChrome;
  focusId: string;
}) => {
  const snapshot = useSnapshot();
  const labels = useLabels();
  const { expanded, includeSiblings, includePartners } = useGraphLook();
  const editing = useTreeEditing();
  const { locale } = labels;
  useEffect(() => {
    startTree(focusId);
  }, [focusId]);

  const model = useMemo(
    () =>
      graphModelOf(
        snapshot,
        graphOptions(
          focusId,
          { expanded, includePartners, includeSiblings },
          editing,
          locale
        )
      ),
    [
      snapshot,
      focusId,
      expanded,
      includeSiblings,
      includePartners,
      editing,
      locale,
    ]
  );
  const shown = useMemo(
    () => new Set(model.persons.map(({ personId }) => personId)),
    [model]
  );
  const { graph, status, retry, late } = useGraphLayout(model);
  const viewMenu = useViewMenu(<ViewOptions />, chrome.actions);

  return (
    <Page {...chrome} actions={viewMenu.actions} variant="flush">
      <div className="absolute inset-0 flex">
        <div className="relative min-w-0 flex-1">
          {graph ? (
            // A layout that arrives after the page fades in, it does not pop.
            // One that is known stands there with the page (ADR 009).
            <div className={`absolute inset-0 ${late ? "urahn-appear" : ""}`}>
              <GraphCanvas graph={graph} focusName={labels.person(focusId)} />
            </div>
          ) : null}
          <PictureTop reach shown={shown} />
          {viewMenu.floating}
          <StatusNote status={status} onRetry={retry} />
          <GraphLifeCard focusId={focusId} />
        </div>
      </div>
    </Page>
  );
};
