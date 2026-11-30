import { computeImplex } from "./implex";
import type {
  AhnentafelSlots,
  PedigreeBox,
  PedigreeLayout,
  PedigreeLink,
  PedigreeOptions,
} from "./types";

export const PEDIGREE_DEFAULTS = {
  boxHeight: 40,
  boxWidth: 172,
  columnGap: 28,
  rowGap: 6,
} as const;

const HALF = 2;
const MARGIN = 8;

type Sizes = Required<Omit<PedigreeOptions, "generations">>;

const isDrawn = (slots: AhnentafelSlots, sosa: number): boolean =>
  sosa === 1 ||
  (slots[sosa] ?? null) !== null ||
  (slots[Math.floor(sosa / HALF)] ?? null) !== null;

const linkBetween = (child: PedigreeBox, parent: PedigreeBox): PedigreeLink => {
  const from = { x: child.x + child.width, y: child.y + child.height / HALF };
  const to = { x: parent.x, y: parent.y + parent.height / HALF };
  const middle = (from.x + to.x) / HALF;
  return {
    fromSosa: child.sosa,
    points: [from, { x: middle, y: from.y }, { x: middle, y: to.y }, to],
    toSosa: parent.sosa,
  };
};

/**
 * Left-to-right pedigree: one column per generation, the root on the left.
 * The last generation defines the row grid; every other box is centred on
 * its two parent slots, the father slot above the mother slot. Slots that
 * are empty and whose child is unknown too are not drawn.
 */
export const computePedigreeLayout = (
  slots: AhnentafelSlots,
  options: PedigreeOptions
): PedigreeLayout => {
  const sizes: Sizes = { ...PEDIGREE_DEFAULTS, ...options };
  const generations = Math.max(0, Math.floor(options.generations));
  const rowHeight = sizes.boxHeight + sizes.rowGap;
  const totalHeight = HALF ** generations * rowHeight;
  const implex = computeImplex(slots);
  const boxes = new Map<number, PedigreeBox>();
  for (let generation = 0; generation <= generations; generation += 1) {
    const first = HALF ** generation;
    const slotHeight = totalHeight / first;
    for (let offset = 0; offset < first; offset += 1) {
      const sosa = first + offset;
      if (isDrawn(slots, sosa)) {
        boxes.set(sosa, {
          childId: sosa === 1 ? null : (slots[Math.floor(sosa / HALF)] ?? null),
          generation,
          height: sizes.boxHeight,
          implex: implex.get(sosa) ?? null,
          personId: slots[sosa] ?? null,
          sosa,
          width: sizes.boxWidth,
          x: generation * (sizes.boxWidth + sizes.columnGap),
          y: (offset + 1 / HALF) * slotHeight - sizes.boxHeight / HALF,
        });
      }
    }
  }
  const links: PedigreeLink[] = [];
  for (const box of boxes.values()) {
    const child = boxes.get(Math.floor(box.sosa / HALF));
    if (box.sosa > 1 && child) {
      links.push(linkBetween(child, box));
    }
  }
  const width =
    (generations + 1) * sizes.boxWidth + generations * sizes.columnGap;
  return {
    bounds: {
      height: totalHeight + MARGIN * HALF,
      minX: -MARGIN,
      minY: -MARGIN,
      width: width + MARGIN * HALF,
    },
    boxes: [...boxes.values()],
    generations,
    links,
  };
};
