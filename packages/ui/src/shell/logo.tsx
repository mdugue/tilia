import { useId } from "react";

interface Ring {
  radius: number;
  /** Share of the text colour mixed into the page background. */
  tone: number;
  width: number;
}

/** Every ring touches this line at the bottom, like growth rings from one point. */
const BASELINE = 58;
const CENTER = 32;
const FULL_TONE = 100;

const DETAILED = {
  dot: 5.7,
  rings: [
    { radius: 26, tone: 22, width: 3.4 },
    { radius: 19.4, tone: 48, width: 4.1 },
    { radius: 12.6, tone: 78, width: 4.8 },
  ],
} as const satisfies { dot: number; rings: readonly Ring[] };

/** Two heavier rings: the three-ring mark closes up below about 24 px. */
const COMPACT = {
  dot: 6.6,
  rings: [
    { radius: 26, tone: 48, width: 4.8 },
    { radius: 15.2, tone: 78, width: 5.8 },
  ],
} as const satisfies { dot: number; rings: readonly Ring[] };

const toneColor = (tone: number): string =>
  `color-mix(in srgb, currentColor ${tone}%, var(--ui-background))`;

/**
 * Urahn mark: growth rings as opaque layers, each one step stronger than
 * the ring below it. `detailed` is the three-ring drawing with a faint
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
  const { dot, rings } = detailed ? DETAILED : COMPACT;
  const shadow = detailed ? `url(#${shadowId})` : undefined;
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 64 64"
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
      {rings.map((ring, index) => (
        <circle
          cx={CENTER}
          cy={BASELINE - ring.radius}
          filter={index > 0 ? shadow : undefined}
          key={ring.radius}
          r={ring.radius - ring.width / 2}
          stroke={toneColor(ring.tone)}
          strokeWidth={ring.width}
        />
      ))}
      <circle
        cx={CENTER}
        cy={BASELINE - dot}
        fill={toneColor(FULL_TONE)}
        filter={shadow}
        r={dot}
      />
    </svg>
  );
};
