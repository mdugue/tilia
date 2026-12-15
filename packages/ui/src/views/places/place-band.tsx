import type { PlaceNode } from "./tree";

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

/** One axis for every band of the list, on round years around its events. */
export const bandAxis = (roots: readonly PlaceNode[]): BandAxis | null => {
  let from = Number.POSITIVE_INFINITY;
  let to = Number.NEGATIVE_INFINITY;
  for (const root of roots) {
    if (root.years) {
      from = Math.min(from, root.years.from);
      to = Math.max(to, root.years.to);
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
  years: PlaceNode["years"];
  /** A place only holding others is drawn lighter. */
  quiet: boolean;
}

/**
 * When the family was at a place: a bar from its first to its last dated
 * event, on the axis the whole list shares. The years stand in its title
 * and, for screen readers, as text.
 */
export const YearBand = ({ axis, years, quiet }: YearBandProps) => {
  if (!years) {
    return <span aria-hidden="true" className="urahn-year-band" />;
  }
  const text =
    years.from === years.to ? String(years.from) : `${years.from}–${years.to}`;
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
export const BandTicks = ({ axis }: { axis: BandAxis }) => (
  <span aria-hidden="true" className="relative block h-4">
    {axis.ticks.map((year) => (
      <span
        className="absolute top-0 -translate-x-1/2 tabular-nums rtl:translate-x-1/2"
        key={year}
        style={{ insetInlineStart: `${share(axis, year)}%` }}
      >
        {year}
      </span>
    ))}
  </span>
);
