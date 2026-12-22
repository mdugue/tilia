import type { TreeSnapshot } from "@urahn/core";
import { useDeferredValue, useMemo } from "react";

import { useTranslation } from "../../i18n";
import type { ArtWords } from "./art-words";
import { chooseFold, namesOnCreases } from "./fold";
import type { FoldFit, FoldForm, TextMeasure } from "./fold";
import type { FoldBack, RegisterLine } from "./fold-back";
import { onFoldedSheet } from "./fold-dodge";
import { layoutPoster } from "./layout";
import type { PosterLayout, PosterOptions, TreeForm } from "./layout";
import type { PosterLook } from "./look";
import type { useRegister } from "./register-page";

/** The forms tried for a sheet, the one drawn where they do as well first. */
const TRIED: readonly TreeForm[] = ["staggered", "classic", "sideways"];

/** The look a plan is laid out with: its own form in place of the poster's. */
export const usePlanLook = (look: PosterLook, plan: boolean): PosterLook =>
  useMemo(
    () =>
      plan
        ? {
            ...look,
            treeForm:
              look.foldForm === "auto"
                ? (TRIED[0] ?? look.treeForm)
                : look.foldForm,
          }
        : look,
    [look, plan]
  );

export interface Plan {
  fits: FoldFit[];
  recommended: FoldFit | undefined;
  ready: { fit: FoldFit; layout: PosterLayout } | null;
  /** How many names still lie on a crease. */
  crossed: number;
}

const NO_PLAN: Plan = {
  crossed: 0,
  fits: [],
  ready: null,
  recommended: undefined,
};

/**
 * A tree as a plan to fold: the sheet that suits it (`chooseFold`) or the
 * one chosen, and the drawing on it with its names off the creases. `layout`
 * is the first form as the page has it; `null` where no plan is made.
 */
export const usePlan = (
  layout: PosterLayout | null,
  options: PosterOptions | null,
  snapshot: TreeSnapshot,
  look: PosterLook,
  paperId: string,
  text: TextMeasure
): Plan => {
  const calm = useDeferredValue(options);
  const { foldForm, foldText, sheet } = look;
  const { measure, nameStyle, words } = text;
  const forms = useMemo((): FoldForm[] => {
    if (!(layout && calm)) {
      return [];
    }
    const first = { form: calm.treeForm, layout };
    // Everyone is laid out by the worker, and only there.
    if (foldForm !== "auto" || calm.part === "everyone") {
      return [first];
    }
    return [
      first,
      ...TRIED.filter((form) => form !== calm.treeForm).map((form) => ({
        form,
        layout: layoutPoster(snapshot, { ...calm, treeForm: form }),
      })),
    ];
  }, [layout, calm, snapshot, foldForm]);
  const choice = useMemo(
    () => (forms.length > 0 ? chooseFold(forms, foldText, sheet) : null),
    [forms, foldText, sheet]
  );
  return useMemo(() => {
    const fit =
      choice?.fits.find(({ paper }) => paper.id === paperId) ?? choice?.best;
    const drawn = forms.find(({ form }) => form === fit?.form)?.layout;
    if (!(choice && fit && drawn)) {
      return NO_PLAN;
    }
    const measured = { measure, nameStyle, words };
    const placed = onFoldedSheet(drawn, fit, measured);
    return {
      crossed: namesOnCreases(placed, fit, measured),
      fits: choice.fits,
      ready: { fit, layout: placed },
      recommended: choice.best,
    };
  }, [choice, forms, paperId, measure, nameStyle, words]);
};

/** What a plan's back carries, as chosen; `null` where it stays blank. */
export const usePlanBack = (
  letters: ReturnType<typeof useRegister>,
  plan: boolean,
  { foldCover, foldRegister }: PosterLook
): FoldBack | null => {
  const { t } = useTranslation("poster");
  return useMemo(() => {
    if (!(plan && (foldCover || foldRegister))) {
      return null;
    }
    const lines = letters.flatMap(({ letter, lines: under }) =>
      under.map(({ name, squares, years }, index): RegisterLine => ({
        letter: index === 0 ? letter : null,
        name,
        squares,
        years,
      }))
    );
    return {
      cover: foldCover,
      register: foldRegister
        ? { heading: t("register.title"), howTo: t("plan.howTo"), lines }
        : null,
    };
  }, [letters, plan, foldCover, foldRegister, t]);
};

/** The words and widths a plan's names are measured with. */
export const useTextMeasure = (
  measure: TextMeasure["measure"],
  words: ArtWords,
  nameStyle: TextMeasure["nameStyle"]
): TextMeasure =>
  useMemo(() => ({ measure, nameStyle, words }), [measure, nameStyle, words]);
