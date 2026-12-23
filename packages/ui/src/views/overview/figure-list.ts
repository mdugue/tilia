import { META_KEYS, treeFigures } from "@urahn/core";
import type { FigureSpan, TreeFigures, TreeSnapshot } from "@urahn/core";
import { useMemo } from "react";

import { useLocale, useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { formatRoute } from "../../state/router";

/** Ancestors who stand twice are mostly a couple: name both, count the rest. */
const IMPLEX_NAMES = 2;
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

export interface Figure {
  key: string;
  value: string;
  label: string;
  /** Who the figure is about, named under it. */
  personIds: readonly string[];
  /** Further persons it is about, counted after the names. */
  more: number;
  /** A line under it in place of names (how often a name occurs). */
  detail: string | null;
  /** The years it belongs to, marked on the band while pointed at. */
  span: FigureSpan | null;
  /** Everyone it is about, whose births the band ticks. */
  marked: readonly string[];
  /** A tree or a register, or a record's page (which opens out of here). */
  target: { href: string } | { section: "persons" | "families"; id: string };
  /**
   * How remarkable the figure is for this tree, above 0: a life of 103
   * years more than one of 85. Decides how often it is drawn.
   */
  weight: number;
}

/** The least weight, so that even a plain figure comes round now and then. */
const BASE_WEIGHT = 0.15;

const between = (value: number, low: number, high: number): number =>
  BASE_WEIGHT + Math.min(1, Math.max(0, (value - low) / (high - low)));

/** What every figure has unless it says otherwise. */
const plain = {
  marked: [],
  detail: null,
  more: 0,
  personIds: [],
  span: null,
  weight: BASE_WEIGHT,
} satisfies Partial<Figure>;

/** Weights: where a figure starts to be worth a look, and where it is rare. */
const LONG_LIFE = [80, 105] as const;
const LARGE_FAMILY = [4, 15] as const;
const OLD_LIVING = [85, 100] as const;
const MANY_CHILDREN = [2.5, 6] as const;
const MANY_SURNAMES = [10, 200] as const;
const DEEP_IMPLEX = [1, 8] as const;
/** The youngest is remarkable when the family has just grown. */
const NEWBORN_YEARS = 3;
const NEWBORN_WEIGHT = 0.8;
const NAME_WEIGHT = 0.4;
const ANCESTRY_WEIGHT = 0.45;

export interface FigureSet {
  /** Always shown: how far the family reaches. */
  fixed: Figure[];
  /** Drawn from day to day. */
  pool: Figure[];
}

const homeFigures = (
  figures: TreeFigures,
  homeId: string | null,
  t: ShellT,
  number: (value: number) => string
): Figure[] => {
  const list: Figure[] = [];
  if (!homeId) {
    return list;
  }
  const fan = { href: formatRoute({ id: homeId, mode: "fan", view: "tree" }) };
  if (figures.ancestors) {
    list.push({
      ...plain,
      marked: figures.ancestors.personIds,
      key: "ancestors",
      label: ancestorsLabel(t, figures.ancestors.generation),
      target: fan,
      value: t("overview.figures.ancestorsValue", {
        known: number(figures.ancestors.known),
        possible: number(figures.ancestors.possible),
      }),
      weight: ANCESTRY_WEIGHT,
    });
  }
  if (figures.implex) {
    const names = figures.implex.personIds.slice(0, IMPLEX_NAMES);
    list.push({
      ...plain,
      marked: figures.implex.personIds,
      key: "implex",
      label: t("overview.figures.implex"),
      more: figures.implex.personIds.length - names.length,
      personIds: names,
      target: fan,
      value: t("overview.figures.implexValue", { count: figures.implex.times }),
      weight: between(figures.implex.times, ...DEEP_IMPLEX),
    });
  }
  return list;
};

/**
 * Every figure the tree can tell, as the overview and the page of figures
 * show them: what it says, whom it is about, when, where it leads and how
 * remarkable it is.
 */
export const useFigureSet = (homeId: string | null): FigureSet => {
  const { t } = useTranslation("shell");
  const locale = useLocale();
  const figures = useTreeFigures(homeId);
  return useMemo(() => {
    const number = (value: number) => value.toLocaleString(locale);
    const fixed: Figure[] = [];
    const pool: Figure[] = [];
    if (figures.generations > 1) {
      fixed.push({
        ...plain,
        key: "generations",
        label: t("overview.figures.generations", {
          count: figures.generations,
        }),
        target: {
          href: homeId
            ? formatRoute({ id: homeId, mode: "pedigree", view: "tree" })
            : formatRoute({ view: "tree" }),
        },
        value: number(figures.generations),
      });
    }
    if (figures.earliest) {
      fixed.push({
        ...plain,
        marked: [figures.earliest.personId],
        key: "earliest",
        label: t("overview.figures.earliest"),
        personIds: [figures.earliest.personId],
        span: [figures.earliest.year, figures.earliest.year],
        target: {
          href: formatRoute({ id: figures.earliest.personId, view: "tree" }),
        },
        // A year, not an amount: no thousands separator.
        value: String(figures.earliest.year),
      });
    }
    if (figures.longestLife) {
      pool.push({
        ...plain,
        marked: [figures.longestLife.personId],
        key: "longest",
        label: t("overview.figures.longestLife"),
        personIds: [figures.longestLife.personId],
        span: figures.longestLife.span,
        target: { id: figures.longestLife.personId, section: "persons" },
        value: number(figures.longestLife.years),
        weight: between(figures.longestLife.years, ...LONG_LIFE),
      });
    }
    if (figures.largestFamily) {
      pool.push({
        ...plain,
        marked: figures.largestFamily.childIds,
        key: "family",
        label: t("overview.figures.largestFamily"),
        personIds: figures.largestFamily.partnerIds,
        span: figures.largestFamily.span,
        target: { id: figures.largestFamily.familyId, section: "families" },
        value: number(figures.largestFamily.children),
        weight: between(figures.largestFamily.children, ...LARGE_FAMILY),
      });
    }
    if (figures.oldestLiving) {
      pool.push({
        ...plain,
        marked: [figures.oldestLiving.personId],
        key: "oldestLiving",
        label: withRecorded(
          t,
          t("overview.figures.oldestLiving", {
            count: figures.oldestLiving.years,
          }),
          figures.oldestLiving
        ),
        personIds: [figures.oldestLiving.personId],
        span: figures.oldestLiving.span,
        target: { id: figures.oldestLiving.personId, section: "persons" },
        value: number(figures.oldestLiving.years),
        weight: between(figures.oldestLiving.years, ...OLD_LIVING),
      });
    }
    if (
      figures.youngestLiving &&
      figures.youngestLiving.personId !== figures.oldestLiving?.personId
    ) {
      pool.push({
        ...plain,
        marked: [figures.youngestLiving.personId],
        key: "youngestLiving",
        label: withRecorded(
          t,
          t("overview.figures.youngestLiving", {
            count: figures.youngestLiving.years,
          }),
          figures.youngestLiving
        ),
        personIds: [figures.youngestLiving.personId],
        span: figures.youngestLiving.span,
        target: { id: figures.youngestLiving.personId, section: "persons" },
        value: number(figures.youngestLiving.years),
        weight:
          figures.youngestLiving.years <= NEWBORN_YEARS
            ? NEWBORN_WEIGHT
            : BASE_WEIGHT,
      });
    }
    if (figures.averageLife) {
      pool.push({
        ...plain,
        key: "average",
        label: t("overview.figures.averageLife"),
        target: { href: formatRoute({ view: "persons" }) },
        value: number(figures.averageLife.years),
      });
    }
    if (figures.averageChildren) {
      pool.push({
        ...plain,
        key: "children",
        label: t("overview.figures.averageChildren"),
        target: { href: formatRoute({ view: "families" }) },
        value: figures.averageChildren.children.toLocaleString(locale, {
          maximumFractionDigits: 1,
        }),
        weight: between(figures.averageChildren.children, ...MANY_CHILDREN),
      });
    }
    const [topSurname] = figures.surnames.top;
    if (figures.surnames.count > 1 && topSurname) {
      pool.push({
        ...plain,
        detail: t("overview.figures.mostCommon", {
          count: topSurname.personIds.length,
          name: topSurname.name,
        }),
        key: "surnames",
        label: t("overview.figures.surnames", {
          count: figures.surnames.count,
        }),
        marked: topSurname.personIds,
        target: { href: formatRoute({ view: "persons" }) },
        value: number(figures.surnames.count),
        weight: between(figures.surnames.count, ...MANY_SURNAMES),
      });
    }
    const [topGiven] = figures.givenNames;
    if (topGiven && topGiven.personIds.length > 1) {
      pool.push({
        ...plain,
        detail: t("overview.figures.times", {
          count: topGiven.personIds.length,
        }),
        key: "givenName",
        label: t("overview.figures.givenName"),
        marked: topGiven.personIds,
        target: { href: formatRoute({ view: "persons" }) },
        value: topGiven.name,
        weight: NAME_WEIGHT,
      });
    }
    pool.push(...homeFigures(figures, homeId, t, number));
    return { fixed, pool };
  }, [figures, homeId, locale, t]);
};
