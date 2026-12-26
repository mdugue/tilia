import { PERSON_BOX } from "../../family/person-size";
import { partnerWay, tidy } from "../../graph/layout/route";
import { measured } from "../../graph/layout/stack";
import type { Block } from "../../graph/layout/stack";
import { SIZES } from "../../graph/layout/types";
import { childSlot, computeImplex } from "./implex";
import { ROOT_SOSA, slotGeneration } from "./nav";
import type {
  AhnentafelSlots,
  PedigreeBox,
  PedigreeLayout,
  PedigreeLink,
  PedigreeUnion,
  Point,
} from "./types";

export const PEDIGREE_DEFAULTS = {
  boxHeight: PERSON_BOX.height,
  boxWidth: PERSON_BOX.width,
  /** Between two couples of a generation. */
  coupleGap: 24,
  /** Between two generations. */
  rowGap: 36,
} as const;

const HALF = 2;
const MARGIN = 8;
/**
 * So many couples stand beside each other in full size, about a window full:
 * everybody up to the great-grandparents.
 * A generation with more of them has smaller ones, so that a chart of twelve
 * generations is hardly wider than one of four, and is read by going nearer.
 */
const FULL_SIZE = 4;
/** Smaller than this no box gets, however many there are. */
const LEAST_SCALE = 0.1;

/** The parents of a slot as one block, or the root alone (slot 0). */
interface Couple {
  /** Whose parents they are. */
  child: number;
  block: Block;
  generation: number;
  /** The couples of the generation before, father's first. */
  parents: Couple[];
  /** Its left edge. */
  x: number;
}

const fatherOf = (sosa: number): number => sosa * HALF;
const motherOf = (sosa: number): number => sosa * HALF + 1;
const unionId = (child: number): string => `u${child}`;

const isDrawn = (
  slots: AhnentafelSlots,
  sosa: number,
  places: boolean
): boolean =>
  (slots[sosa] ?? null) !== null ||
  (places && (slots[childSlot(sosa)] ?? null) !== null);

/** Everybody as couples, from the root up. */
const couplesOf = (
  slots: AhnentafelSlots,
  generations: number,
  places: boolean
): { root: Couple; rows: Couple[][] } => {
  const rows: Couple[][] = [];
  const parentsOf = (sosa: number): number[] =>
    slotGeneration(sosa) < generations
      ? [fatherOf(sosa), motherOf(sosa)].filter((parent) =>
          isDrawn(slots, parent, places)
        )
      : [];
  const build = (members: number[], child: number): Couple => {
    const isKnown = members.some((sosa) => (slots[sosa] ?? null) !== null);
    const union = child > 0 && isKnown ? unionId(child) : null;
    const ids = members.map(String);
    const [only = ""] = ids;
    const isLone = ids.length === 1;
    const above = members
      .map((sosa) => ({ parents: parentsOf(sosa), sosa }))
      .filter(({ parents }) => parents.length > 0);
    const block = measured(
      {
        feet: new Map(union !== null && isLone ? [[only, union]] : []),
        ids,
        unions: union === null || isLone ? [] : [union],
      },
      (id) => {
        if (id.startsWith("u")) {
          return SIZES.union;
        }
        return (slots[Number(id)] ?? null) === null ? SIZES.slot : SIZES.person;
      }
    );
    const generation = slotGeneration(members[0] ?? ROOT_SOSA);
    const couple: Couple = { block, child, generation, parents: [], x: 0 };
    const row = rows[generation] ?? [];
    rows[generation] = row;
    row.push(couple);
    couple.parents = above.map(({ parents, sosa }) => build(parents, sosa));
    return couple;
  };
  return { root: build([ROOT_SOSA], 0), rows };
};

/** How large each generation is, never larger than the ones below it. */
const scalesOf = (rows: readonly Couple[][]): number[] => {
  const scales: number[] = [];
  let scale = 1;
  for (const { length } of rows) {
    scale = Math.max(LEAST_SCALE, Math.min(scale, FULL_SIZE / length));
    scales.push(scale);
  }
  return scales;
};

/** Where the line to the child leaves a couple: in the middle between them. */
const middleOf = ({ block }: Couple): number => block.width / HALF;

const middleOfMember = ({ block }: Couple, sosa: number): number =>
  block.middles.get(String(sosa)) ?? block.width / HALF;

const mean = (values: readonly number[]): number => {
  let sum = 0;
  for (const value of values) {
    sum += value;
  }
  return sum / values.length;
};

/**
 * Parents first, then the child's couple in the middle under them. Where
 * that is left of what the row already holds, the whole branch moves on:
 * every row it touches was last filled by this branch, so nothing collides.
 */
