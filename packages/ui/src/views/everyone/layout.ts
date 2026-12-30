import { standsSecond } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import { routePath } from "../graph/layout/path";
import { netsOf } from "../poster/everyone";
import type { Net } from "../poster/everyone/draw";
import { groupsOf } from "../poster/everyone/groups";
import type { Groups } from "../poster/everyone/groups";
import { kinOf } from "../poster/everyone/kin";
import type { Place } from "../poster/everyone/standing";

/*
 * Everybody of a tree (ADR 020): the net the poster "Alle" draws
 * (`views/poster/everyone`), so close that a large family is seen whole; how
 * much of a person there is to see is a matter of the zoom (`near.ts`).
 * Partners stand beside each other, as in every tree. A small family is laid
 * out like the relatives (`use-whole.ts`).
 */

/*
 * The room things take, in canvas units.
 */

/** The width of one person; a dot or a face is smaller. */
export const CELL = 12;
/** The height of one, with the name below a face. */
const HIGH = 12;
/** Where the dot stands in it: on the line that joins partners. */
const MIDDLE = 8.5;
/** From a person to the partner beside them. */
const NEXT = 16;
const ROW_GAP = 20;
/** Brothers and sisters without a family, one under the other. */
const PILE = 8;
/** Between two families that are not joined. */
const NET_GAP = 48;
/** How round a line bends. */
const BEND = 2;
/** Between persons who are joined to nobody. */
const LONE_GAP = 8;

/** About how much wider than high the frame is: a window, and a phone. */
export const WIDE_SHAPE = 1.7;
export const PHONE_SHAPE = 0.6;
/** Room above the picture, to see and to press, as a share of its height. */
export const HEADROOM = 0.03;
/** So many of the largest nets are tried side by side. */
const TRIES = 24;

export interface Dot {
  personId: string;
  x: number;
  y: number;
  /**
   * Whose box they stand in as a partner, for somebody who has a place of
   * their own as well: the partner belongs to a later generation.
   */
  beside?: string;
}

/** Tells the dots of a picture apart: a person's own place has their id. */
export const dotKey = ({ beside, personId }: Dot): string =>
  beside === undefined ? personId : `${personId}#${beside}`;

/** A line of a family, and the box it leads to: a child, or a partner. */
interface Thread {
  /** The person whose family it belongs to. */
  of: string | null;
  to: string;
  d: string;
}

export interface Everyone {
  /** Everybody once, at their own place. */
  dots: Dot[];
  /** Who stands beside a partner as well. */
  beside: Dot[];
  threads: Thread[];
  width: number;
  height: number;
}

/** The families, and who stands at the right of their partner. */
export interface Crowd extends Groups {
  right: ReadonlySet<string>;
}

/** Everybody in a box from left to right, `null` for whose box it is. */
const rowOf = (
  partners: readonly string[],
  /** How many stand at their left. */
  before: number
): (string | null)[] => [
  ...partners.slice(0, before),
  null,
  ...partners.slice(before),
];

/** A net at its place, its lines led into the middle of the dots. */
const placed = (
  net: Net,
  groups: Groups,
  left: number,
  top: number
): { dots: Dot[]; threads: Thread[] } => {
  const heads = new Map(net.boxes.map(({ head, id }) => [id, head]));
  const rows = net.boxes.map(({ head, id, x, y }) =>
    rowOf(
      groups.boxes.get(id)?.partners ?? [],
      Math.round((head - CELL / 2) / NEXT)
    ).map((partner, index): Dot => ({
      ...(partner !== null && groups.boxes.has(partner) && { beside: id }),
      personId: partner ?? id,
      x: left + x + CELL / 2 + index * NEXT,
      y: top + y + MIDDLE,
    }))
  );
  const threads = net.lines.map(({ from, of, points, rail, to }): Thread => {
    const path = points.map(([x, y]) => [x, y] as [number, number]);
    const isCouple = "boxes" in from && from.boxes.length === 2;
    /** From their names up to the line that joins partners. */
    const foot = HIGH - MIDDLE;
    const [first] = path;
    const last = path.at(-1);
    if (first && last) {
      if (rail) {
        last[0] += heads.get(to) ?? 0;
      } else if (path.length === 2 && first[1] === last[1]) {
        // Between two partners who each have a family of their own.
        first[0] -= CELL / 2;
        last[0] += CELL / 2;
      } else {
        // From above, or to a partner further off from below.
        const isBelow = (path.at(-2)?.[1] ?? 0) > last[1];
        last[1] += isBelow ? -foot : MIDDLE;
      }
      if (first[1] !== last[1] && !isCouple) {
        // Out of the line that joins the partners, not from under their names.
        first[1] -= foot;
      }
    }
    return {
      d: routePath(
        path.map(([x, y]) => ({ x: left + x, y: top + y })),
        BEND
      ),
      of,
      to,
    };
  });
  // Everybody in a box stands on one line.
  const couples = net.boxes.flatMap(({ id }, box): Thread[] => {
    const row = rows[box] ?? [];
    return row.slice(1).flatMap((dot, index) => {
      const before = row[index];
      const to = dot.personId === id ? before?.personId : dot.personId;
      return before && to !== undefined
        ? [{ d: routePath([before, dot]), of: id, to }]
        : [];
    });
  });
  return { dots: rows.flat(), threads: [...couples, ...threads] };
};

