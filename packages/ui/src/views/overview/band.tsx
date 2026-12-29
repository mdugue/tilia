import { BAND_STEP, birthYears, familyBand } from "@urahn/core";
import type { BandGroup, FamilyBand, TreeSnapshot } from "@urahn/core";
import { useEffect, useMemo, useState } from "react";
import type { MouseEvent } from "react";

import { hashLinkOf } from "../../components/edit-guards";
import { narrowRegister } from "../../components/filters/store";
import { DrillSource, markDrill } from "../../components/morph";
import { useLocale, useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { registerRoute, formatRoute } from "../../state/router";
import { PERSONS_REGISTER } from "../persons/filters";
import { followTreeLink } from "../tree/root";
import { clearPointedMark, usePointedMark } from "./point";

/** The drawing's own units; the band is stretched to its box. */
const WIDTH = 1000;
const HEIGHT = 300;
/** Groups get a tone of their own, in this order; the rest stays muted. */
const TONES = 6;
/** Years named under the band: every century, or half of one when short. */
const LONG_SPAN = 150;

/** A birth tick's strength: one birth, and each further one in its year. */
const TICK_BASE = 0.35;
const TICK_STEP = 0.2;

/** How many of the years fall on each year. */
const countYears = (years: readonly number[]): Map<number, number> => {
  const counts = new Map<number, number>();
  for (const year of years) {
    counts.set(year, (counts.get(year) ?? 0) + 1);
  }
  return counts;
};

interface Layer {
  group: BandGroup;
  points: string;
}

/** A named group's colour, the same in the band and in its legend. */
const seriesOf = (
  band: FamilyBand,
  group: BandGroup
): { "data-series"?: number } =>
  group.kind === "other"
    ? {}
    : { "data-series": band.groups.indexOf(group) % TONES };

/**
 * The groups stacked around a middle line, the rest split above and below,
 * so the named lines and surnames run through the centre of the band.
 */
const layersOf = (band: FamilyBand): Layer[] => {
  const columns = (band.to - band.from) / BAND_STEP + 1;
  const totals = Array.from({ length: columns }, (_, column) =>
    band.groups.reduce((sum, group) => sum + (group.counts[column] ?? 0), 0)
  );
  const peak = Math.max(1, ...totals);
  const x = (column: number) =>
    columns === 1 ? WIDTH / 2 : (column / (columns - 1)) * WIDTH;
  // The fullest decade fills the height, half above the middle, half below.
  const y = (value: number) => HEIGHT / 2 + (value / peak) * HEIGHT;
  const rest = band.groups.find((group) => group.kind === "other");
  const named = band.groups.filter((group) => group.kind !== "other");
  const half = rest
    ? { ...rest, counts: rest.counts.map((count) => count / 2) }
    : null;
  const order = [...(half ? [half] : []), ...named, ...(half ? [half] : [])];
  let floor = totals.map((total) => -total / 2);
  return order.map((group) => {
    const ceiling = floor.map(
      (value, column) => value + (group.counts[column] ?? 0)
    );
    const top = ceiling.map((value, column) => `${x(column)},${y(value)}`);
    const bottom = floor
      .map((value, column) => `${x(column)},${y(value)}`)
      .toReversed();
    floor = ceiling;
    return { group, points: [...top, ...bottom].join(" ") };
  });
};

/** Centred on its year, but a year at the end of the band stays under it. */
const yearShift = (percent: number): string => {
  if (percent < 4) {
    return "";
  }
  return percent > 96 ? "-translate-x-full" : "-translate-x-1/2";
};

const yearsUnder = (band: FamilyBand): number[] => {
  const span = band.to - band.from;
  const step = span > LONG_SPAN ? 100 : 50;
  const years: number[] = [];
  for (
    let year = Math.ceil(band.from / step) * step;
    year <= band.to;
    year += step
  ) {
    years.push(year);
  }
  return years;
};

/** A name of the band as the place its register opens from. */
const bandSlot = (group: BandGroup): string => `band:${group.key}`;

/** Asked for anew each time: an address names the open project. */
const personsHref = (): string => formatRoute(registerRoute("persons"));

/**
 * Where the group leads: a line to its founder's tree, a name to the
 * register narrowed to it. A press that opens another tab is left alone.
 */
const followGroup = (
  group: BandGroup,
  isNarrowed: boolean,
  event: MouseEvent<HTMLAnchorElement>
) => {
  if (group.founderId) {
    followTreeLink(event);
    return;
  }
  if (!hashLinkOf(event.nativeEvent)) {
    return;
  }
  markDrill(bandSlot(group), personsHref(), "surname");
  narrowRegister(
    PERSONS_REGISTER,
    [{ field: "surname", kind: "values", op: "is", values: [group.label] }],
    isNarrowed
  );
};

interface FamilyBandProps {
  /** Whose lives it shows, as a tree of their own; everybody when left out. */
  of?: TreeSnapshot;
  /** `of` are those the filter of "Familie" lets through. */
  isNarrowed?: boolean;
  /** Says how many persons lack a year of birth and so are missing. */
  showUndated?: boolean;
  /** Lower, for a band that stays in sight above other content. */
  compact?: boolean;
}

/**
 * The family as a band through time: how many of its people were alive in
 * each decade, by line, else by surname. It needs no home person and only
 * grows denser with a larger tree. Pointing at a group names it; the list
 * under the band leads to the line's tree or to the persons of that name.
 */
export const FamilyBandChart = ({
  of,
  isNarrowed = false,
  showUndated = false,
  compact = false,
}: FamilyBandProps) => {
  const { t } = useTranslation("shell");
  const locale = useLocale();
  const everybody = useSnapshot();
  const snapshot = of ?? everybody;
  const band = useMemo(() => familyBand(snapshot), [snapshot]);
  // The figure pointed at: its years shaded, its persons' births ticked.
  const mark = usePointedMark();
  useEffect(() => clearPointedMark, []);
  const births = useMemo(
    () => (mark ? countYears(birthYears(snapshot, mark.personIds)) : null),
    [mark, snapshot]
  );
  const [hot, setHot] = useState<string | null>(null);
  const layers = useMemo(() => (band ? layersOf(band) : []), [band]);
  if (!band) {
    return null;
  }
  const span = Math.max(1, band.to - band.from);
  const at = (year: number) =>
    Math.min(100, Math.max(0, ((year - band.from) / span) * 100));
  const labelOf = (group: BandGroup) =>
    group.kind === "other" ? t("overview.band.other") : group.label;
  const lit = band.groups.find((group) => group.key === hot);
  return (
    <figure className="flex w-full flex-col gap-2" data-slot="family-band">
      <div className="relative">
        <svg
          aria-hidden="true"
          className={`block w-full ${compact ? "h-28" : "h-44 sm:h-52"}`}
          data-hot={hot ?? undefined}
          data-marked={mark?.span || births?.size ? "" : undefined}
          preserveAspectRatio="none"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        >
          {layers.map((layer, index) => (
            <polygon
              data-group={layer.group.key}
              data-lit={hot === layer.group.key ? "" : undefined}
              {...seriesOf(band, layer.group)}
              // The rest is drawn twice, above and below the named groups.
              key={`${layer.group.key}-${index}`}
              onPointerEnter={() => {
                setHot(layer.group.key);
              }}
              onPointerLeave={() => {
                setHot(null);
              }}
              points={layer.points}
            />
          ))}
          {mark?.span ? (
            <rect
              data-slot="band-mark"
              height={HEIGHT}
              width={Math.max(
                4,
                ((mark.span[1] - mark.span[0]) / span) * WIDTH
              )}
              x={(at(mark.span[0]) / 100) * WIDTH}
              y={0}
            />
          ) : null}
          {births && births.size > 0 ? (
            <g data-slot="band-births">
              {[...births].map(([year, count]) => {
                const x = (at(year) / 100) * WIDTH;
                return (
                  <line
                    key={year}
                    // Several births in one year make a stronger tick.
                    strokeOpacity={Math.min(1, TICK_BASE + TICK_STEP * count)}
                    x1={x}
                    x2={x}
                    y1={0}
                    y2={HEIGHT}
                  />
                );
              })}
            </g>
          ) : null}
        </svg>
        <div
          aria-hidden="true"
          className="text-muted-foreground relative mt-1 h-4 text-xs tabular-nums"
        >
          {yearsUnder(band).map((year) => (
            <span
              className={`absolute ${yearShift(at(year))}`}
              key={year}
              style={{ left: `${at(year)}%` }}
            >
              {year}
            </span>
          ))}
        </div>
      </div>
      <figcaption className="text-muted-foreground min-h-5 text-xs">
        {lit
          ? t("overview.band.group", {
              count: lit.persons,
              name: labelOf(lit),
            })
          : t("overview.band.caption", {
              count: band.groups.reduce((sum, group) => sum + group.persons, 0),
              from: band.from,
            })}
      </figcaption>
      <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
        {band.groups.map((group) => {
          const light = {
            onPointerEnter: () => {
              setHot(group.key);
            },
            onPointerLeave: () => {
              setHot(null);
            },
          };
          const content = (
            <>
              <span
                className="size-2 rounded-full"
                data-slot="band-swatch"
                {...seriesOf(band, group)}
              />
              {labelOf(group)}
              <span className="tabular-nums">
                {group.persons.toLocaleString(locale)}
              </span>
            </>
          );
          const className =
            "text-muted-foreground inline-flex items-center gap-1.5 no-underline";
          // The rest is everyone else, a group no list can show as it is.
          if (group.kind === "other") {
            return (
              <li key={group.key}>
                <span
                  className={className}
                  data-lit={hot === group.key ? "" : undefined}
                  {...light}
                >
                  {content}
                </span>
              </li>
            );
          }
          return (
            <DrillSource key={group.key} slot={bandSlot(group)}>
              <li>
                <a
                  className={`${className} hover:text-foreground`}
                  data-lit={hot === group.key ? "" : undefined}
                  href={
                    group.founderId
                      ? formatRoute({ id: group.founderId, view: "family" })
                      : personsHref()
                  }
                  onBlur={() => {
                    setHot(null);
                  }}
                  onClick={(event) => {
                    followGroup(group, isNarrowed, event);
                  }}
                  onFocus={() => {
                    setHot(group.key);
                  }}
                  {...light}
                >
                  {content}
                </a>
              </li>
            </DrillSource>
          );
        })}
      </ul>
      {showUndated && band.undated > 0 ? (
        <p className="text-muted-foreground text-xs">
          {t("overview.band.undated", { count: band.undated })}
        </p>
      ) : null}
    </figure>
  );
};
