import { ahnentafel, ancestorTerm, implexStats } from "@urahn/core";
import { useMemo } from "react";

import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { useTreeEditing } from "../tree/root";
import { computeFanLayout } from "./layout/fan";
import { occurrencesOf, summarizeImplex } from "./layout/implex";
import { ROOT_SOSA, slotGeneration } from "./layout/nav";
import { computePedigreeLayout } from "./layout/pedigree";
import { buildChartLabels } from "./model";
import { generationsIn, MOST_GENERATIONS } from "./reach";
import type { ChartMode } from "./reach";
import { buildFanScene } from "./scene/fan-scene";
import { buildPedigreeScene } from "./scene/pedigree-scene";

interface ChartRequest {
  rootId: string;
  mode: ChartMode;
}

/** Everything the chart modes show, derived from the snapshot. */
export const useChart = ({ rootId, mode }: ChartRequest) => {
  const { t } = useTranslation("fan");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const locale = useLocale();
  const rootName = labels.person(rootId);
  const pedigree = mode === "pedigree";
  // Only while the tree is edited a chart shows where a parent is missing.
  const places = useTreeEditing();

  const { generations, slots } = useMemo(() => {
    const all = ahnentafel(snapshot, rootId, MOST_GENERATIONS);
    const reach = generationsIn(all, places);
    return { generations: reach, slots: all.slice(0, 2 ** (reach + 1)) };
  }, [snapshot, rootId, places]);
  // The labels hold every circle, so the edit mode's empty places do not
  // build them again.
  const chartLabels = useMemo(
    () =>
      buildChartLabels(snapshot, slots, {
        addParent: (name) => t("graph:slot.parentOf", { name }),
        circle: (count) => t("graph:circle.size", { count }),
        description: t("chart.description", {
          count: generations,
          name: rootName,
        }),
        locale,
        repeated: (count) => t("chart.repeated", { count }),
        title: t(pedigree ? "chart.pedigreeTitle" : "chart.fanTitle", {
          name: rootName,
        }),
        unnamed: t("common:unnamedPerson"),
      }),
    [snapshot, slots, generations, pedigree, rootName, locale, t]
  );
  const scene = useMemo(
    () =>
      pedigree
        ? buildPedigreeScene(
            computePedigreeLayout(slots, generations, places),
            chartLabels,
            places
          )
        : buildFanScene(
            computeFanLayout(slots, generations),
            chartLabels,
            places
          ),
    [slots, generations, pedigree, places, chartLabels]
  );
  const implex = useMemo(
    () => ({
      stats: implexStats(snapshot, rootId, generations),
      summary: summarizeImplex(slots),
    }),
    [snapshot, rootId, generations, slots]
  );
  const occurrences = useMemo(() => occurrencesOf(slots), [slots]);

  /**
   * What a slot says beyond its person: its number, what the ancestor is
   * to the root, and where else they appear. `null` for the root and for
   * an empty slot.
   */
  const noteOf = (sosa: number): string | null => {
    const personId = slots[sosa] ?? null;
    if (personId === null || sosa === ROOT_SOSA) {
      return null;
    }
    const sex = snapshot.persons.get(personId)?.sex ?? "U";
    const numbers = occurrences.get(personId) ?? [sosa];
    return [
      `${t("detail.sosa")}\u00A0${sosa}`,
      ancestorTerm(slotGeneration(sosa), sex, locale),
      numbers.length > 1
        ? t("detail.occurrences", {
            count: numbers.length,
            numbers: numbers.join(", "),
          })
        : "",
    ]
      .filter(Boolean)
      .join(" · ");
  };

  return { implex, noteOf, scene };
};
