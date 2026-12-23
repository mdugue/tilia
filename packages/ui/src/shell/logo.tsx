import { useId } from "react";

import { MARK, MARK_PIXEL, MARK_TONES, MARK_TONES_SMALL } from "../brand/mark";

const PERCENT = 100;

/** Opaque tone: a share of the text colour mixed into the page background. */
const toneColor = (tone = 1): string =>
  `color-mix(in srgb, currentColor ${tone * PERCENT}%, var(--ui-background))`;

/** The small drawing is 16 units large and has 2 units of air around it. */
const PIXEL_INSET = 2;

/**
 * Urahn mark: growth rings as opaque layers, each one step stronger than
 * the ring around it, the outer ring thinner (see `brand/mark.ts`). It is
 * drawn for a 20 px slot, where every edge falls on a whole pixel; `detailed`
 * takes the full drawing, edge to edge so that it lines up with the text
 * below it, with a faint shadow under every layer, meant for 32 px and up.
 */
export const Logo = ({
  className = "size-5",
  detailed = false,
}: {
  className?: string;
  detailed?: boolean;
}) => {
  const shadowId = useId();
  const shadow = detailed ? `url(#${shadowId})` : undefined;
  const { center, core, diameter, rings } = detailed ? MARK : MARK_PIXEL;
  const tones = detailed ? MARK_TONES : MARK_TONES_SMALL;
  const inset = center - diameter / 2 - (detailed ? 0 : PIXEL_INSET);
  const edge = (center - inset) * 2;
  return (
    <svg
      aria-hidden="true"
      className={className}
      overflow="visible"
      fill="none"
      viewBox={`${inset} ${inset} ${edge} ${edge}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      {detailed ? (
        <defs>
          <filter height="160%" id={shadowId} width="160%" x="-30%" y="-30%">
            <feDropShadow
              dx="0"
              dy="0.5"
              floodColor="#000000"
              floodOpacity="0.28"
              stdDeviation="0.6"
            />
          </filter>
        </defs>
      ) : null}
      {rings.map((ring, index) => (
        <circle
          cx={center}
          cy={ring.cy}
          filter={index > 0 ? shadow : undefined}
          key={ring.radius}
          r={ring.radius - ring.stroke / 2}
          stroke={toneColor(tones[index])}
          strokeWidth={ring.stroke}
        />
      ))}
      <circle
        cx={center}
        cy={core.cy}
        fill={toneColor(tones[rings.length])}
        filter={shadow}
        r={core.radius}
      />
    </svg>
  );
};
