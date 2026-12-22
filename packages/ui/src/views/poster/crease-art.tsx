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
            <line key={`${x}:${y}`} x1={x} x2={x} y1={y} y2={y + MARK_LENGTH} />
          ))
        )}
        {across.flatMap((y) =>
          [0, width - MARK_LENGTH].map((x) => (
            <line key={`${x}:${y}`} x1={x} x2={x + MARK_LENGTH} y1={y} y2={y} />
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
            <text
              key={`${column}:${y}`}
              x={((column + 0.5) * width) / columns}
              y={y}
            >
              {columnName(column)}
            </text>
          ))
        )}
        {Array.from({ length: rows }, (_, row) =>
          [inset, width - inset].map((x) => (
            <text key={`${row}:${x}`} x={x} y={((row + 0.5) * height) / rows}>
              {row + 1}
            </text>
          ))
        )}
      </g>
    </g>
  );
};

const CREASE = "#d9411f";

/** The creases over the preview: where it is folded, not part of a file. */
export const CreaseLines = ({
  panels: { columns, rows },
  width,
  height,
}: {
  panels: Panels;
  width: number;
  height: number;
}) => (
  <g
    opacity={0.7}
    pointerEvents="none"
    stroke={CREASE}
    strokeDasharray="3 3"
    strokeWidth={0.4}
  >
    {creasesOf(columns, width).map((x) => (
      <line key={`x${x}`} x1={x} x2={x} y1={0} y2={height} />
    ))}
    {creasesOf(rows, height).map((y) => (
      <line key={`y${y}`} x1={0} x2={width} y1={y} y2={y} />
    ))}
  </g>
);
