import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import { LayersIcon } from "lucide-react";

import { PaneSwap } from "../../components/morph";
import { Page } from "../../components/page";
import { TermHint } from "../../components/term-hint";
import { useTranslation } from "../../i18n";
import { useIsMobile } from "../../lib/use-media-query";
import type { TreeChrome } from "../tree";
import { LifeCard } from "../tree/life-card";
import { useTreeAhead } from "../tree/root";
import { ChartCanvas } from "./chart-canvas";
import { ImplexLegend } from "./implex-legend";
import { effectiveGenerations, useFanSettings } from "./settings";
import type { ChartMode } from "./settings";
import { FanToolbar } from "./toolbar";
import { useChart } from "./use-chart";

interface ChartPageProps {
  chrome: TreeChrome;
  mode: ChartMode;
  rootId: string;
}

/** Ancestor charts: fan chart and compact pedigree. */
export const ChartPage = ({ chrome, mode, rootId }: ChartPageProps) => {
  const { t } = useTranslation("fan");
  const isMobile = useIsMobile();
  const storedGenerations = useFanSettings((state) => state.generations);
  const generations = effectiveGenerations(storedGenerations, mode, isMobile);
  const chart = useChart({ generations, mode, rootId });
  // The family graph is one press away: it is laid out by then.
  useTreeAhead(rootId);

  // Pedigree collapse is the exception; it is only shown where it occurs.
  const hasImplex = chart.implex.summary.known > chart.implex.summary.distinct;

  return (
    <Page
      {...chrome}
      toolbar={
        <FanToolbar generations={generations} mode={mode}>
          {hasImplex ? (
            <Popover>
              <PopoverTrigger aria-label={t("implex.title")}>
                <LayersIcon aria-hidden="true" />
              </PopoverTrigger>
              <PopoverContent>
                <div className="flex items-center">
                  <PopoverTitle>{t("implex.title")}</PopoverTitle>
                  <TermHint term="ahnenschwund" />
                </div>
                <ImplexLegend
                  stats={chart.implex.stats}
                  summary={chart.implex.summary}
                />
              </PopoverContent>
            </Popover>
          ) : null}
        </FanToolbar>
      }
      variant="flush"
    >
      <div className="absolute inset-0 flex">
        <PaneSwap key={mode}>
          <div className="relative min-w-0 flex-1">
            <ChartCanvas noteOf={chart.noteOf} scene={chart.scene} />
          </div>
        </PaneSwap>
        <LifeCard personId={rootId} />
      </div>
    </Page>
  );
};
