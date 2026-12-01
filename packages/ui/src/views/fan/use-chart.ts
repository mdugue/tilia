import { ahnentafel, implexStats } from "@tilia/core";
import { useMemo } from "react";

import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import type { Selection } from "./detail-card";
import {
  computeFanLayout,
  computePedigreeLayout,
  occurrencesOf,
  summarizeImplex,
} from "./layout";
import { buildAhnentafelRows, buildChartLabels } from "./model";
import { buildFanScene } from "./scene/fan-scene";
import { buildPedigreeScene } from "./scene/pedigree-scene";
import type { ChartMode } from "./settings";

/** The fan opens two thirds of a circle: wide rings, room for the root. */
const FAN_OPENING = 240;

interface ChartRequest {
  rootId: string;
  generations: number;
  mode: ChartMode;
}

/** Everything the chart modes show, derived from the snapshot. */
export const useChart = ({ rootId, generations, mode }: ChartRequest) => {
  const { t } = useTranslation("fan");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const locale = useLocale();
  const rootName = labels.person(rootId);
  const pedigree = mode === "pedigree";

  const slots = useMemo(
    () => ahnentafel(snapshot, rootId, generations),
    [snapshot, rootId, generations]
  );
  const scene = useMemo(() => {
    const chartLabels = buildChartLabels(snapshot, slots, {
      addParent: t("chart.addParent"),
      description: t("chart.description", {
        count: generations,
        name: rootName,
      }),
      locale,
      repeated: (count) => t("chart.repeated", { count }),
      title: t(pedigree ? "chart.pedigreeTitle" : "chart.fanTitle", {
        name: rootName,
      }),
      unnamed: t("common:unnamed"),
    });
    return pedigree
      ? buildPedigreeScene(
          computePedigreeLayout(slots, { generations }),
          chartLabels
        )
      : buildFanScene(
          computeFanLayout(slots, {
            generations,
            openingAngle: FAN_OPENING,
          }),
          chartLabels
        );
  }, [snapshot, slots, generations, pedigree, rootName, locale, t]);
  const implex = useMemo(
    () => ({
      stats: implexStats(snapshot, rootId, generations),
      summary: summarizeImplex(slots),
    }),
    [snapshot, rootId, generations, slots]
  );
  const rows = useMemo(() => buildAhnentafelRows(slots), [slots]);
  const occurrences = useMemo(() => occurrencesOf(slots), [slots]);

  const selectionAt = (sosa: number | null): Selection | null => {
    const personId = sosa === null ? null : (slots[sosa] ?? null);
    if (sosa === null || personId === null) {
      return null;
    }
    return { occurrences: occurrences.get(personId) ?? [sosa], personId, sosa };
  };

  return { implex, rootName, rows, scene, selectionAt };
};
