/** @jsxImportSource ./draw */
import { columnName, creasesOf } from "./paper";
import type { Panels } from "./paper";

/* What a sheet to fold shows of its creases: on paper, and over the preview. */

/** Where the creases are, on the edge of the front: marks to fold at, long enough to show where a home printer leaves the edge white. */
const MARK_LENGTH = 9;
const MARK_WIDTH = 0.2;
const PANEL_NAME = 4;
/** The middle of the panels' names, from the edge. */
const PANEL_NAME_INSET = 7;

/** Marks at the creases and the panels' names in the margin. */
export const CreaseMarks = ({
  panels: { columns, rows },
  width,
  height,
  colour,
}: {
  panels: Panels;
  width: number;
  height: number;
  colour: string;
}) => {
  const down = creasesOf(columns, width);
  const across = creasesOf(rows, height);
  const inset = PANEL_NAME_INSET;
  return (
    <g pointerEvents="none">
      <g stroke={colour} strokeWidth={MARK_WIDTH}>
        {down.flatMap((x) =>
          [0, height - MARK_LENGTH].map((y) => (
            <line x1={x} x2={x} y1={y} y2={y + MARK_LENGTH} />
          ))
        )}
        {across.flatMap((y) =>
          [0, width - MARK_LENGTH].map((x) => (
            <line x1={x} x2={x + MARK_LENGTH} y1={y} y2={y} />
          ))
        )}
      </g>
      <g
        dominantBaseline="central"
        fill={colour}
        fontSize={PANEL_NAME}
        textAnchor="middle"
      >
        {Array.from({ length: columns }, (_, column) =>
          [inset, height - inset].map((y) => (
            <text x={((column + 0.5) * width) / columns} y={y}>
              {columnName(column)}
            </text>
          ))
        )}
        {Array.from({ length: rows }, (_, row) =>
          [inset, width - inset].map((x) => (
            <text x={x} y={((row + 0.5) * height) / rows}>
              {row + 1}
            </text>
          ))
        )}
      </g>
    </g>
  );
};
