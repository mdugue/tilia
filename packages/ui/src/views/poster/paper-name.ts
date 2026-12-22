import type { TFunction } from "i18next";

import type { PaperFit } from "./paper";

/** Sheets of a home printer, folded: their name and the side they stand on. */
const FOLDED_HOME = {
  "A3-across": "plan.paper.A3-across",
  "A3-upright": "plan.paper.A3-upright",
  "A4-across": "plan.paper.A4-across",
  "A4-upright": "plan.paper.A4-upright",
} as const;

const isFoldedHome = (id: string): id is keyof typeof FOLDED_HOME =>
  Object.hasOwn(FOLDED_HOME, id);

/** What a paper is called: its format, or the panels a plan is folded into. */
export const paperName = (
  { paper, panels }: PaperFit,
  t: TFunction<"poster">
): string => {
  if (!panels) {
    return t(`paper.${paper.id}`);
  }
  return isFoldedHome(paper.id)
    ? t(FOLDED_HOME[paper.id])
    : t("plan.panels", { columns: panels.columns, rows: panels.rows });
};
