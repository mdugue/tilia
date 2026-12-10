import { PaneSwap } from "../../components/morph";
import { Page } from "../../components/page";
import { useIsMobile } from "../../lib/use-media-query";
import type { TreeChrome } from "../tree";
import { LifeCard } from "../tree/life-card";
import { useTreeAhead } from "../tree/root";
import { FloatingViewMenu, withViewMenu } from "../tree/view-menu";
import { ChartCanvas } from "./chart-canvas";
import { effectiveGenerations, useFanSettings } from "./settings";
import type { ChartMode } from "./settings";
import { ChartOptions } from "./toolbar";
import { useChart } from "./use-chart";

interface ChartPageProps {
  chrome: TreeChrome;
  mode: ChartMode;
  rootId: string;
}

/** Ancestor charts: fan chart and compact pedigree. */
export const ChartPage = ({ chrome, mode, rootId }: ChartPageProps) => {
  const isMobile = useIsMobile();
  const storedGenerations = useFanSettings((state) => state.generations);
  const generations = effectiveGenerations(storedGenerations, mode, isMobile);
  const chart = useChart({ generations, mode, rootId });
  // The family graph is one press away: it is laid out by then.
  useTreeAhead(rootId);

  // Pedigree collapse is the exception; it is only shown where it occurs.
  const hasImplex = chart.implex.summary.known > chart.implex.summary.distinct;

  const options = (
    <ChartOptions
      generations={generations}
      implex={hasImplex ? chart.implex : null}
      mode={mode}
    />
  );

  return (
    <Page
      {...chrome}
      actions={withViewMenu(options, chrome.actions, isMobile)}
      variant="flush"
    >
      <div className="absolute inset-0 flex">
        <PaneSwap key={mode}>
          <div className="relative min-w-0 flex-1">
            <ChartCanvas noteOf={chart.noteOf} scene={chart.scene} />
          </div>
        </PaneSwap>
        <FloatingViewMenu>{options}</FloatingViewMenu>
        <LifeCard personId={rootId} />
      </div>
    </Page>
  );
};
