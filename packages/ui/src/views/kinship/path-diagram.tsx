import { buildPathDiagram } from "@urahn/core";
import type {
  DiagramCoupleLink,
  DiagramParentLink,
  DiagramPerson,
  PathDiagram,
  Relation,
} from "@urahn/core";
import { ChevronsUpDownIcon } from "lucide-react";
import { useMemo, useState } from "react";
import type { CSSProperties } from "react";

import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useIsMobile } from "../../lib/use-media-query";
import { findFolds } from "./fold";
import type { Fold } from "./fold";
import { Tile } from "./path-tile";
import { RouteList } from "./route";

/*
 * The path is drawn on a grid of fixed rows, one per generation, so every
 * line can be placed with arithmetic alone: no measuring, no second pass.
 * Columns share the width; a person fills their cell but for its padding.
 */
const TILE_REM = 5.5;
const ROW_GAP_REM = 2.75;
const ROW_REM = TILE_REM + ROW_GAP_REM;
const CELL_PAD_REM = 0.75;
/** Below this a column scrolls sideways instead of squeezing the names. */
const MIN_COLUMN_REM = 9;
const MAX_COLUMN_REM = 15;
const NARROW_MIN_COLUMN_REM = 6.75;
const NARROW_COLUMNS = 3;
/** The band that stands for folded generations. */
const FOLD_REM = 2;
/** Room for the ∞ under which a couple's line to their child starts. */
const COUPLE_MARK_REM = 0.625;

const LINE = "bg-muted-foreground/40";
const LINE_EDGE = "border-muted-foreground/40";

const rem = (value: number): string => `${value}rem`;
/** The horizontal centre of a column, fractions between two columns. */
const centre = (column: number, columns: number): string =>
  `${((column + 0.5) / columns) * 100}%`;

/**
 * Where each row stands once long straight runs are folded: `null` for a
 * folded row, and the band each fold takes instead.
 */
interface Layout {
  columns: number;
  top: (number | null)[];
  bands: { fold: Fold; top: number }[];
  height: number;
  placed: Map<string, DiagramPerson>;
}

const layOut = (diagram: PathDiagram, folds: Fold[]): Layout => {
  const top: (number | null)[] = [];
  const bands: Layout["bands"] = [];
  let y = 0;
  for (let row = 0; row < diagram.rows; row += 1) {
    const fold = folds.find(
      (candidate) => row >= candidate.fromRow && row <= candidate.toRow
    );
    if (fold) {
      top.push(null);
      if (row === fold.fromRow) {
        bands.push({ fold, top: y });
        y += FOLD_REM + ROW_GAP_REM;
      }
    } else {
      top.push(y);
      y += ROW_REM;
    }
  }
  return {
    bands,
    columns: diagram.columns,
    height: y - ROW_GAP_REM,
    placed: new Map(diagram.persons.map((person) => [person.personId, person])),
    top,
  };
};

/** Where a row stands; `null` where it is folded away. */
const topOf = (layout: Layout, row: number): number | null =>
  layout.top[row] ?? null;

interface LinkProps<L> {
  link: L;
  layout: Layout;
}

const Segment = ({ style }: { style: CSSProperties }) => (
  <span aria-hidden="true" className={`${LINE} absolute w-px`} style={style} />
);

/**
 * From the parent (or the couple's line) down to the child: straight where
 * they stand in one column, else down, across and down with a rounded bend.
 */
const ParentLine = ({ link, layout }: LinkProps<DiagramParentLink>) => {
  const { t } = useTranslation("kinship");
  const child = layout.placed.get(link.childId);
  const parentTop = topOf(layout, link.from.row);
  const childTop = child ? topOf(layout, child.row) : null;
  // A link into or out of a folded run is drawn by the fold.
  if (!child || parentTop === null || childTop === null) {
    return null;
  }
  const { columns } = layout;
  const fromCouple = link.parentIds.length !== 1;
  const top =
    parentTop + (fromCouple ? TILE_REM / 2 + COUPLE_MARK_REM : TILE_REM);
  const bottom = childTop;
  const bend = bottom - ROW_GAP_REM / 2;
  const x1 = centre(link.from.column, columns);
  const x2 = centre(child.column, columns);
  const straight = link.from.column === child.column;
  const leftward = child.column < link.from.column;
  const labelTop = straight ? (top + bottom) / 2 : (bend + bottom) / 2;
  const label = link.relation ? (
    <span
      className="border-warning/40 bg-warning-soft text-warning absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border px-1.5 text-[0.6875rem] leading-4 whitespace-nowrap"
      style={{ left: x2, top: rem(labelTop) }}
    >
      {t(`domain:parentRelation.${link.relation}`)}
    </span>
  ) : null;
  if (straight) {
    return (
      <>
        <Segment
          style={{ height: rem(bottom - top), left: x1, top: rem(top) }}
        />
        {label}
      </>
    );
  }
  return (
    <>
      <Segment style={{ height: rem(bend - top), left: x1, top: rem(top) }} />
      <span
        aria-hidden="true"
        className={`${LINE_EDGE} absolute border-t ${leftward ? "rounded-tl-lg border-l" : "rounded-tr-lg border-r"}`}
        style={{
          height: rem(bottom - bend),
          left: leftward ? x2 : x1,
          right: `calc(100% - ${leftward ? x1 : x2} - 1px)`,
          top: rem(bend),
        }}
      />
      {label}
    </>
  );
};

