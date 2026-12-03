import { Button } from "@ui-sdk/react/button";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import { InfoIcon, LayersIcon } from "lucide-react";
import { useState } from "react";

import { PaneSwap } from "../../components/morph";
import { Page, Section } from "../../components/page";
import { useTranslation } from "../../i18n";
import { useIsMobile } from "../../lib/use-media-query";
import type { TreeChrome } from "../tree";
import { useTreeAhead } from "../tree/root";
import { PersonPanel, TreeDetails } from "../tree/side-panel";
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
  // Phone: the root person whose details sheet is up; another person's
  // chart starts without it.
  const [detailsOf, setDetailsOf] = useState<string | null>(null);
  if (detailsOf !== null && detailsOf !== rootId) {
    // Put away for good: it does not come back with that person's chart.
    setDetailsOf(null);
  }
  const chart = useChart({ generations, mode, rootId });
  // The family graph is one press away: it is laid out by then.
  useTreeAhead(rootId);

  // Pedigree collapse is the exception; it is only shown where it occurs.
  const hasImplex = chart.implex.summary.known > chart.implex.summary.distinct;
  const legend = (
    <ImplexLegend stats={chart.implex.stats} summary={chart.implex.summary} />
  );

  return (
    <Page
      {...chrome}
      toolbar={
        <FanToolbar generations={generations} mode={mode}>
          {isMobile ? (
            <Button
              aria-label={t("graph:panel.title")}
              onClick={() => {
                setDetailsOf(rootId);
              }}
            >
              <InfoIcon aria-hidden="true" />
            </Button>
          ) : null}
          {isMobile && hasImplex ? (
            <Popover>
              <PopoverTrigger aria-label={t("implex.title")}>
                <LayersIcon aria-hidden="true" />
              </PopoverTrigger>
              <PopoverContent>
                <PopoverTitle>{t("implex.title")}</PopoverTitle>
                {legend}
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
        <TreeDetails
          onClose={() => {
            setDetailsOf(null);
          }}
          open={detailsOf === rootId}
        >
          <PersonPanel personId={rootId} />
          {hasImplex && !isMobile ? (
            <Section title={t("implex.title")}>{legend}</Section>
          ) : null}
        </TreeDetails>
      </div>
    </Page>
  );
};
