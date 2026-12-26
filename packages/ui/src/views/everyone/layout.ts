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

/** The room things take, in canvas units. */
interface Room {
  /** The width of one person; a dot or a face is smaller. */
  cell: number;
  /** The height of one, with the name below a face. */
  high: number;
  /** Where the dot stands in it: on the line that joins partners. */
  middle: number;
  /** From a person to the partner beside them. */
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

const ROOM: Room = {
  bend: 2,
  cell: 12,
  high: 12,
  loneGap: 8,
  middle: 8.5,
  netGap: 48,
  next: 16,
  pile: 8,
  rowGap: 20,
};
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
  /** The room of one person. */
  person: { width: number };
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
  room: Room,
  left: number,
  top: number
): Pick<Everyone, "dots" | "threads"> => {
  const heads = new Map(net.boxes.map(({ head, id }) => [id, head]));
  const rows = net.boxes.map(({ head, id, x, y }) =>
    rowOf(
      groups.boxes.get(id)?.partners ?? [],
      Math.round((head - room.cell / 2) / room.next)
    ).map((partner, index): Dot => ({
      personId: partner ?? id,
      x: left + x + room.cell / 2 + index * room.next,
      y: top + y + room.middle,
    }))
  );
  const threads = net.lines.map(({ from, of, points, rail, to }): Thread => {
    const path = points.map(([x, y]) => [x, y] as [number, number]);
    const isCouple = "boxes" in from && from.boxes.length === 2;
    /** From their names up to the line that joins partners. */
    const foot = room.high - room.middle;
    const [first] = path;
    const last = path.at(-1);
    if (first && last) {
      if (rail) {
        last[0] += heads.get(to) ?? 0;
      } else if (path.length === 2 && first[1] === last[1]) {
        // Between two partners who each have a family of their own.
        first[0] -= room.cell / 2;
        last[0] += room.cell / 2;
      } else {
        // From above, or to a partner further off from below.
        const isBelow = (path.at(-2)?.[1] ?? 0) > last[1];
        last[1] += isBelow ? -foot : room.middle;
      }
      if (first[1] !== last[1] && !isCouple) {
        // Out of the line that joins the partners, not from under their names.
        first[1] -= foot;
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
): Omit<Everyone, "person"> => {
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

export const groupsOfTree = (snapshot: TreeSnapshot): Crowd => {
  const groups = groupsOf(kinOf(snapshot));
  const sexOf = (id: string | undefined) => snapshot.persons.get(id ?? "")?.sex;
  const right = [...groups.boxes.values()].filter(
    ({ id, partners: [partner] }) =>
      partner !== undefined &&
      ((sexOf(id) === "F" && sexOf(partner) !== "F") ||
        (sexOf(partner) === "M" && sexOf(id) !== "M"))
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
  const room = ROOM;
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
    coupleGap: room.next - room.cell,
    headOf: (boxId, place) => room.cell / 2 + before(boxId, place) * room.next,
    heightOf: () => room.high,
    rowGap: room.rowGap,
    widthOf: (boxId) => room.cell + partnersIn(boxId) * room.next,
  });
  return {
    ...packed(nets(room.pile), groups, room, shape),
    person: { width: room.cell },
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
