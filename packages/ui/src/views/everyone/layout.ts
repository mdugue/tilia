import type { TreeSnapshot } from "@urahn/core";

import { netsOf } from "../poster/everyone";
import type { Net } from "../poster/everyone/draw";
import { groupsOf } from "../poster/everyone/groups";
import type { Groups } from "../poster/everyone/groups";
import { kinOf } from "../poster/everyone/kin";

/*
 * Everybody of a tree as dots (ADR 020): the net the poster "Alle" draws
 * (`views/poster/everyone`), with room for a dot instead of a name. Partners
 * without a family of their own stand under the one they married.
 */

/** The room of one person, in canvas units; a dot is smaller. */
const CELL = 12;
/** Where the dot stands in it: on the line that joins partners. */
const MIDDLE = 8.5;
/** From a person to the partner under them. */
const NEXT = 9;
const ROW_GAP = 20;
/** Brothers and sisters without a family, one under the other. */
const PILE = 8;
/** Between two families that are not joined. */
const NET_GAP = 48;
/** Between persons who are joined to nobody. */
const LONE_GAP = 8;
/** About how much wider than high the frame is. */
const SHAPE = 1.7;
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
}

/** A net at its place, its lines led into the middle of the dots. */
const placed = (
  net: Net,
  groups: Groups,
  left: number,
  top: number
): Pick<Everyone, "dots" | "threads"> => {
  const dots = net.boxes.flatMap(({ id, x, y }) =>
    [id, ...(groups.boxes.get(id)?.partners ?? [])].map((personId, index) => ({
      personId,
      x: left + x + CELL / 2,
      y: top + y + MIDDLE + index * NEXT,
    }))
  );
  const threads = net.lines.map(({ of, points, rail, to }): Thread => {
    const path = points.map(([x, y]) => [x, y] as [number, number]);
    const first = path[0];
    const last = path.at(-1);
    if (first && last) {
      const level = path.length === 2 && first[1] === last[1];
      if (level && !rail) {
        // Between two partners who stand side by side.
        first[0] -= CELL / 2;
        last[0] += CELL / 2;
      } else if (rail) {
        last[0] += CELL / 2;
      } else {
        last[1] += MIDDLE;
      }
    }
    return {
      d: `M${path.map(([x, y]) => `${(left + x).toFixed(1)} ${(top + y).toFixed(1)}`).join("L")}`,
      of,
      to,
    };
  });
  return { dots, threads };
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
const sizeOf = ({ width, height }: Shelf): number =>
  Math.min(SHAPE / Math.max(width, 1), 1 / Math.max(height, 1));

/** The largest net first, the others beside and below it as it suits the frame. */
const packed = (nets: readonly Net[], groups: Groups): Everyone => {
  const ordered = nets
    .filter(({ boxes }) => boxes.length > 0)
    .toSorted((a, b) => b.width * b.height - a.width * a.height);
  let most = 0;
  let best: Shelf | null = null;
  for (const net of ordered.slice(0, TRIES)) {
    most += net.width + NET_GAP;
    const shelf = inShelves(ordered, most);
    if (!best || sizeOf(shelf) > sizeOf(best)) {
      best = shelf;
    }
  }
  const { height, spots, width } = best ?? inShelves(ordered, most);
  const parts = spots.map(({ left, net, top }) =>
    placed(net, groups, left, top)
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
export const layoutGroups = (groups: Groups): Everyone => {
  const heightOf = (boxId: string): number =>
    CELL + (groups.boxes.get(boxId)?.partners.length ?? 0) * NEXT;
  const nets = netsOf(groups, { boxWidth: CELL, heightOf, rowGap: ROW_GAP });
  return packed(nets(PILE), groups);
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
