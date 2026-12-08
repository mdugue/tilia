import { childSlot, computeImplex } from "./implex";
import { slotGeneration } from "./nav";
import type {
  AhnentafelSlots,
  PedigreeBox,
  PedigreeLayout,
  PedigreeLink,
} from "./types";

export const PEDIGREE_DEFAULTS = {
  boxHeight: 44,
  boxWidth: 208,
  columnGap: 28,
  rowGap: 8,
} as const;

const HALF = 2;
const MARGIN = 8;

const isDrawn = (
  slots: AhnentafelSlots,
  sosa: number,
  places: boolean
): boolean =>
  (slots[sosa] ?? null) !== null ||
  (places && (slots[childSlot(sosa)] ?? null) !== null);

const linkBetween = (child: PedigreeBox, parent: PedigreeBox): PedigreeLink => {
  const from = { x: child.x + child.width, y: child.y + child.height / HALF };
  const to = { x: parent.x, y: parent.y + parent.height / HALF };
  const middle = (from.x + to.x) / HALF;
  return {
    points: [from, { x: middle, y: from.y }, { x: middle, y: to.y }, to],
    toSosa: parent.sosa,
  };
};

/**
 * Left-to-right pedigree: one column per generation, the root on the left,
 * the father above the mother. Every box is centred on its parents, and a
 * branch takes only the rows it needs: an ancestor without known parents
 * leaves no room for them, so a tree that is known on one side only is not
 * twice as tall as what it shows. With `places` (the tree is being edited)
 * an empty slot next to a known child is drawn too, so it can be filled.
 */
export const computePedigreeLayout = (
  slots: AhnentafelSlots,
  generations: number,
  places: boolean
): PedigreeLayout => {
  const sizes = PEDIGREE_DEFAULTS;
  const rowHeight = sizes.boxHeight + sizes.rowGap;
  const implex = computeImplex(slots);
  const boxes = new Map<number, PedigreeBox>();
  /** The first free place in each column. */
  const free = Array.from({ length: generations + 1 }, () => 0);

  const moveDown = (sosa: number, generation: number, by: number): void => {
    const box = boxes.get(sosa);
    if (!box) {
      return;
    }
    box.y += by;
    free[generation] = Math.max(free[generation] ?? 0, box.y + rowHeight);
    moveDown(sosa * HALF, generation + 1, by);
    moveDown(sosa * HALF + 1, generation + 1, by);
  };

  // Parents first, then the child between them. Where that is above what
  // the column already holds, the whole branch moves down: every column it
  // touches was last filled by this branch, so nothing behind it collides.
  const place = (sosa: number, generation: number): void => {
    const parents =
      generation < generations
        ? [sosa * HALF, sosa * HALF + 1].filter((parent) =>
            isDrawn(slots, parent, places)
          )
        : [];
    for (const parent of parents) {
      place(parent, generation + 1);
    }
    // The father comes first, so the first and the last parent span them.
    const first = boxes.get(parents[0] ?? 0)?.y ?? 0;
    const last = boxes.get(parents.at(-1) ?? 0)?.y ?? 0;
    const wanted = (first + last) / HALF;
    const floor = free[generation] ?? 0;
    const y = Math.max(wanted, floor);
    boxes.set(sosa, {
      childId: slots[childSlot(sosa)] ?? null,
      height: sizes.boxHeight,
      implex: implex.get(sosa) ?? null,
      personId: slots[sosa] ?? null,
      sosa,
      width: sizes.boxWidth,
      x: generation * (sizes.boxWidth + sizes.columnGap),
      y,
    });
    free[generation] = y + rowHeight;
    if (y > wanted) {
      for (const parent of parents) {
        moveDown(parent, generation + 1, y - wanted);
      }
    }
  };
  place(1, 0);

  const links: PedigreeLink[] = [];
  let columns = 1;
  let height = 0;
  for (const box of boxes.values()) {
    const child = boxes.get(childSlot(box.sosa));
    if (box.sosa > 1 && child) {
      links.push(linkBetween(child, box));
    }
    columns = Math.max(columns, slotGeneration(box.sosa) + 1);
    height = Math.max(height, box.y + box.height);
  }
  const width = columns * sizes.boxWidth + (columns - 1) * sizes.columnGap;
  return {
    bounds: {
      height: height + MARGIN * HALF,
      minX: -MARGIN,
      minY: -MARGIN,
      width: width + MARGIN * HALF,
    },
    boxes: [...boxes.values()].toSorted((a, b) => a.sosa - b.sosa),
    generations,
    links,
  };
};
