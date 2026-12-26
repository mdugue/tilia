import { PERSON_BOX } from "../../family/person-size";
import { childSlot, computeImplex } from "./implex";
import type {
  AhnentafelSlots,
  PedigreeBox,
  PedigreeLayout,
  PedigreeLink,
} from "./types";

export const PEDIGREE_DEFAULTS = {
  boxHeight: PERSON_BOX.height,
  boxWidth: PERSON_BOX.width,
  columnGap: 32,
  rowGap: 8,
} as const;

const HALF = 2;
const MARGIN = 8;
/**
 * So many boxes stand under each other in full size: about a window full.
 * A generation with more of them has smaller ones, so that a chart of twelve
 * generations is hardly higher than one of five, and is read by going nearer.
 */
const FULL_SIZE = 14;
/** Smaller than this no box gets, however many there are. */
const LEAST_SCALE = 0.1;

const isDrawn = (
  slots: AhnentafelSlots,
  sosa: number,
  places: boolean
): boolean =>
  (slots[sosa] ?? null) !== null ||
  (places && (slots[childSlot(sosa)] ?? null) !== null);

/** How large the boxes of each generation are, never larger than nearer ones. */
const scalesOf = (
  slots: AhnentafelSlots,
  generations: number,
  places: boolean
): number[] => {
  const scales: number[] = [];
  let scale = 1;
  for (let generation = 0; generation <= generations; generation += 1) {
    const first = HALF ** generation;
    let count = 0;
    for (let sosa = first; sosa < first * HALF; sosa += 1) {
      count += isDrawn(slots, sosa, places) ? 1 : 0;
    }
    scale = Math.max(LEAST_SCALE, Math.min(scale, FULL_SIZE / count));
    scales.push(scale);
  }
  return scales;
};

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
 * twice as tall as what it shows. A generation of many has smaller boxes. With `places` (the tree is being edited)
 * an empty slot next to a known child is drawn too, so it can be filled.
 */
export const computePedigreeLayout = (
  slots: AhnentafelSlots,
  generations: number,
  places: boolean
): PedigreeLayout => {
  const sizes = PEDIGREE_DEFAULTS;
  const scales = scalesOf(slots, generations, places);
  const scaleOf = (generation: number): number => scales[generation] ?? 1;
  /** Where each column begins. */
  const columns = [0];
  for (const [generation, scale] of scales.entries()) {
    columns.push(
      (columns[generation] ?? 0) + (sizes.boxWidth + sizes.columnGap) * scale
    );
  }
  const rowHeight = (generation: number): number =>
    (sizes.boxHeight + sizes.rowGap) * scaleOf(generation);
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
    free[generation] = Math.max(
      free[generation] ?? 0,
      box.y + rowHeight(generation)
    );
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
    const scale = scaleOf(generation);
    const height = sizes.boxHeight * scale;
    const middleOf = (parent: number | undefined): number => {
      const box = boxes.get(parent ?? 0);
      return box ? box.y + box.height / HALF : height / HALF;
    };
    const wanted =
      (middleOf(parents[0]) + middleOf(parents.at(-1)) - height) / HALF;
    const floor = free[generation] ?? 0;
    const y = Math.max(wanted, floor);
    boxes.set(sosa, {
      childId: slots[childSlot(sosa)] ?? null,
      height,
      implex: implex.get(sosa) ?? null,
      personId: slots[sosa] ?? null,
      scale,
      sosa,
      width: sizes.boxWidth * scale,
      x: columns[generation] ?? 0,
      y,
    });
    free[generation] = y + rowHeight(generation);
    if (y > wanted) {
      for (const parent of parents) {
        moveDown(parent, generation + 1, y - wanted);
      }
    }
  };
  place(1, 0);

  const links: PedigreeLink[] = [];
  let height = 0;
  let width = 0;
  for (const box of boxes.values()) {
    const child = boxes.get(childSlot(box.sosa));
    if (box.sosa > 1 && child) {
      links.push(linkBetween(child, box));
    }
    width = Math.max(width, box.x + box.width);
    height = Math.max(height, box.y + box.height);
  }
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
