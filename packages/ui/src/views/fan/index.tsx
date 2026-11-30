import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
} from "@ui-sdk/react/drawer";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import { toast } from "@ui-sdk/react/toast";
import { LayersIcon } from "lucide-react";
import { useState } from "react";

import { PaneSwap } from "../../components/morph";
import { Page, Section } from "../../components/page";
import { useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { useIsMobile } from "../../lib/use-media-query";
import { usePlatform } from "../../state/app";
import { openNewPerson } from "../../state/ui";
import type { TreeChrome } from "../tree";
import { TREE_HEADER } from "../tree/root";
import { AhnentafelList } from "./ahnentafel-list";
import { ChartCanvas } from "./chart-canvas";
import { DetailCard } from "./detail-card";
import type { Selection } from "./detail-card";
import { exportChartSvg } from "./export";
import { ImplexLegend } from "./implex-legend";
import type { SceneNode } from "./scene/types";
import { effectiveGenerations, useFanSettings } from "./settings";
import type { ChartMode } from "./settings";
import { chartFileName } from "./svg/file-name";
import { FanToolbar } from "./toolbar";
import { useChart } from "./use-chart";
import { ZoomPane } from "./zoom-pane";

interface DetailDrawerProps {
  rootId: string;
  selection: Selection | null;
  onClose: () => void;
}

const DetailDrawer = ({ rootId, selection, onClose }: DetailDrawerProps) => {
  const { t } = useTranslation("fan");
  return (
    <Drawer
      onOpenChange={(open: boolean) => {
        if (!open) {
          onClose();
        }
      }}
      open={selection !== null}
    >
      <DrawerBackdrop className="bg-black/30" />
      <DrawerContent>
        <DrawerTitle className="sr-only">{t("detail.title")}</DrawerTitle>
        {selection ? (
          <DetailCard rootId={rootId} selection={selection} />
        ) : null}
        <DrawerClose>{t("common:actions.close")}</DrawerClose>
      </DrawerContent>
    </Drawer>
  );
};

interface ChartPageProps {
  chrome: TreeChrome;
  mode: ChartMode;
  rootId: string;
}

/** Ancestor charts: fan chart, compact pedigree and numbered Ahnentafel. */
export const ChartPage = ({ chrome, mode, rootId }: ChartPageProps) => {
  const { t } = useTranslation("fan");
  const isMobile = useIsMobile();
  const platform = usePlatform();
  const openingAngle = useFanSettings((state) => state.openingAngle);
  const storedGenerations = useFanSettings((state) => state.generations);
  const generations = effectiveGenerations(storedGenerations, mode, isMobile);
  const [selectedSosa, setSelectedSosa] = useState<number | null>(null);
  const chart = useChart({ generations, mode, openingAngle, rootId });
  const selection = chart.selectionAt(selectedSosa);

  const handleActivate = (node: SceneNode) => {
    if (node.personId !== null) {
      setSelectedSosa(node.sosa);
    } else if (node.childId !== null) {
      openNewPerson({ childId: node.childId, kind: "parent-of" });
    }
  };
  const handleExport = () => {
    void run(async () => {
      const saved = await exportChartSvg({
        fileName: chartFileName(chart.scene.kind, chart.rootName),
        platform,
        printLight: useFanSettings.getState().printLight,
        scene: chart.scene,
      });
      if (saved) {
        toast.success(t("export.done"));
      }
    });
  };
  const legend = (
    <ImplexLegend stats={chart.implex.stats} summary={chart.implex.summary} />
  );

  return (
    <Page
      actions={chrome.actions}
      headerName={TREE_HEADER}
      lead={chrome.lead}
      title={chrome.title}
      toolbar={
        <FanToolbar
          generations={generations}
          mode={mode}
          onExport={handleExport}
        >
          {isMobile ? (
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
            {mode === "list" ? (
              <AhnentafelList
                onSelect={(row) => {
                  setSelectedSosa(row.sosa);
                }}
                rows={chart.rows}
                selectedSosa={selectedSosa}
              />
            ) : (
              <ZoomPane key={mode}>
                <ChartCanvas
                  onActivate={handleActivate}
                  scene={chart.scene}
                  selectedSosa={selectedSosa}
                />
              </ZoomPane>
            )}
          </div>
        </PaneSwap>
        {isMobile ? null : (
          <aside className="border-border bg-surface tilia-scroll flex w-72 shrink-0 flex-col gap-6 border-s p-4">
            <Section title={t("detail.title")}>
              {selection ? (
                <DetailCard rootId={rootId} selection={selection} />
              ) : (
                <p className="text-muted-foreground text-sm">
                  {t("detail.empty")}
                </p>
              )}
            </Section>
            <Section title={t("implex.title")}>{legend}</Section>
          </aside>
        )}
      </div>
      {isMobile ? (
        <DetailDrawer
          onClose={() => {
            setSelectedSosa(null);
          }}
          rootId={rootId}
          selection={selection}
        />
      ) : null}
    </Page>
  );
};
