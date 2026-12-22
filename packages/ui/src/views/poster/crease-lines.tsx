import { creasesOf } from "./paper";
import type { Panels } from "./paper";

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