interface Shelf {
  height: number;
  spots: { left: number; net: Net; top: number }[];
  width: number;
}

/** The nets side by side in rows no wider than `most`, in the order given. */
const inShelves = (nets: readonly Net[], most: number): Shelf => {
  const shelf: Shelf = { height: 0, spots: [], width: 0 };
  let left = 0;
  let top = 0;
  let foot = 0;
  for (const net of nets) {
    if (left > 0 && left + net.width > most) {
      left = 0;
      top = foot;
    }
    shelf.spots.push({ left, net, top });
    shelf.width = Math.max(shelf.width, left + net.width);
    shelf.height = Math.max(shelf.height, top + net.height);
    const gap = net.boxes.length > 1 ? NET_GAP : LONE_GAP;
    left += net.width + gap;
    foot = Math.max(foot, top + net.height + gap);
  }
  return shelf;
};

/** How large it can be shown in a frame of the usual shape. */
const sizeOf = ({ width, height }: Shelf, shape: number): number =>
  Math.min(shape / Math.max(width, 1), 1 / Math.max(height, 1));

/** The largest net first, the others beside and below it as it suits the frame. */
const packed = (
  nets: readonly Net[],
  groups: Groups,
  shape: number
): Everyone => {
  const ordered = nets
    .filter(({ boxes }) => boxes.length > 0)
    .toSorted((a, b) => b.width * b.height - a.width * a.height);
  let most = 0;
  let best: Shelf | null = null;
  for (const net of ordered.slice(0, TRIES)) {
    most += net.width + NET_GAP;
    const shelf = inShelves(ordered, most);
    if (!best || sizeOf(shelf, shape) > sizeOf(best, shape)) {
      best = shelf;
    }
  }
  const { height, spots, width } = best ?? inShelves(ordered, most);
  const parts = spots.map(({ left, net, top }) =>
    placed(net, groups, left, top)
  );
  const dots = parts.flatMap((part) => part.dots);
  return {
    beside: dots.filter(({ beside }) => beside !== undefined),
    dots: dots.filter(({ beside }) => beside === undefined),
    height,
    threads: parts.flatMap(({ threads }) => threads),
    width,
  };
};

export const groupsOfTree = (snapshot: TreeSnapshot): Crowd => {
  const groups = groupsOf(kinOf(snapshot));
  const sexOf = (id: string | undefined) => snapshot.persons.get(id ?? "")?.sex;
  const right = [...groups.boxes.values()].filter(
    ({ id, partners: [partner] }) =>
      partner !== undefined && standsSecond(sexOf(id), sexOf(partner))
  );
  return { ...groups, right: new Set(right.map(({ id }) => id)) };
};

/** Takes about half a second for 3,000 persons: large trees ask the worker. */
export const layoutGroups = (
  groups: Crowd,
  /** How much wider than high the frame is it should suit. */
  shape = WIDE_SHAPE
): Everyone => {
  const partnersIn = (boxId: string): number =>
    groups.boxes.get(boxId)?.partners.length ?? 0;
  /** How many partners stand at the left of whose box it is. */
  const before = (boxId: string, place: Place): number => {
    const count = partnersIn(boxId);
    if (count > 1) {
      return Math.floor(count / 2);
    }
    // Next to a partner with a family of their own, nobody stands between.
    const isRight =
      place === "alone" ? groups.right.has(boxId) : place === "first";
    return isRight ? count : 0;
  };
  const nets = netsOf(groups, {
    coupleGap: NEXT - CELL,
    headOf: (boxId, place) => CELL / 2 + before(boxId, place) * NEXT,
    heightOf: () => HIGH,
    rowGap: ROW_GAP,
    widthOf: (boxId) => CELL + partnersIn(boxId) * NEXT,
  });
  return packed(nets(PILE), groups, shape);
};
