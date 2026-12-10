import { treeFigures } from "@urahn/core";
import type { TreeFigures } from "@urahn/core";
import { useMemo } from "react";
import type { ReactNode } from "react";

import { MorphLink } from "../../components/morph";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { formatRoute } from "../../state/router";

/** Figures shown at most; the ones the tree cannot tell drop out first. */
const MAX_FIGURES = 6;
/** Ancestors who stand twice are mostly a couple: name both. */
const IMPLEX_NAMES = 2;
/** The word for a generation of ancestors, counted from the parents. */
const GENERATION_WORDS: Record<number, string> = {
  1: "parents",
  2: "grandparents",
  3: "greatGrandparents",
  4: "greatGreatGrandparents",
};

interface Figure {
  key: string;
  value: string;
  label: string;
  /** Who the figure is about, named under it. */
  personIds: readonly string[];
  /** Who lights up in the fan while the figure is pointed at. */
  highlight: readonly string[];
  /** A tree or a register, or a record's page (which opens out of here). */
  target: { href: string } | { section: "persons" | "families"; id: string };
}

const useFigureList = (homeId: string | null): Figure[] => {
  const { t } = useTranslation("shell");
  const locale = useLocale();
  const snapshot = useSnapshot();
  const figures: TreeFigures = useMemo(
    () => treeFigures(snapshot, homeId),
    [snapshot, homeId]
  );
  const number = (value: number) => value.toLocaleString(locale);
  const list: Figure[] = [];
  const home = homeId ?? "";
  if (figures.generations > 1) {
    list.push({
      highlight: [],
      key: "generations",
      label: t("overview.figures.generations", { count: figures.generations }),
      personIds: [],
      target: {
        href: formatRoute({ id: home, mode: "pedigree", view: "tree" }),
      },
      value: number(figures.generations),
    });
  }
  if (figures.ancestors) {
    list.push({
      highlight: figures.ancestors.personIds,
      key: "ancestors",
      label: t(
        `overview.figures.ancestors.${GENERATION_WORDS[figures.ancestors.generation] ?? "deeper"}`,
        { generation: figures.ancestors.generation }
      ),
      personIds: [],
      target: { href: formatRoute({ id: home, mode: "fan", view: "tree" }) },
      value: t("overview.figures.ancestorsValue", {
        known: number(figures.ancestors.known),
        possible: number(figures.ancestors.possible),
      }),
    });
  }
  if (figures.implex) {
    list.push({
      highlight: figures.implex.personIds,
      key: "implex",
      label: t("overview.figures.implex"),
      personIds: figures.implex.personIds.slice(0, IMPLEX_NAMES),
      target: { href: formatRoute({ id: home, mode: "fan", view: "tree" }) },
      value: t("overview.figures.implexValue", { count: figures.implex.times }),
    });
  }
  if (figures.longestLife) {
    list.push({
      highlight: [figures.longestLife.personId],
      key: "longest",
      label: t("overview.figures.longestLife"),
      personIds: [figures.longestLife.personId],
      target: { id: figures.longestLife.personId, section: "persons" },
      value: number(figures.longestLife.years),
    });
  }
  if (figures.largestFamily) {
    list.push({
      highlight: figures.largestFamily.partnerIds,
      key: "family",
      label: t("overview.figures.largestFamily"),
      personIds: figures.largestFamily.partnerIds,
      target: { id: figures.largestFamily.familyId, section: "families" },
      value: number(figures.largestFamily.children),
    });
  }
  if (figures.averageLife) {
    list.push({
      highlight: [],
      key: "average",
      label: t("overview.figures.averageLife"),
      personIds: [],
      target: { href: formatRoute({ view: "persons" }) },
      value: number(figures.averageLife.years),
    });
  }
  if (figures.earliest) {
    list.push({
      highlight: [figures.earliest.personId],
      key: "earliest",
      label: t("overview.figures.earliest"),
      personIds: [figures.earliest.personId],
      target: {
        href: formatRoute({ id: figures.earliest.personId, view: "tree" }),
      },
      // A year, not an amount: no thousands separator.
      value: String(figures.earliest.year),
    });
  }
  return list.slice(0, MAX_FIGURES);
};

interface FigureLinkProps {
  figure: Figure;
  onPoint: (personIds: readonly string[]) => void;
  children: ReactNode;
}

const FigureLink = ({ figure, onPoint, children }: FigureLinkProps) => {
  const className = "group flex flex-col gap-0.5 rounded-lg no-underline";
  const events = {
    onBlur: () => {
      onPoint([]);
    },
    onFocus: () => {
      onPoint(figure.highlight);
    },
    onPointerEnter: () => {
      onPoint(figure.highlight);
    },
    onPointerLeave: () => {
      onPoint([]);
    },
  };
  if ("href" in figure.target) {
    return (
      <a className={className} href={figure.target.href} {...events}>
        {children}
      </a>
    );
  }
  return (
    <MorphLink
      className={className}
      id={figure.target.id}
      section={figure.target.section}
      slot={`overview-figure-${figure.key}`}
      {...events}
    >
      {children}
    </MorphLink>
  );
};

interface FiguresProps {
  homeId: string | null;
  /** Tells the fan whom the figure in focus is about. */
  onPoint: (personIds: readonly string[]) => void;
}

/**
 * A row of quiet numbers about the tree. Each leads to where the number
 * can be seen; pointing at one names who it is about and lights them up
 * in the fan.
 */
export const Figures = ({ homeId, onPoint }: FiguresProps) => {
  const { t } = useTranslation("shell");
  const locale = useLocale();
  const labels = useLabels();
  const figures = useFigureList(homeId);
  if (figures.length === 0) {
    return null;
  }
  const names = new Intl.ListFormat(locale, { type: "conjunction" });
  return (
    <section
      aria-label={t("overview.figures.label")}
      className="border-border grid grid-cols-2 gap-x-6 gap-y-6 border-y py-6 sm:grid-cols-3"
    >
      {figures.map((figure) => (
        <FigureLink figure={figure} key={figure.key} onPoint={onPoint}>
          <span className="font-display group-hover:text-accent text-3xl leading-none tabular-nums transition-colors">
            {figure.value}
          </span>
          <span className="text-muted-foreground text-xs text-pretty">
            {figure.label}
          </span>
          {figure.personIds.length > 0 ? (
            <span
              className="text-muted-foreground truncate text-xs"
              data-slot="figure-names"
            >
              {names.format(figure.personIds.map((id) => labels.person(id)))}
            </span>
          ) : null}
        </FigureLink>
      ))}
    </section>
  );
};
