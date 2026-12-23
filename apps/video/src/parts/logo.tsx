import { MARK } from "@urahn/ui/brand/mark";

import { COLOR } from "./brand";

/** On a dark ground the rings turn round: the light one in the middle. */
const TONES = {
  dark: ["#a5a4a3", "#61605f", COLOR.text],
  light: ["#61605f", "#a5a4a3", "#f3f1ec"],
} as const;

const INSET = MARK.center - MARK.diameter / 2;

/** The Urahn mark at full detail, edge to edge (packages/ui/src/brand/mark.ts). */
export const Logo = ({
  size,
  tone = "dark",
}: {
  size: number;
  tone?: keyof typeof TONES;
}) => {
  const colors = TONES[tone];
  return (
    <svg
      aria-label="Urahn"
      height={size}
      role="img"
      viewBox={`${INSET} ${INSET} ${MARK.diameter} ${MARK.diameter}`}
      width={size}
    >
      {MARK.rings.map((ring, index) => (
        <circle
          cx={MARK.center}
          cy={ring.cy}
          fill="none"
          key={ring.radius}
          r={ring.radius - ring.stroke / 2}
          stroke={colors[index]}
          strokeWidth={ring.stroke}
        />
      ))}
      <circle
        cx={MARK.center}
        cy={MARK.core.cy}
        fill={colors[MARK.rings.length]}
        r={MARK.core.radius}
      />
    </svg>
  );
};