/** Between two partners at the height of their middle, with ∞ on it. */
const CoupleLine = ({ link, layout }: LinkProps<DiagramCoupleLink>) => {
  const { t } = useTranslation("kinship");
  const from = layout.placed.get(link.fromId);
  const to = layout.placed.get(link.toId);
  const rowTop = from ? topOf(layout, from.row) : null;
  if (!(from && to) || rowTop === null) {
    return null;
  }
  const { columns } = layout;
  const left = Math.min(from.column, to.column);
  const right = Math.max(from.column, to.column);
  const y = rem(rowTop + TILE_REM / 2);
  return (
    <>
      <span
        aria-hidden="true"
        className={`${LINE_EDGE} absolute border-t ${link.dissolved ? "border-dashed" : ""}`}
        style={{
          left: `calc(${((left + 1) / columns) * 100}% - ${rem(CELL_PAD_REM)})`,
          right: `calc(${100 - (right / columns) * 100}% - ${rem(CELL_PAD_REM)})`,
          top: y,
        }}
      />
      <span
        className={`bg-surface text-muted-foreground absolute -translate-x-1/2 -translate-y-1/2 px-0.5 text-sm leading-none ${link.dissolved ? "opacity-60" : ""}`}
        style={{ left: centre((left + right) / 2, columns), top: y }}
      >
        <span aria-hidden="true">∞</span>
        <span className="sr-only">{t("path.partnerLink")}</span>
      </span>
    </>
  );
};

interface BandProps {
  band: Layout["bands"][number];
  columns: number;
  onOpen: () => void;
}

/** Folded generations: a dotted line and how many stand on it. */
const Band = ({ band, columns, onOpen }: BandProps) => {
  const { t } = useTranslation("kinship");
  const { fold } = band;
  const count = fold.toRow - fold.fromRow + 1;
  const x = centre(fold.column, columns);
  return (
    <>
      <span
        aria-hidden="true"
        className={`${LINE_EDGE} absolute border-l border-dashed`}
        style={{
          height: rem(FOLD_REM + 2 * ROW_GAP_REM),
          left: x,
          top: rem(band.top - ROW_GAP_REM),
        }}
      />
      <button
        className="border-border bg-elevated text-muted-foreground hover:text-foreground hover:border-input absolute z-10 flex -translate-x-1/2 items-center gap-1 rounded-full border px-2.5 text-xs font-medium whitespace-nowrap shadow-[0_1px_2px_var(--urahn-shadow-near)] transition-[color,border-color,scale] active:scale-[0.97]"
        onClick={onOpen}
        style={{ height: rem(FOLD_REM), left: x, top: rem(band.top) }}
        type="button"
      >
        <ChevronsUpDownIcon aria-hidden="true" className="size-3.5" />
        {t("path.folded", { count })}
      </button>
    </>
  );
};

/**
 * The exact path between A and B: one row per generation, the oldest on
 * top, couples side by side. Long or winding paths keep their shape; a
 * long straight line folds its middle, and where the columns do not fit,
 * the drawing scrolls sideways on its surface.
 */
export const PathDiagramView = ({ relation }: { relation: Relation }) => {
  const { t } = useTranslation("kinship");
  const labels = useLabels();
  const diagram = useMemo(() => buildPathDiagram(relation), [relation]);
  const folds = useMemo(() => findFolds(diagram), [diagram]);
  const [open, setOpen] = useState(false);
  const layout = useMemo(
    () => layOut(diagram, open ? [] : folds),
    [diagram, folds, open]
  );
  const narrow = useIsMobile();
  const { columns } = diagram;
  const label = t("path.label", {
    a: labels.person(diagram.fromId),
    b: labels.person(diagram.toId),
  });
  // A phone holds three columns; a wider path is read as a list of steps.
  if (narrow && columns > NARROW_COLUMNS) {
    return <RouteList diagram={diagram} label={label} />;
  }
  const minColumn = narrow ? NARROW_MIN_COLUMN_REM : MIN_COLUMN_REM;
  const cell = (column: number): CSSProperties => ({
    left: `calc(${(column / columns) * 100}% + ${rem(CELL_PAD_REM)})`,
    width: `calc(${100 / columns}% - ${rem(2 * CELL_PAD_REM)})`,
  });
  return (
    <div className="relative">
      <div
        className="bg-surface border-border urahn-scroll overflow-x-auto rounded-2xl border px-2 py-6 md:px-6 md:py-8"
        data-ring="inset"
      >
        <div
          className="relative mx-auto"
          style={{
            height: rem(layout.height),
            minWidth: rem(columns * minColumn),
            width: `min(100%, ${rem(columns * MAX_COLUMN_REM)})`,
          }}
        >
          {diagram.links.map((link) =>
            link.kind === "couple" ? (
              <CoupleLine
                key={`${link.fromId}~${link.toId}`}
                layout={layout}
                link={link}
              />
            ) : (
              <ParentLine
                key={`${link.childId}^`}
                layout={layout}
                link={link}
              />
            )
          )}
          {layout.bands.map((band) => (
            <Band
              band={band}
              columns={columns}
              key={band.fold.fromRow}
              onOpen={() => {
                setOpen(true);
              }}
            />
          ))}
          <ol aria-label={label} className="m-0 p-0">
            {diagram.persons.map((person) => {
              const top = topOf(layout, person.row);
              return top === null ? null : (
                <li
                  className="absolute flex min-w-0 list-none"
                  key={person.personId}
                  style={{
                    ...cell(person.column),
                    height: rem(TILE_REM),
                    top: rem(top),
                  }}
                >
                  <Tile person={person} />
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      {open && folds.length > 0 ? (
        <button
          className="text-muted-foreground hover:text-foreground absolute end-3 top-3 flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium"
          onClick={() => {
            setOpen(false);
          }}
          type="button"
        >
          <ChevronsUpDownIcon aria-hidden="true" className="size-3.5" />
          {t("path.fold")}
        </button>
      ) : null}
    </div>
  );
};
