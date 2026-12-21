import type { NameStyle } from "@urahn/core";
import { useMemo } from "react";

import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { useRoleLine } from "../circle/index";
import type { ArtWords } from "./art-words";
import type { Include } from "./include";
import type {
  PosterKind,
  PosterLayout,
  PosterOptions,
  PosterPart,
  PosterWords,
} from "./layout";
import { sideOf } from "./look";
import type { PosterLook } from "./look";
import type { FontMetrics } from "./metrics";
import { COUNTED, SLOT, wordsFromData } from "./words";
import type { PosterWordsData } from "./words";

/*
 * What a layout is asked for, put together from the look, the address and
 * the words of the interface: for the poster on the page and for the
 * small ones "Gestalten" begins with.
 */

/** Nothing cut, no groups: one value each, so what depends on them stays as it is. */
export const NO_CUT: readonly string[] = [];
export const NO_GROUPS: PosterLayout["groups"] = [];

/** Generations named by their own word ("Urgroßeltern"); further out by number. */
const NAMED_GENERATIONS = [1, 2, 3, 4] as const;
/** No tree on a poster goes further. */
const MOST_GENERATIONS = 40;

const generationWords = (
  named: (generation: (typeof NAMED_GENERATIONS)[number]) => string,
  numbered: (generation: number) => string
): string[] =>
  Array.from({ length: MOST_GENERATIONS + 1 }, (_, generation) => {
    const own = NAMED_GENERATIONS.find((value) => value === generation);
    if (own !== undefined) {
      return named(own);
    }
    return generation === 0 ? "" : numbered(generation);
  });

/** The poster's sentences as templates, the one list of its words. */
const useWordTemplates = (
  metrics: FontMetrics,
  nameStyle: NameStyle
): Omit<PosterWordsData, "names" | "years"> => {
  const { t } = useTranslation("poster");
  return useMemo(
    () => ({
      metrics,
      nameStyle,
      branch: t("legend.branch", { name: SLOT }),
      century: t("legend.century", { century: SLOT }),
      childOf: t("childOf", { name: SLOT }),
      childrenApart: Array.from({ length: COUNTED + 1 }, (_, count) =>
        t("childrenApart", { count })
      ),
      generations: {
        down: generationWords(
          (count) => t(`rows.down${count}`),
          (count) => t("rows.downMore", { count: count - 2, generation: count })
        ),
        up: generationWords(
          (count) => t(`rows.up${count}`),
          (count) => t("rows.upMore", { count: count - 2, generation: count })
        ),
      },
      side: t("legend.side", { name: SLOT }),
      stem: t("legend.stem", { name: SLOT }),
      unknown: t("legend.unknown"),
      unnamed: t("common:unnamedPerson"),
    }),
    [t, metrics, nameStyle]
  );
};

const NO_ONE: ReadonlyMap<string, string> = new Map();

/** The words for a layout on this page: names looked up as they are needed. */
const usePosterWords = (
  metrics: FontMetrics,
  nameStyle: NameStyle
): PosterWords => {
  const templates = useWordTemplates(metrics, nameStyle);
  const labels = useLabels();
  return useMemo(
    () => ({
      ...wordsFromData({ ...templates, names: NO_ONE, years: NO_ONE }),
      name: (personId: string) => labels.person(personId, nameStyle),
      years: (personId: string) => labels.lifespan(personId),
    }),
    [templates, labels, nameStyle]
  );
};

/** `make`, called the first time it is asked for and remembered. */
const once = <T>(make: () => T): (() => T) => {
  let made: { value: T } | null = null;
  return () => {
    made ??= { value: make() };
    return made.value;
  };
};

/** The words a drawing looks up, in the page's language and tree. */
export const useArtWords = (): ArtWords => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  const roleLine = useRoleLine();
  return useMemo(
    () => ({
      era: (id) => t(`era.${id}`),
      name: (personId, style) => labels.person(personId, style),
      role: (entry, middle) => roleLine(entry.member, middle),
      undated: t("arrangement.undated"),
      years: (personId) => labels.lifespan(personId),
    }),
    [t, labels, roleLine]
  );
};

/**
 * The words as data for the worker, every name and lifespan looked up:
 * only when a layout goes there, and once for each tree.
 */
export const useWordsData = (
  metrics: FontMetrics,
  nameStyle: NameStyle
): (() => PosterWordsData) => {
  const templates = useWordTemplates(metrics, nameStyle);
  const labels = useLabels();
  const snapshot = useSnapshot();
  const lookedUp = useMemo(
    () =>
      once(() => {
        const names = new Map<string, string>();
        const years = new Map<string, string>();
        for (const id of snapshot.persons.keys()) {
          names.set(id, labels.person(id, nameStyle));
          years.set(id, labels.lifespan(id));
        }
        return { names, years };
      }),
    [labels, snapshot, nameStyle]
  );
  return useMemo(
    () => once(() => ({ ...templates, ...lookedUp() })),
    [templates, lookedUp]
  );
};

/** The switches of who comes on, as one value that keeps while they do. */
const useIncludeOf = ({
  formerPartners,
  inLawAncestors,
  stepChildren,
  infants,
  unnamed,
}: PosterLook): Include =>
  useMemo(
    () => ({ formerPartners, infants, inLawAncestors, stepChildren, unnamed }),
    [formerPartners, infants, inLawAncestors, stepChildren, unnamed]
  );

/** What the layout is asked for; the same object as long as nothing changed. */
export const usePosterOptions = (
  look: PosterLook,
  nameStyle: NameStyle,
  shown: {
    /** Drawn for a card rather than a poster. */
    card: boolean;
    kind: PosterKind;
    part: PosterPart;
    plain: boolean;
    rootId: string;
    cut: readonly string[];
    reach: number | null;
  },
  { metrics, ready }: { metrics: FontMetrics; ready: boolean }
): PosterOptions | null => {
  const words = usePosterWords(metrics, nameStyle);
  const {
    arrangement,
    colouring,
    descent,
    families,
    emptyFields,
    generations,
    legend,
    period,
    umfeld,
    fanForm,
    livingYears,
    sheet,
    siblings,
    otherParents,
    treeForm,
    portraits,
  } = look;
  const include = useIncludeOf(look);
  const { card, kind, part, plain, rootId, cut, reach } = shown;
  // Only a turned fan is laid out for the side; other kinds just fit the sheet.
  const across = kind === "fan" && sideOf(kind, sheet) === "across";
  return useMemo(
    () =>
      rootId && ready
        ? {
            across,
            arrangement,
            card,
            colouring,
            cut,
            descent,
            families,
            emptyFields,
            generations,
            kind,
            legend,
            part,
            period,
            reach,
            umfeld,
            fanForm,
            include,
            livingYears,
            siblings,
            otherParents,
            treeForm,
            portraits,
            // Plain stems: no one's ancestors stand out.
            rootId: plain ? "" : rootId,
            words,
          }
        : null,
    [
      across,
      arrangement,
      card,
      colouring,
      cut,
      descent,
      families,
      emptyFields,
      generations,
      kind,
      legend,
      part,
      period,
      plain,
      reach,
      umfeld,
      fanForm,
      include,
      livingYears,
      ready,
      siblings,
      otherParents,
      treeForm,
      portraits,
      rootId,
      words,
    ]
  );
};
