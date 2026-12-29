import { Button } from "@ui-sdk/react/button";
import { formatYear } from "@urahn/core";
import { Undo2Icon } from "lucide-react";
import type { ReactNode } from "react";

import { useLocale, useTranslation } from "../i18n";

/*
 * A life or a union told in order (person page, family page): a line with
 * a point for every entry and, before it, the year, once per year. Reading
 * and editing share these columns and the height of a row, so an entry
 * stays where it is when the page changes its state. Line, points and the
 * tint under a pressed row are drawn in styles.css ("Timeline").
 */

/** The columns of a row: year, point, what happened, what ends the row. */
export const TIMELINE_ROW =
  "grid min-w-0 grid-cols-[var(--timeline-year)_var(--timeline-rail)_minmax(0,1fr)_auto] items-start";

/** Text in the third column, on the line of the point however it wraps. */
export const TIMELINE_TEXT =
  "flex min-w-0 flex-wrap items-baseline gap-x-2 py-[calc((var(--timeline-line)-1lh)/2)] text-sm leading-relaxed";

/** Controls in a row: centred on the line of the point. */
export const TIMELINE_CONTROLS =
  "flex min-h-[var(--timeline-line)] min-w-0 items-center";

/** Sets what belongs to a row (what it unfolds to) under its text. */
export const TIMELINE_INDENT =
  "ps-[calc(var(--timeline-year)+var(--timeline-rail))]";

/** Each year as it should stand before its row: only where it is new. */
export const yearsOnce = (
  years: readonly (number | null)[]
): (number | null)[] =>
  years.map((year, index) => (year === years[index - 1] ? null : year));

/**
 * What a timeline is made of: its lists and what follows them. Its first
 * row is taller than the section title's line (--section-title-line), so the timeline
 * moves up by half the difference and the first year sits on the title's
 * line (where the title stands beside it, not above).
 */
export const Timeline = ({ children }: { children: ReactNode }) => (
  <div className="timeline flex min-w-0 flex-col gap-(--timeline-gap) @3xl:-mt-[calc((var(--timeline-line)-var(--section-title-line))/2)]">
    {children}
  </div>
);

interface TimelineListProps {
  label?: string;
  /**
   * The entries have no date: the line runs on dashed, and the column of
   * the years says so once, in a few letters ("o. J."), with `undatedHint`
   * in words (D-102).
   */
  undated?: { mark: string; hint: string };
  children: ReactNode;
}

export const TimelineList = ({
  label,
  undated,
  children,
}: TimelineListProps) => (
  <ol
    aria-label={label}
    className={`relative m-0 flex list-none flex-col p-0 ${undated ? "timeline-undated" : ""}`}
  >
    {undated ? (
      <span
        className="text-muted-foreground absolute start-0 top-0 flex h-[var(--timeline-line)] w-[var(--timeline-year)] items-center justify-end text-xs whitespace-nowrap"
        title={undated.hint}
      >
        {undated.mark}
      </span>
    ) : null}
    {children}
  </ol>
);

interface TimelineMarkProps {
  /** The year to print; `null` where the row above already carries it. */
  year: number | null;
  /** The number the row's place has on the map beside the timeline. */
  stop?: number;
}

/** "44" over "v. Chr.": the column is as wide as four digits. */
const YearMark = ({ year }: { year: number }) => {
  const [number, ...era] = formatYear(year, useLocale()).split(" ");
  return era.length === 0 ? (
    number
  ) : (
    <span className="text-end text-xs leading-none whitespace-nowrap">
      {number}
      <br />
      {era.join(" ")}
    </span>
  );
};

/** The first two columns of a row: the year and the point on the line. */
export const TimelineMark = ({ year, stop }: TimelineMarkProps) => (
  <>
    <span
      aria-hidden="true"
      className="text-muted-foreground flex h-[var(--timeline-line)] items-center justify-end text-sm tabular-nums"
    >
      {year === null ? null : <YearMark year={year} />}
    </span>
    <span
      aria-hidden="true"
      className="flex h-[var(--timeline-line)] items-center justify-center"
    >
      {stop === undefined ? (
        <span className="timeline-point" />
      ) : (
        <span className="urahn-map-pin timeline-stop">{stop}</span>
      )}
    </span>
  </>
);

interface TimelineGoneProps {
  /** What was removed, in a few words. */
  children: ReactNode;
  restore: () => void;
}

/** A removed entry: it keeps its place, struck through, until the page saves. */
export const TimelineGone = ({ children, restore }: TimelineGoneProps) => {
  const { t } = useTranslation("registers");
  return (
    <li
      className={`timeline-row ${TIMELINE_ROW}`}
      data-kind="context"
      data-row="gone"
    >
      <TimelineMark year={null} />
      <span className="text-muted-foreground min-w-0 truncate py-[calc((var(--timeline-line)-1lh)/2)] text-sm leading-relaxed line-through">
        {children}
      </span>
      <span className={TIMELINE_CONTROLS}>
        <Button data-variant="ghost" onClick={restore}>
          <Undo2Icon aria-hidden="true" />
          {t("record.restore")}
        </Button>
      </span>
    </li>
  );
};
