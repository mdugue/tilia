import { useMemo } from "react";

import { PaneSwap } from "../../components/morph";
import { Page } from "../../components/page";
import { useIsMobile } from "../../lib/use-media-query";
import { useRoute } from "../../state/router";
import type { LensChrome } from "../family/chrome";
import { PictureTop } from "../family/picture-top";
import { LifeCard } from "../tree/life-card";
import { useTreeAhead } from "../tree/root";
import { useViewMenu } from "../tree/view-menu";
import { ChartCanvas } from "./chart-canvas";
import { effectiveGenerations, useFanSettings } from "./settings";
import type { ChartMode } from "./settings";
import { ChartOptions } from "./toolbar";
import { useChart } from "./use-chart";

interface ChartPageProps {
  chrome: LensChrome;
  mode: ChartMode;
  rootId: string;
}

/** Ancestor charts: fan chart and compact pedigree. */
export const ChartPage = ({ chrome, mode, rootId }: ChartPageProps) => {
  const isMobile = useIsMobile();
  const route = useRoute();
  const storedGenerations = useFanSettings((state) => state.generations);
  // The address first, then the viewer's setting.
  const asked =
    (route.view === "family" ? route.generations : undefined) ??
    storedGenerations;
  const generations = effectiveGenerations(asked, mode, isMobile);
  const chart = useChart({ generations, mode, rootId });
  const { nodes } = chart.scene;
  const shown = useMemo(
    () => new Set(nodes.flatMap(({ personId }) => personId ?? [])),
    [nodes]
  );
  // The family graph is one press away: it is laid out by then.
  useTreeAhead(rootId);

  // Pedigree collapse is the exception; it is only shown where it occurs.
  const hasImplex = chart.implex.summary.known > chart.implex.summary.distinct;

  const viewMenu = useViewMenu(
    <ChartOptions
      generations={generations}
      implex={hasImplex ? chart.implex : null}
      mode={mode}
    />,
    chrome.actions
  );

  return (
    <Page {...chrome} actions={viewMenu.actions} variant="flush">
      <div className="absolute inset-0 flex">
        <PaneSwap key={mode}>
          <div className="relative min-w-0 flex-1">
            <ChartCanvas noteOf={chart.noteOf} scene={chart.scene} />
          </div>
        </PaneSwap>
        <PictureTop shown={shown} />
        {viewMenu.floating}
        <LifeCard personId={rootId} />
      </div>
    </Page>
  );
};
