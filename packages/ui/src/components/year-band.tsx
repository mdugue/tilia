import { formatYear } from "@urahn/core";

import { useLocale } from "../i18n";
import { yearsText } from "../lib/event-year";
import type { Years } from "../lib/event-year";

/** The years a band is drawn across: the whole list shares one axis. */
export interface BandAxis {
  from: number;
  to: number;
  /** Years with a mark in the header, one per century or so. */
  ticks: readonly number[];
}

const STEP_YEARS = 50;
const MAX_TICKS = 5;
const CENTURY = 100;

/** One axis for every band of a list, on round years around all of them. */
export const bandAxis = (rows: Iterable<{ years: Years }>): BandAxis | null => {
  let from = Number.POSITIVE_INFINITY;
  let to = Number.NEGATIVE_INFINITY;
  for (const row of rows) {
    if (row.years) {
      from = Math.min(from, row.years.from);
      to = Math.max(to, row.years.to);
    }
  }
  if (!Number.isFinite(from)) {
    return null;
  }
  const start = Math.floor(from / STEP_YEARS) * STEP_YEARS;
  const end = Math.max(
    start + STEP_YEARS,
    Math.ceil(to / STEP_YEARS) * STEP_YEARS
  );
  const span = end - start;
  const step = Math.ceil(span / CENTURY / MAX_TICKS) * CENTURY || CENTURY;
  const ticks: number[] = [];
  for (
    let year = Math.ceil((start + 1) / step) * step;
    year < end;
    year += step
  ) {
    ticks.push(year);
  }
  return { from: start, ticks, to: end };
};

const share = (axis: BandAxis, year: number): number =>
  ((year - axis.from) / (axis.to - axis.from)) * 100;

interface YearBandProps {
  axis: BandAxis;
  years: Years;
  /** What only holds others, e.g. a country, is drawn lighter. */
  quiet?: boolean;
}

/**
 * When something was (the family at a place, the entries of a source): a bar
 * from its first to its last year, on the axis the whole list shares. The
 * years stand in its title and, for screen readers, as text.
 */
export const YearBand = ({ axis, years, quiet = false }: YearBandProps) => {
  const locale = useLocale();
  if (!years) {
    return <span aria-hidden="true" className="urahn-year-band" />;
  }
  const text = yearsText(years, locale);
  const left = share(axis, years.from);
  const width = Math.max(share(axis, years.to) - left, 0);
  return (
    <span className="urahn-year-band" title={text}>
      <span
        aria-hidden="true"
        data-quiet={quiet ? "" : undefined}
        style={{ insetInlineStart: `${left}%`, width: `${width}%` }}
      />
      <span className="sr-only">{text}</span>
    </span>
  );
};

/** The axis's years over the band column. */
export const BandTicks = ({ axis }: { axis: BandAxis }) => {
  const locale = useLocale();
  return (
    <span aria-hidden="true" className="relative block h-4">
      {axis.ticks.map((year) => (
        <span
          className="absolute top-0 -translate-x-1/2 whitespace-nowrap tabular-nums rtl:translate-x-1/2"
          key={year}
          style={{ insetInlineStart: `${share(axis, year)}%` }}
        >
          {formatYear(year, locale)}
        </span>
      ))}
    </span>
  );
};
