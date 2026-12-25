import { useMemo } from "react";

import { PaneSwap } from "../../components/morph";
import { Page } from "../../components/page";
import { TermHint } from "../../components/term-hint";
import { useTranslation } from "../../i18n";
import type { LensChrome } from "../family/chrome";
import { PictureTop } from "../family/picture-top";
import { LifeCard } from "../tree/life-card";
import { useTreeAhead } from "../tree/root";
import { useViewMenu } from "../tree/view-menu";
import { ChartCanvas } from "./chart-canvas";
import { ImplexLegend } from "./implex-legend";
import type { ChartMode } from "./reach";
import { useChart } from "./use-chart";

interface ChartPageProps {
  chrome: LensChrome;
  mode: ChartMode;
  rootId: string;
}

/**
 * Ancestor charts: fan chart and compact pedigree, with every ancestor who is
 * known. What is too small to be read is a field in the colour of its
 * surname; closer there are names, and closer still faces and whole names.
 */
export const ChartPage = ({ chrome, mode, rootId }: ChartPageProps) => {
  const { t } = useTranslation("fan");
  const chart = useChart({ mode, rootId });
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
    hasImplex ? (
      <>
        <div className="flex items-center text-sm font-medium">
          {t("implex.title")}
          <TermHint term="ahnenschwund" />
        </div>
        <ImplexLegend
          stats={chart.implex.stats}
          summary={chart.implex.summary}
        />
      </>
    ) : null,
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
