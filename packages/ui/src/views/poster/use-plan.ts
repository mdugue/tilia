import { primaryName } from "@urahn/core";
import type { NameStyle, TreeSnapshot } from "@urahn/core";
import { useDeferredValue, useMemo } from "react";

import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { gapsOf, livesOf, nearestFirst } from "./back-content";
import type { BackWords } from "./back-content";
import { countsOf, dedicationsIn, MOST_COVERS, placeBack } from "./back-parts";
import type { BackCounts, FoldBack, RegisterLine } from "./back-parts";
import { castOf } from "./cast";
import { coverPictureOf } from "./cover-picture";
import { chooseFold, judgeForms } from "./fold";
import type { FoldFit, FoldForm } from "./fold";
import { onFoldedSheet } from "./fold-dodge";
import { timelineOnFold } from "./fold-rows";
import { layoutPoster, withTitle } from "./layout";
import type { PosterLayout, PosterOptions, TreeForm } from "./layout";
import { sideOf } from "./look";
import type { PosterLook } from "./look";
import type { Measure } from "./metrics";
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
 * is the first form as it was laid out, its title not yet taken off (that
 * tries no form anew); `null` where no plan is made.
 */
export const usePlan = (
  layout: PosterLayout | null,
  options: PosterOptions | null,
  snapshot: TreeSnapshot,
  look: PosterLook,
  paperId: string,
  measure: Measure
): Plan => {
  const calm = useDeferredValue(options);
  const { foldForm, foldText, sheet, titled } = look;
  const side = calm ? sideOf(calm.kind, sheet) : sheet;
  const tried = useMemo((): FoldForm[] => {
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
  const forms = useMemo(
    () =>
      tried.map((each) => ({
        ...each,
        layout: withTitle(each.layout, titled),
      })),
    [tried, titled]
  );
  const judged = useMemo(
    () => (forms.length > 0 ? judgeForms(forms) : null),
    [forms]
  );
  const choice = useMemo(
    () => judged && chooseFold(judged, foldText, side),
    [judged, foldText, side]
  );
  return useMemo(() => {
    const fit =
      choice?.fits.find(({ paper }) => paper.id === paperId) ?? choice?.best;
    const drawn = forms.find(({ form }) => form === fit?.form)?.layout;
    if (!(choice && fit && drawn)) {
      return NO_PLAN;
    }
    const { fits, best: recommended } = choice;
    const { crossed, layout: placed } =
      drawn.boxes.length === 0
        ? timelineOnFold(drawn, fit, measure)
        : onFoldedSheet(drawn, fit, measure);
    return { crossed, fits, ready: { fit, layout: placed }, recommended };
  }, [choice, forms, paperId, measure]);
};

/** The words of the back's parts, in the page's language. */
const useBackWords = (nameStyle: NameStyle): BackWords => {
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

/** How the names on the back are written and measured. */
export interface BackText {
  measure: Measure;
  nameStyle: NameStyle;
}

/** What a plan's back carries, as chosen, and how much of it finds room; `null` where it stays blank. */
export const usePlanBack = (
  letters: readonly Letter[],
  layout: PosterLayout | null,
  fit: FoldFit | undefined,
  options: PosterOptions | null,
  look: PosterLook,
  { measure, nameStyle }: BackText
): { back: FoldBack | null; counts: BackCounts } => {
  const { t } = useTranslation("poster");
  const snapshot = useSnapshot();
  const words = useBackWords(nameStyle);
  const rootId = options?.rootId ?? "";
  const {
    foldCover,
    foldGaps,
    foldGround,
    foldLives,
    foldMotif,
    foldNotes,
    foldRegister,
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
    () =>
      foldLives && options
        ? livesOf(snapshot, shown, words, {
            livingYears: options.livingYears,
            named: castOf(snapshot, options).named,
          })
        : null,
    [foldLives, options, snapshot, shown, words]
  );
  const initial = useMemo(() => {
    const name = primaryName(snapshot, rootId);
    const written = name?.surname?.trim() || name?.given?.trim() || "";
    const [first = ""] = FIRST_LETTER.exec(written) ?? [];
    return first.toLocaleUpperCase();
  }, [snapshot, rootId]);
  const picture = useMemo(
    () =>
      foldCover && foldMotif === "plan" && layout
        ? coverPictureOf(layout)
        : null,
    [foldCover, foldMotif, layout]
  );
  const kind = options ? t(`kind.${options.kind}`) : "";
  return useMemo(() => {
    if (!(fit && (foldCover || foldRegister || gaps || lives || foldNotes))) {
      return { back: null, counts: NO_COUNTS };
    }
    const lines = letters.flatMap(({ letter, lines: under }) =>
      under.map(({ name, personId, squares, years }, index): RegisterLine => ({
        letter: index === 0 ? letter : null,
        name,
        personId,
        squares,
        years,
      }))
    );
    const back: FoldBack = {
      cover: foldCover,
      coverLook: {
        ground: foldGround,
        kind,
        letter: initial,
        motif: foldMotif,
        picture,
        seed: lines.map(({ name }) => name).join("\n"),
      },
      dedication: "",
      gaps: gaps && {
        entries: gaps,
        heading: t("plan.gaps.title"),
        howTo: t("plan.gaps.howTo"),
        written: true,
      },
      lives: lives && {
        entries: lives,
        heading: t("plan.lives.title"),
        // The register says it already.
        howTo: foldRegister ? "" : t("plan.howTo"),
        written: false,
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
    kind,
    lives,
    measure,
    picture,
    t,
  ]);
};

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
      ? dedicationsIn(written).slice(0, MOST_COVERS)
      : [];
    return names.length > 0
      ? names.map((dedication) => ({ ...back, dedication }))
      : [back];
  }, [back, written]);
