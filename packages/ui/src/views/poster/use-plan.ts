import { primaryName } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { useDeferredValue, useMemo } from "react";

import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import type { ArtWords } from "./art-words";
import { gapsOf, livesOf, nearestFirst } from "./back-content";
import type { BackWords } from "./back-content";
import { countsOf, placeBack } from "./back-parts";
import type { BackCounts, FoldBack, RegisterLine } from "./back-parts";
import { chooseFold, namesOnCreases } from "./fold";
import type { FoldFit, FoldForm, TextMeasure } from "./fold";
import { onFoldedSheet } from "./fold-dodge";
import { timelineOnFold } from "./fold-rows";
import { layoutPoster } from "./layout";
import type { PosterLayout, PosterOptions, TreeForm } from "./layout";
import { sideOf } from "./look";
import type { PosterLook } from "./look";
import type { Letter } from "./register-page";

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
  /** How many names still lie on a crease; `null` where they are bent around rings, and some always do. */
  crossed: number | null;
}

const NO_PLAN: Plan = {
  crossed: 0,
  fits: [],
  ready: null,
  recommended: undefined,
};

/**
 * A poster as a plan to fold: the sheet that suits it (`chooseFold`) or the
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
  const side = calm ? sideOf(calm.kind, sheet) : sheet;
  const forms = useMemo((): FoldForm[] => {
    if (!(layout && calm)) {
      return [];
    }
    const first = { form: calm.treeForm, layout };
    // Everyone is laid out by the worker, and only there.
    if (
      calm.kind !== "tree" ||
      foldForm !== "auto" ||
      calm.part === "everyone"
    ) {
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
    () => (forms.length > 0 ? chooseFold(forms, foldText, side) : null),
    [forms, foldText, side]
  );
  return useMemo(() => {
    const fit =
      choice?.fits.find(({ paper }) => paper.id === paperId) ?? choice?.best;
    const drawn = forms.find(({ form }) => form === fit?.form)?.layout;
    if (!(choice && fit && drawn)) {
      return NO_PLAN;
    }
    const { fits, best: recommended } = choice;
    if (drawn.boxes.length === 0) {
      const { crossed, layout: placed } = timelineOnFold(drawn, fit, measure);
      return {
        crossed: drawn.timeline ? crossed : null,
        fits,
        ready: { fit, layout: placed },
        recommended,
      };
    }
    const measured = { measure, nameStyle, words };
    const placed = onFoldedSheet(drawn, fit, measured);
    return {
      crossed: namesOnCreases(placed, fit, measured),
      fits,
      ready: { fit, layout: placed },
      recommended,
    };
  }, [choice, forms, paperId, measure, nameStyle, words]);
};

/** The words of the back's parts, in the page's language. */
const useBackWords = (nameStyle: TextMeasure["nameStyle"]): BackWords => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  return useMemo(
    () => ({
      children: (count) => t("plan.lives.children", { count }),
      event: labels.event,
      father: t("plan.gaps.father"),
      mother: t("plan.gaps.mother"),
      name: (personId) => labels.person(personId, nameStyle),
      parent: t("plan.gaps.parent"),
      when: ({ dateValue, placeId }) =>
        [labels.date(dateValue, "short"), labels.place(placeId, 1)]
          .filter(Boolean)
          .join(", "),
    }),
    [t, labels, nameStyle]
  );
};

/** A letter with the marks that belong to it. */
const FIRST_LETTER = /\p{L}\p{M}*/u;

const NO_COUNTS: BackCounts = {
  gaps: null,
  leftOut: 0,
  lives: null,
  notes: null,
};

/** What a plan's back carries, as chosen, and how much of it finds room; `null` where it stays blank. */
export const usePlanBack = (
  letters: readonly Letter[],
  fit: FoldFit | undefined,
  rootId: string,
  look: PosterLook,
  { measure, nameStyle }: TextMeasure
): { back: FoldBack | null; counts: BackCounts } => {
  const { t } = useTranslation("poster");
  const snapshot = useSnapshot();
  const words = useBackWords(nameStyle);
  const {
    foldCover,
    foldGaps,
    foldGround,
    foldLives,
    foldMotif,
    foldNotes,
    foldRegister,
    livingYears,
  } = look;
  const shown = useMemo(
    () =>
      foldGaps || foldLives
        ? nearestFirst(
            snapshot,
            rootId,
            letters.flatMap(({ lines }) => lines)
          )
        : [],
    [snapshot, rootId, letters, foldGaps, foldLives]
  );
  const gaps = useMemo(
    () => (foldGaps ? gapsOf(snapshot, shown, words) : null),
    [foldGaps, snapshot, shown, words]
  );
  const lives = useMemo(
    () => (foldLives ? livesOf(snapshot, shown, words, livingYears) : null),
    [foldLives, snapshot, shown, words, livingYears]
  );
  const initial = useMemo(() => {
    const name = primaryName(snapshot, rootId);
    const written = name?.surname?.trim() || name?.given?.trim() || "";
    const [first = ""] = FIRST_LETTER.exec(written) ?? [];
    return first.toLocaleUpperCase();
  }, [snapshot, rootId]);
  return useMemo(() => {
    if (!(fit && (foldCover || foldRegister || gaps || lives || foldNotes))) {
      return { back: null, counts: NO_COUNTS };
    }
    const lines = letters.flatMap(({ letter, lines: under }) =>
      under.map(({ name, squares, years }, index): RegisterLine => ({
        letter: index === 0 ? letter : null,
        name,
        squares,
        years,
      }))
    );
    const back: FoldBack = {
      cover: foldCover,
      coverLook: {
        ground: foldGround,
        letter: initial,
        motif: foldMotif,
        seed: lines.map(({ name }) => name).join("\n"),
      },
      dedication: "",
      gaps: gaps && {
        entries: gaps,
        heading: t("plan.gaps.title"),
        howTo: t("plan.gaps.howTo"),
      },
      lives: lives && {
        entries: lives,
        heading: t("plan.lives.title"),
        // The register says it already.
        howTo: foldRegister ? "" : t("plan.howTo"),
      },
      notes: foldNotes ? { heading: t("plan.notes") } : null,
      register: foldRegister
        ? { heading: t("register.title"), howTo: t("plan.howTo"), lines }
        : null,
    };
    return {
      back,
      counts: countsOf(back, placeBack(back, fit.panels, fit, measure)),
    };
  }, [
    letters,
    fit,
    foldCover,
    foldGround,
    foldMotif,
    foldRegister,
    foldNotes,
    initial,
    gaps,
    lives,
    measure,
    t,
  ]);
};

/** More covers than this are not made in one file. */
const MOST_COVERS = 20;

/** The back once for each line of `written`: every one its own cover. */
export const useBacks = (
  back: FoldBack | null,
  written: string
): readonly FoldBack[] =>
  useMemo(() => {
    if (!back) {
      return [];
    }
    const names = back.cover
      ? written
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean)
          .slice(0, MOST_COVERS)
      : [];
    return names.length > 0
      ? names.map((dedication) => ({ ...back, dedication }))
      : [back];
  }, [back, written]);

/** The words and widths a plan's names are measured with. */
export const useTextMeasure = (
  measure: TextMeasure["measure"],
  words: ArtWords,
  nameStyle: TextMeasure["nameStyle"]
): TextMeasure =>
  useMemo(() => ({ measure, nameStyle, words }), [measure, nameStyle, words]);
