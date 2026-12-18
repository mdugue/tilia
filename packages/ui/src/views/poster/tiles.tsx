import { useId } from "react";

import { useTranslation } from "../../i18n";
import { PosterArt } from "./art";
import type { PosterStyle } from "./art";
import type { PosterLayout } from "./layout";
import { tileName } from "./paper";
import type { PaperFit, TilePlan } from "./paper";

const MARK = "#000000";
const MARK_LENGTH = 5;
const MARK_GAP = 1.5;
const NOT_ID = /[^a-z0-9]/giu;

export interface Tile {
  column: number;
  row: number;
  /** Where the sheet's drawing starts on the poster. */
  x: number;
  y: number;
}

export const tilesOf = (plan: TilePlan): Tile[] => {
  const tiles: Tile[] = [];
  for (let row = 0; row < plan.rows; row += 1) {
    for (let column = 0; column < plan.columns; column += 1) {
      tiles.push({ column, row, x: column * plan.stepX, y: row * plan.stepY });
    }
  }
  return tiles;
};

/** The sheets drawn over the preview: their borders and names. */
export const TileGrid = ({ plan }: { plan: TilePlan }) => (
  <g pointerEvents="none">
    {tilesOf(plan).map((tile) => (
      <g key={`${tile.column}:${tile.row}`}>
        <rect
          fill="none"
          height={plan.areaHeight}
          stroke="#d9411f"
          strokeDasharray="4 3"
          strokeWidth={1}
          width={plan.areaWidth}
          x={tile.x}
          y={tile.y}
        />
        <text
          fill="#d9411f"
          fontFamily="system-ui, sans-serif"
          fontSize={9}
          x={tile.x + 4}
          y={tile.y + 11}
        >
          {tileName(tile.column, tile.row)}
        </text>
      </g>
    ))}
  </g>
);

/**
 * Crop marks of one sheet. Every sheet gets corner marks at the edge of its
 * drawing; a sheet that is laid over a neighbour is cut there, the
 * neighbour shows with short ticks where the next sheet's edge must lie.
 */
type Stroke = [number, number, number, number];

export const marksOf = (
  plan: TilePlan,
  tile: Tile
): { corners: Stroke[]; ticks: Stroke[] } => {
  const { margin, areaWidth, areaHeight, overlap } = plan;
  const right = margin + areaWidth;
  const bottom = margin + areaHeight;
  const corners: Stroke[] = [];
  for (const x of [margin, right]) {
    corners.push(
      [x, 0, x, margin - MARK_GAP],
      [x, bottom + MARK_GAP, x, plan.sheetHeight]
    );
  }
  for (const y of [margin, bottom]) {
    corners.push(
      [0, y, margin - MARK_GAP, y],
      [right + MARK_GAP, y, plan.sheetWidth, y]
    );
  }
  const ticks: Stroke[] = [];
  if (tile.column < plan.columns - 1) {
    const x = right - overlap;
    ticks.push(
      [x, margin - MARK_LENGTH, x, margin - MARK_GAP],
      [x, bottom + MARK_GAP, x, bottom + MARK_LENGTH]
    );
  }
  if (tile.row < plan.rows - 1) {
    const y = bottom - overlap;
    ticks.push(
      [margin - MARK_LENGTH, y, margin - MARK_GAP, y],
      [right + MARK_GAP, y, right + MARK_LENGTH, y]
    );
  }
  return { corners, ticks };
};

const Marks = ({ plan, tile }: { plan: TilePlan; tile: Tile }) => {
  const { corners, ticks } = marksOf(plan, tile);
  return (
    <g stroke={MARK} strokeWidth={0.2}>
      {corners.map(([x1, y1, x2, y2]) => (
        <line
          key={`c${x1}:${y1}:${x2}:${y2}`}
          x1={x1}
          x2={x2}
          y1={y1}
          y2={y2}
        />
      ))}
      {ticks.map(([x1, y1, x2, y2]) => (
        <line
          key={`t${x1}:${y1}:${x2}:${y2}`}
          strokeDasharray="1 0.8"
          x1={x1}
          x2={x2}
          y1={y1}
          y2={y2}
        />
      ))}
    </g>
  );
};

