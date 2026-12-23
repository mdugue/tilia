import type { CSSProperties } from "react";

/** How wide each circle is, as a share of the outermost one. */
const RING_SIZES = [1, 0.84, 0.685, 0.536, 0.396, 0.272];
/** How far a circle drops for every unit it is smaller, as in the mark. */
const RING_DROP = 10 / 18;
const PERCENT = 100;

const ringStyle = (
  size: number,
  index: number
): CSSProperties & Record<"--ring", number> => ({
  "--ring": index,
  top: `${((1 - size) / 2) * (1 + RING_DROP) * PERCENT}%`,
  width: `${size * PERCENT}%`,
});

/**
 * The growth rings of the mark as circles of paper, a picture to stand
 * behind a greeting, cut off at the edges of what it stands in. Size, place
 * and paper are in `styles.css` (`[data-slot="paper-rings"]`).
 */
export const PaperRings = () => (
  <div aria-hidden="true" data-slot="paper-rings">
    <div>
      {RING_SIZES.map((size, index) => (
        <span key={size} style={ringStyle(size, index)} />
      ))}
    </div>
  </div>
);
