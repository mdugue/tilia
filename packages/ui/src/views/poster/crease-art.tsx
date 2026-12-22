import { columnName } from "./paper";
import type { Panels } from "./paper";

/* What a sheet to fold shows of its creases: on paper, and over the preview. */

/** Where the creases are, on the edge of the front: short marks to fold at. */
const MARK_LENGTH = 4;
const MARK_WIDTH = 0.2;
const PANEL_NAME = 4;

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
  const down = Array.from(
    { length: columns - 1 },
    (_, index) => ((index + 1) * width) / columns
  );
  const across = Array.from(
    { length: rows - 1 },
    (_, index) => ((index + 1) * height) / rows
  );
  const inset = MARK_LENGTH + PANEL_NAME / 2 + 1;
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
    {Array.from({ length: columns - 1 }, (_, index) => {
      const x = ((index + 1) * width) / columns;
      return <line key={`x${x}`} x1={x} x2={x} y1={0} y2={height} />;
    })}
    {Array.from({ length: rows - 1 }, (_, index) => {
      const y = ((index + 1) * height) / rows;
      return <line key={`y${y}`} x1={0} x2={width} y1={y} y2={y} />;
    })}
  </g>
);
