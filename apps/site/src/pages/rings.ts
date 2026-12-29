import { html } from "../html";
import type { Markup } from "../html";

/** The size of each circle against the outermost one. */
const RING_SIZES = [1, 0.84, 0.685, 0.536, 0.396, 0.272] as const;
/** How far a ring drops for every unit it is smaller, as in the mark. */
const RING_DROP = 10 / 18;

const percent = (share: number): string => `${(share * 100).toFixed(2)}%`;

/**
 * The mark's growth rings as circles of paper laid on each other, behind the
 * headline of the start page and in the pictures for shared links. Decoration
 * only, so it has no words.
 */
export const rings = (): Markup => html`
  <div class="hero-rings" aria-hidden="true">
    ${RING_SIZES.map((size, index) => {
      const top = ((1 - size) / 2) * (1 + RING_DROP);
      return html`<span
        style="--ring: ${index}; width: ${percent(size)}; top: ${percent(top)}"
      ></span>`;
    })}
  </div>
`;
