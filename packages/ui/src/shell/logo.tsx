import { useId } from "react";

import {
  MARK_CENTER,
  MARK_CORE,
  MARK_RINGS,
  MARK_TONES,
  MARK_VIEW_BOX,
} from "../brand/mark";

const PERCENT = 100;
const CORE_TONE = MARK_TONES[MARK_RINGS.length] ?? 1;

/** Opaque tone: a share of the text colour mixed into the page background. */
const toneColor = (tone: number): string =>
  `color-mix(in srgb, currentColor ${tone * PERCENT}%, var(--ui-background))`;

/**
 * Urahn mark: growth rings as opaque layers, each one step stronger than
 * the ring around it, the outer ring thinner. The same drawing at every
 * size and on every platform (see `brand/mark.ts`); `detailed` adds a faint
 * shadow under every layer, meant for 48 px and up.
 */
export const Logo = ({
  className = "size-6",
  detailed = false,
}: {
  className?: string;
  detailed?: boolean;
}) => {
  const shadowId = useId();
  const shadow = detailed ? `url(#${shadowId})` : undefined;
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox={`0 0 ${MARK_VIEW_BOX} ${MARK_VIEW_BOX}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      {detailed ? (
        <defs>
          <filter height="160%" id={shadowId} width="160%" x="-30%" y="-30%">
            <feDropShadow
              dx="0"
              dy="0.7"
              floodColor="var(--ui-foreground)"
              floodOpacity="0.3"
              stdDeviation="0.75"
            />
          </filter>
        </defs>
      ) : null}
      {MARK_RINGS.map((ring, index) => (
        <circle
          cx={MARK_CENTER}
          cy={ring.cy}
          filter={index > 0 ? shadow : undefined}
          key={ring.radius}
          r={ring.radius - ring.stroke / 2}
          stroke={toneColor(MARK_TONES[index] ?? 1)}
          strokeWidth={ring.stroke}
        />
      ))}
      <circle
        cx={MARK_CENTER}
        cy={MARK_CORE.cy}
        fill={toneColor(CORE_TONE)}
        filter={shadow}
        r={MARK_CORE.radius}
      />
    </svg>
  );
};