const pageStyle = (plan: TilePlan) => ({
  breakAfter: "page" as const,
  height: `${plan.sheetHeight}mm`,
  overflow: "hidden",
  position: "relative" as const,
  width: `${plan.sheetWidth}mm`,
});

/**
 * The print of a poster split onto sheets: first a page that shows how the
 * sheets fit together and how to join them, then one page per sheet with
 * its part of the poster, crop marks and its name.
 */
export const PosterTiles = ({
  layout,
  style,
  fit,
  plan,
}: {
  layout: PosterLayout;
  style: PosterStyle;
  fit: PaperFit;
  plan: TilePlan;
}) => {
  const { t } = useTranslation("poster");
  const symbol = `poster-art-${useId().replaceAll(NOT_ID, "")}`;
  const tiles = tilesOf(plan);
  const overviewScale = Math.min(
    (plan.sheetWidth - 2 * plan.margin) / fit.width,
    (plan.sheetHeight * 0.6) / fit.height
  );
  return (
    <>
      <svg
        aria-hidden="true"
        height={0}
        style={{ position: "absolute" }}
        width={0}
      >
        <defs>
          <symbol
            id={symbol}
            overflow="visible"
            viewBox={`0 0 ${fit.width} ${fit.height}`}
          >
            <PosterArt
              height={fit.height}
              layout={layout}
              scale={fit.scale}
              style={style}
              width={fit.width}
            />
          </symbol>
        </defs>
      </svg>
      <div
        style={{
          ...pageStyle(plan),
          fontFamily: "system-ui, sans-serif",
          padding: `${plan.margin}mm`,
        }}
      >
        <h1 style={{ fontSize: "16pt", margin: "0 0 4mm" }}>
          {t("tiles.heading", { title: style.title })}
        </h1>
        <svg
          height={`${fit.height * overviewScale}mm`}
          viewBox={`0 0 ${fit.width} ${fit.height}`}
          width={`${fit.width * overviewScale}mm`}
        >
          <use height={fit.height} href={`#${symbol}`} width={fit.width} />
          <TileGrid plan={plan} />
        </svg>
        <ol
          style={{
            fontSize: "10pt",
            lineHeight: 1.5,
            margin: "5mm 0 0",
            paddingInlineStart: "5mm",
          }}
        >
          <li>{t("tiles.step1")}</li>
          <li>{t("tiles.step2")}</li>
          <li>{t("tiles.step3", { overlap: plan.overlap / 10 })}</li>
        </ol>
      </div>
      {tiles.map((tile) => (
        <div key={`${tile.column}:${tile.row}`} style={pageStyle(plan)}>
          <svg
            height={`${plan.sheetHeight}mm`}
            viewBox={`0 0 ${plan.sheetWidth} ${plan.sheetHeight}`}
            width={`${plan.sheetWidth}mm`}
          >
            <svg
              height={plan.areaHeight}
              viewBox={`${tile.x} ${tile.y} ${plan.areaWidth} ${plan.areaHeight}`}
              width={plan.areaWidth}
              x={plan.margin}
              y={plan.margin}
            >
              <use height={fit.height} href={`#${symbol}`} width={fit.width} />
            </svg>
            <Marks plan={plan} tile={tile} />
            <text
              fill={MARK}
              fontFamily="system-ui, sans-serif"
              fontSize={2.6}
              textAnchor="middle"
              x={plan.sheetWidth / 2}
              y={plan.sheetHeight - plan.margin / 2 + 1}
            >
              {t("tiles.label", {
                column: tile.column + 1,
                columns: plan.columns,
                name: tileName(tile.column, tile.row),
                row: tile.row + 1,
                rows: plan.rows,
              })}
            </text>
          </svg>
        </div>
      ))}
    </>
  );
};
