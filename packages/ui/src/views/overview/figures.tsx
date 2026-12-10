import { pickOfDay, todayAsJdn } from "@urahn/core";
import type { FigureSpan } from "@urahn/core";
import { useEffect, useMemo } from "react";
import type { ReactNode } from "react";

import { MorphLink } from "../../components/morph";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useApp } from "../../state/app";
import type { Figure } from "./figure-list";
import { useFigureSet } from "./figure-list";
import { noteFigures, readSeen, writeSeen } from "./seen";

/** Figures drawn for the day beside the ones always shown. */
const DRAWN = 4;

interface FigureLinkProps {
  figure: Figure;
  onPoint: (span: FigureSpan | null) => void;
  children: ReactNode;
}

const FigureLink = ({ figure, onPoint, children }: FigureLinkProps) => {
  const className = "group flex flex-col gap-0.5 rounded-lg no-underline";
  const events = {
    onBlur: () => {
      onPoint(null);
    },
    onFocus: () => {
      onPoint(figure.span);
    },
    onPointerEnter: () => {
      onPoint(figure.span);
    },
    onPointerLeave: () => {
      onPoint(null);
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

/** The line under a figure: whom it is about, or how often a name occurs. */
export const useFigureNote = () => {
  const { t } = useTranslation("shell");
  const locale = useLocale();
  const labels = useLabels();
  const list = new Intl.ListFormat(locale, { type: "conjunction" });
  return (figure: Figure): string | null => {
    if (figure.detail) {
      return figure.detail;
    }
    if (figure.personIds.length === 0) {
      return null;
    }
    const names = figure.personIds.map((id) => labels.person(id));
    return figure.more > 0
      ? list.format([
          ...names,
          t("overview.figures.more", { count: figure.more }),
        ])
      : list.format(names);
  };
};

/**
 * The figures of the day: the ones that changed since the last visit
 * first, then a draw weighted by how remarkable each is. The draw is made
 * from the date and the project, so it stays the same all day on every
 * device and changes the next day, with no server involved.
 */
const useFiguresOfDay = (homeId: string | null): Figure[] => {
  const projectId = useApp((state) => state.project?.ref.id ?? "");
  const { fixed, pool } = useFigureSet(homeId);
  const day = todayAsJdn();
  const values = useMemo(
    () =>
      Object.fromEntries(
        [...fixed, ...pool].map((figure) => [figure.key, figure.value])
      ),
    [fixed, pool]
  );
  const seen = useMemo(
    () => noteFigures(projectId ? readSeen(projectId) : null, values, day),
    [projectId, values, day]
  );
  useEffect(() => {
    if (projectId) {
      writeSeen(projectId, seen);
    }
  }, [projectId, seen]);
  const drawn = pickOfDay(pool, {
    count: DRAWN,
    day,
    first: seen.changed,
    seed: projectId,
  });
  const byKey = new Map(pool.map((figure) => [figure.key, figure]));
  return [
    ...fixed,
    ...drawn.flatMap((key) => {
      const figure = byKey.get(key);
      return figure ? [figure] : [];
    }),
  ];
};

interface FiguresProps {
  homeId: string | null;
  /** Tells the band the years of the figure in focus. */
  onPoint: (span: FigureSpan | null) => void;
}

/**
 * A row of quiet numbers about the tree. Each leads to where the number
 * can be seen; pointing at one names whom it is about and marks its years
 * on the band.
 */
export const Figures = ({ homeId, onPoint }: FiguresProps) => {
  const { t } = useTranslation("shell");
  const figures = useFiguresOfDay(homeId);
  const note = useFigureNote();
  if (figures.length === 0) {
    return null;
  }
  return (
    <section
      aria-label={t("overview.figures.label")}
      className="border-border grid grid-cols-2 gap-x-6 gap-y-6 border-y py-6 sm:grid-cols-3"
    >
      {figures.map((figure) => {
        const line = note(figure);
        return (
          <FigureLink figure={figure} key={figure.key} onPoint={onPoint}>
            <span className="font-display group-hover:text-accent truncate text-3xl leading-none tabular-nums transition-colors">
              {figure.value}
            </span>
            <span className="text-muted-foreground text-xs text-pretty">
              {figure.label}
            </span>
            {line ? (
              <span
                className="text-muted-foreground truncate text-xs"
                data-slot="figure-names"
              >
                {line}
              </span>
            ) : null}
          </FigureLink>
        );
      })}
    </section>
  );
};
