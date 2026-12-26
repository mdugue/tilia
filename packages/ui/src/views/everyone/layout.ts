import type { TreeSnapshot } from "@urahn/core";

import { routePath } from "../graph/layout/path";
import { netsOf } from "../poster/everyone";
import type { Net } from "../poster/everyone/draw";
import { groupsOf } from "../poster/everyone/groups";
import type { Groups } from "../poster/everyone/groups";
import { kinOf } from "../poster/everyone/kin";

/*
 * Everybody of a tree (ADR 020): the net the poster "Alle" draws
 * (`views/poster/everyone`). A small family stands there closely enough to be
 * read at once, a large one so that it is seen whole; how much of a person
 * there is to see is a matter of the zoom (`near.ts`). Partners without a
 * family of their own stand under the one they married.
 */

/** The room things take, in canvas units. */
interface Room {
  /** The width of one person; a dot or a face is smaller. */
  cell: number;
  /** The height of one, with the name below a face. */
  high: number;
  /** Where the dot stands in it: on the line that joins partners. */
  middle: number;
  /** From a person to the partner under them. */
  next: number;
  rowGap: number;
  /** Brothers and sisters without a family, one under the other. */
  pile: number;
  /** Between two families that are not joined. */
  netGap: number;
  /** How round a line bends. */
  bend: number;
  /** Between persons who are joined to nobody. */
  loneGap: number;
}

const DOTS: Room = {
  bend: 2,
  cell: 12,
  high: 12,
  loneGap: 8,
  middle: 8.5,
  netGap: 48,
  next: 9,
  pile: 8,
  rowGap: 20,
};
/** A small family: a name under a face takes more of the width. */
const FACES: Room = {
  bend: 6,
  cell: 104,
  high: 90,
  loneGap: 12,
  middle: 20,
  netGap: 72,
  next: 92,
  pile: 3,
  rowGap: 34,
};
/** Up to so many persons are laid out with room for their names. */
const SMALL = 150;

/** About how much wider than high the frame is: a window, and a phone. */
export const WIDE_SHAPE = 1.7;
export const PHONE_SHAPE = 0.6;
/** So many of the largest nets are tried side by side. */
const TRIES = 24;

export interface Dot {
  personId: string;
  x: number;
  y: number;
}

/** A line of a family, and the box it leads to: a child, or a partner. */
export interface Thread {
  /** The person whose family it belongs to. */
  of: string | null;
  to: string;
  d: string;
}

export interface Everyone {
  dots: Dot[];
  threads: Thread[];
  width: number;
  height: number;
  /** Whether it is a small family, laid out with room for its names. */
  small: boolean;
  /** The room of one person: its width, and the way to a partner below. */
  person: { next: number; width: number };
}

/** A net at its place, its lines led into the middle of the dots. */
const placed = (
  net: Net,
  groups: Groups,
  room: Room,
  left: number,
  top: number
): Pick<Everyone, "dots" | "threads"> => {
  const dots = net.boxes.flatMap(({ id, x, y }) =>
    [id, ...(groups.boxes.get(id)?.partners ?? [])].map((personId, index) => ({
      personId,
      x: left + x + room.cell / 2,
      y: top + y + room.middle + index * room.next,
    }))
  );
  const threads = net.lines.map(({ of, points, rail, to }): Thread => {
    const path = points.map(([x, y]) => [x, y] as [number, number]);
    const [first] = path;
    const last = path.at(-1);
    if (first && last) {
      const level = path.length === 2 && first[1] === last[1];
      if (level && !rail) {
        // Between two partners who stand side by side.
        first[0] -= room.cell / 2;
        last[0] += room.cell / 2;
      } else if (rail) {
        last[0] += room.cell / 2;
      } else {
        last[1] += room.middle;
      }
      if (!level) {
        // Out of the last of the partners, not from under their name.
        first[1] -= room.high - room.middle;
      }
    }
    return {
      d: routePath(
        path.map(([x, y]) => ({ x: left + x, y: top + y })),
        room.bend
      ),
      of,
      to,
    };
  });
  // Partners who stand under each other hang on one line.
  const couples = net.boxes.flatMap(({ id, x, y }) =>
    (groups.boxes.get(id)?.partners ?? []).map((to, index): Thread => {
      const from = {
        x: left + x + room.cell / 2,
        y: top + y + room.middle + index * room.next,
      };
      return {
        d: routePath([from, { x: from.x, y: from.y + room.next }]),
        of: id,
        to,
      };
    })
  );
  return { dots, threads: [...couples, ...threads] };
};

interface Shelf {
  height: number;
  spots: { left: number; net: Net; top: number }[];
  width: number;
}

/** The nets side by side in rows no wider than `most`, in the order given. */
const inShelves = (
  nets: readonly Net[],
  most: number,
  { loneGap, netGap }: Room
): Shelf => {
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
    const gap = net.boxes.length > 1 ? netGap : loneGap;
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
  room: Room,
  shape: number
): Omit<Everyone, "person" | "small"> => {
  const ordered = nets
    .filter(({ boxes }) => boxes.length > 0)
    .toSorted((a, b) => b.width * b.height - a.width * a.height);
  let most = 0;
  let best: Shelf | null = null;
  for (const net of ordered.slice(0, TRIES)) {
    most += net.width + room.netGap;
    const shelf = inShelves(ordered, most, room);
    if (!best || sizeOf(shelf, shape) > sizeOf(best, shape)) {
      best = shelf;
    }
  }
  const { height, spots, width } = best ?? inShelves(ordered, most, room);
  const parts = spots.map(({ left, net, top }) =>
    placed(net, groups, room, left, top)
  );
  return {
    dots: parts.flatMap(({ dots }) => dots),
    height,
    threads: parts.flatMap(({ threads }) => threads),
    width,
  };
};

export const groupsOfTree = (snapshot: TreeSnapshot): Groups =>
  groupsOf(kinOf(snapshot));

/** Takes about half a second for 3,000 persons: large trees ask the worker. */
export const layoutGroups = (
  groups: Groups,
  /** How much wider than high the frame is it should suit. */
  shape = WIDE_SHAPE
): Everyone => {
  const partnersIn = (boxId: string): number =>
    groups.boxes.get(boxId)?.partners.length ?? 0;
  let persons = 0;
  for (const boxId of groups.boxes.keys()) {
    persons += 1 + partnersIn(boxId);
  }
  const small = persons <= SMALL;
  const room = small ? FACES : DOTS;
  const nets = netsOf(groups, {
    boxWidth: room.cell,
    heightOf: (boxId) => room.high + partnersIn(boxId) * room.next,
    rowGap: room.rowGap,
  });
  return {
    ...packed(nets(room.pile), groups, room, shape),
    person: { next: room.next, width: room.cell },
    small,
  };
};

/** The dot nearest to a point, no further away than `reach`. */
export const dotNear = (
  dots: readonly Dot[],
  at: { x: number; y: number },
  reach: number
): Dot | null => {
  let best: Dot | null = null;
  let least = reach;
  for (const dot of dots) {
    const away = Math.hypot(dot.x - at.x, dot.y - at.y);
    if (away <= least) {
      best = dot;
      least = away;
    }
  }
  return best;
};