const placeAll = (root: Couple, scaleOf: (generation: number) => number) => {
  /** The first free place in each row. */
  const free: number[] = [];
  const room = ({ block, generation }: Couple): number =>
    (block.width + PEDIGREE_DEFAULTS.coupleGap) * scaleOf(generation);
  const axisOf = (couple: Couple): number =>
    couple.x + middleOf(couple) * scaleOf(couple.generation);
  const moveOn = (couple: Couple, by: number): void => {
    const { generation } = couple;
    couple.x += by;
    free[generation] = Math.max(free[generation] ?? 0, couple.x + room(couple));
    for (const parents of couple.parents) {
      moveOn(parents, by);
    }
  };
  const place = (couple: Couple): void => {
    const { generation, parents } = couple;
    for (const above of parents) {
      place(above);
    }
    const floor = free[generation] ?? 0;
    // Each of the two right under their own parents, as far as that goes.
    const wanted =
      parents.length > 0
        ? mean(
            parents.map(
              (above) =>
                axisOf(above) -
                middleOfMember(couple, above.child) * scaleOf(generation)
            )
          )
        : floor;
    couple.x = Math.max(wanted, floor);
    free[generation] = couple.x + room(couple);
    if (couple.x > wanted) {
      for (const above of parents) {
        moveOn(above, couple.x - wanted);
      }
    }
  };
  place(root);
};

/** Where the couples of each generation begin: the root at 0, older above. */
const topsOf = (
  rows: readonly Couple[][],
  scaleOf: (generation: number) => number
): number[] => {
  const tops: number[] = [];
  let top = 0;
  for (const [generation, row] of rows.entries()) {
    if (generation > 0) {
      const height = Math.max(...row.map(({ block }) => block.height));
      top -= (height + PEDIGREE_DEFAULTS.rowGap) * scaleOf(generation);
    }
    tops.push(top);
  }
  return tops;
};

/**
 * The ancestors upright, as the relatives stand: older generations above,
 * each couple one block with the father at the left (ADR 024). A couple is in
 * the middle under the parents of both, and a branch takes only the room it
 * needs. A generation of many is smaller. With `places` (the tree is being
 * edited) a missing parent of a known child is drawn too, so it can be
 * filled.
 */
export const computePedigreeLayout = (
  slots: AhnentafelSlots,
  generations: number,
  places: boolean
): PedigreeLayout => {
  const { root, rows } = couplesOf(slots, generations, places);
  const scales = scalesOf(rows);
  const scaleOf = (generation: number): number => scales[generation] ?? 1;
  placeAll(root, scaleOf);
  const tops = topsOf(rows, scaleOf);
  const implex = computeImplex(slots);
  const boxes: PedigreeBox[] = [];
  const unions: PedigreeUnion[] = [];
  const links: PedigreeLink[] = [];

  const draw = (couple: Couple, below: Couple | null): void => {
    const { block, child, generation } = couple;
    const scale = scaleOf(generation);
    const top = tops[generation] ?? 0;
    const at = ({ x, y }: Point): Point => ({
      x: couple.x + x * scale,
      y: top + y * scale,
    });
    const seam = block.nodes.find(({ id }) => id === unionId(child));
    for (const node of block.nodes) {
      const placed = {
        ...at(node),
        height: node.height * scale,
        scale,
        width: node.width * scale,
      };
      if (node === seam) {
        unions.push({ ...placed, childSosa: child });
      } else {
        const sosa = Number(node.id);
        boxes.push({
          ...placed,
          childId: slots[childSlot(sosa)] ?? null,
          implex: implex.get(sosa) ?? null,
          personId: slots[sosa] ?? null,
          sosa,
        });
        if (seam) {
          links.push({
            kind: "partner",
            points: partnerWay(node, seam, (slots[sosa] ?? null) === null).map(
              at
            ),
            scale,
            sosa,
          });
        }
      }
    }
    if (below) {
      // Out of the union, over to the child, and down to their box.
      const size = scaleOf(below.generation);
      const box = below.block.nodes.find(({ id }) => id === String(child));
      const from = at({
        x: middleOf(couple),
        y: seam ? seam.y + seam.height / HALF : block.height,
      });
      const x = below.x + middleOfMember(below, child) * size;
      const floor = tops[below.generation] ?? 0;
      const track = floor - (PEDIGREE_DEFAULTS.rowGap * scale) / HALF;
      links.push({
        kind: "child",
        points: tidy([
          from,
          { x: from.x, y: track },
          { x, y: track },
          { x, y: floor + (box?.y ?? 0) * size },
        ]),
        scale,
        sosa: child,
      });
    }
    for (const parents of couple.parents) {
      draw(parents, couple);
    }
  };
  draw(root, null);

  const left = Math.min(...boxes.map(({ x }) => x));
  const right = Math.max(
    ...rows
      .flat()
      .map(({ block, generation, x }) => x + block.width * scaleOf(generation))
  );
  const top = tops.at(-1) ?? 0;
  return {
    bounds: {
      height: root.block.height - top + MARGIN * HALF,
      minX: left - MARGIN,
      minY: top - MARGIN,
      width: right - left + MARGIN * HALF,
    },
    boxes: boxes.toSorted((a, b) => a.sosa - b.sosa),
    generations,
    links,
    unions,
  };
};
