import {
  ahnentafel,
  ancestorTerm,
  ancestralFamilyId,
  implexStats,
} from "@urahn/core";
import { useCallback, useMemo } from "react";

import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { toChildEdge, unionOf } from "../graph/model/build";
import { useTreeEditing } from "../tree/root";
import { occurrencesOf, summarizeImplex } from "./layout/implex";
import { ROOT_SOSA, slotGeneration } from "./layout/nav";
import { buildChartLabels } from "./model";
import type { ChartFamily } from "./picture";
import { generationsIn, MOST_GENERATIONS } from "./reach";
import type { ChartMode } from "./reach";

interface ChartRequest {
  rootId: string;
  mode: ChartMode;
}

/** What the ancestor charts show, derived from the snapshot. */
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
  const implex = useMemo(
    () => ({
      stats: implexStats(snapshot, rootId, generations),
      summary: summarizeImplex(slots),
    }),
    [snapshot, rootId, generations, slots]
  );
  /** The parents' family of each slot whose father or mother is known. */
  const families = useMemo(() => {
    const known = new Map<number, ChartFamily>();
    for (const [sosa, personId] of slots.entries()) {
      const hasParent =
        (slots[sosa * 2] ?? slots[sosa * 2 + 1] ?? null) !== null;
      const familyId =
        personId !== null && hasParent
          ? ancestralFamilyId(snapshot, personId)
          : null;
      const link = snapshot.familiesByChild
        .get(personId ?? "")
        ?.find((child) => child.familyId === familyId);
      if (familyId !== null && link) {
        known.set(sosa, {
          line: toChildEdge(snapshot, link),
          union: unionOf(snapshot, familyId),
        });
      }
    }
    return known;
  }, [slots, snapshot]);
  const occurrences = useMemo(() => occurrencesOf(slots), [slots]);

  /**
   * What a slot says beyond its person: its number, what the ancestor is
   * to the root, and where else they appear. `null` for the root and for
   * an empty slot.
   */
  const noteOf = useCallback(
    (sosa: number): string | null => {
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
    },
    [locale, occurrences, slots, snapshot, t]
  );

  return {
    families,
    generations,
    implex,
    labels: chartLabels,
    noteOf,
    places,
    slots,
  };
};
