import type { TFunction } from "i18next";

import type { PaperFit } from "./paper";

/** Whole sheets, folded: their name and the side they stand on. */
const FOLDED_WHOLE = {
  "A0-across": "plan.paper.A0-across",
  "A0-fan": "plan.paper.A0-upright",
  "A0-upright": "plan.paper.A0-upright",
  "A1-across": "plan.paper.A1-across",
  "A1-upright": "plan.paper.A1-upright",
  "A2-across": "plan.paper.A2-across",
  "A2-upright": "plan.paper.A2-upright",
  "A3-across": "plan.paper.A3-across",
  "A3-upright": "plan.paper.A3-upright",
  "A4-across": "plan.paper.A4-across",
  "A4-upright": "plan.paper.A4-upright",
} as const;

const isFoldedWhole = (id: string): id is keyof typeof FOLDED_WHOLE =>
  Object.hasOwn(FOLDED_WHOLE, id);

/** What a paper is called: its format, or the panels a plan is folded into. */
export const paperName = (
  { paper, panels }: PaperFit,
  t: TFunction<"poster">
): string => {
  if (!panels) {
    return t(`paper.${paper.id}`);
  }
  return isFoldedWhole(paper.id)
    ? t(FOLDED_WHOLE[paper.id])
    : t("plan.panels", { columns: panels.columns, rows: panels.rows });
};
