import type { CSSProperties } from "react";

/** How wide each circle is, as a share of the outermost one, and its tone. */
const RINGS = [
  { size: 1, tone: 0 },
  { size: 0.7, tone: 2 },
  { size: 0.4, tone: 5 },
] as const;
/** How far a circle drops for every unit it is smaller, as in the mark. */
const RING_DROP = 10 / 18;
const PERCENT = 100;

const ringStyle = (
  size: number,
  tone: number
): CSSProperties & Record<"--ring", number> => ({
  "--ring": tone,
  top: `${((1 - size) / 2) * (1 + RING_DROP) * PERCENT}%`,
  width: `${size * PERCENT}%`,
});

/**
 * The mark laid out of paper, to stand over a greeting. The place it stands
 * in gives it its width; the paper is in `styles.css`
 * (`[data-slot="paper-rings"]`).
 */
export const PaperRings = ({ className }: { className?: string }) => (
  <div aria-hidden="true" className={className} data-slot="paper-rings">
    {RINGS.map(({ size, tone }) => (
      <span key={size} style={ringStyle(size, tone)} />
    ))}
  </div>
);
