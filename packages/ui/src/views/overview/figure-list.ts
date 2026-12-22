import { META_KEYS, treeFigures } from "@urahn/core";
import type { TreeFigures, TreeSnapshot } from "@urahn/core";
import { useMemo } from "react";

import type { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";

/** The word for a generation of ancestors, counted from the parents. */
const GENERATION_WORDS: Record<number, string> = {
  1: "parents",
  2: "grandparents",
  3: "greatGrandparents",
  4: "greatGreatGrandparents",
};

type ShellT = ReturnType<typeof useTranslation<"shell">>["t"];

/** How far the ancestors are known, named by the generation it stops at. */
export const ancestorsLabel = (t: ShellT, generation: number): string =>
  t(`overview.figures.ancestors.${GENERATION_WORDS[generation] ?? "deeper"}`, {
    generation,
  });

/** A figure about a living person, with the year their sources end. */
export const withRecorded = (
  t: ShellT,
  label: string,
  entry: { recordedYear?: number }
): string =>
  entry.recordedYear === undefined
    ? label
    : `${label} ${t("overview.figures.asOf", { year: entry.recordedYear })}`;

/** The home person, while they are still in the tree. */
export const homeIdOf = (snapshot: TreeSnapshot): string | null => {
  const id = snapshot.meta.get(META_KEYS.homePersonId);
  return id && snapshot.persons.has(id) ? id : null;
};

/** Everything the tree lets count, worked out once per tree. */
export const useTreeFigures = (homeId: string | null): TreeFigures => {
  const snapshot = useSnapshot();
  return useMemo(() => treeFigures(snapshot, homeId), [snapshot, homeId]);
};
