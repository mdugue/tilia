import type { TreeSnapshot } from "@urahn/core";
import { memo, useMemo } from "react";

import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { isWedding, sexOf, tieLabel } from "../../../lib/roles";
import { useSnapshot } from "../../../state/app";
import { personCircle } from "../../person/circle";
import type { CircleOccasion } from "../../person/circle";
import type { GraphNode } from "../layout/scene";
import type { LayoutNode } from "../layout/types";
import { usePointed } from "./state";

/** How many people stand around a person, as their card shows it. */
export interface CircleSize {
  /** Ties entered by hand and persons the entries name. */
  known: number;
  /** Names from the entries that no person stands for yet. */
  names: number;
}

/**
 * A thread between two persons the tree shows: `fromId` is the role of
 * `toId` ("Pate/Patin" of the child), as the entries or a tie say.
 */
export interface CircleThread {
  key: string;
  fromId: string;
  toId: string;
  role: Pick<CircleOccasion, "role" | "roleDetail">;
  /** Witnesses of a wedding are "Trauzeugen". */
  wedding: boolean;
}

/** What the circle adds to a tree: a size per card, threads between cards. */
export interface CircleOverlay {
  sizes: ReadonlyMap<string, CircleSize>;
  threads: CircleThread[];
}

/**
 * The circle of every person a tree shows, worked out once per person:
 * how many stand around them (ties in either direction count a person
 * once), and who in the tree stood godparent, witness or friend for whom
 * else in it, one thread per pair, named by the earliest entry.
 */
export const circleOverlay = (
  snapshot: TreeSnapshot,
  personIds: readonly string[]
): CircleOverlay => {
  const shown = new Set(personIds);
  const sizes = new Map<string, CircleSize>();
  const threads = new Map<string, CircleThread>();
  const add = (thread: Omit<CircleThread, "key">) => {
    const key = [thread.fromId, thread.toId].toSorted().join("|");
    if (!threads.has(key)) {
      threads.set(key, { ...thread, key });
    }
  };
  for (const personId of personIds) {
    const circle = personCircle(snapshot, personId);
    const held = snapshot.associationsByPerson.get(personId) ?? [];
    const known = new Set(circle.persons.map((entry) => entry.personId));
    for (const tie of held) {
      known.add(tie.associateId);
    }
    for (const tie of snapshot.associationsByAssociate.get(personId) ?? []) {
      known.add(tie.personId);
    }
    if (known.size + circle.names.length > 0) {
      sizes.set(personId, { known: known.size, names: circle.names.length });
    }
    for (const tie of held) {
      if (shown.has(tie.associateId)) {
        add({
          fromId: tie.associateId,
          role: tie,
          toId: personId,
          wedding: false,
        });
      }
    }
    // Close family is no thread: the tree already joins them.
    for (const entry of circle.persons) {
      if (shown.has(entry.personId) && entry.first.side === "theirs") {
        add({
          fromId: entry.personId,
          role: entry.first,
          toId: personId,
          wedding: isWedding(entry.first.event.type),
        });
      }
    }
  }
  return { sizes, threads: [...threads.values()] };
};

/**
 * Dots, unlike any line between parents and children (all of them solid
 * or dashed), and in the accent colour, lighter than the family's lines:
 * the circle is a second layer over the tree.
 */
export const THREAD_DASH = "0 4";

/** How far a thread rises above the higher of its two cards. */
const LIFT = 36;
const LABEL_GAP = 6;
/** How often a bow moves out past the cards it meets. */
const BOW_ROUNDS = 4;
/**
 * How far along the arc from its holder the word stands: near their card,
 * so "Patin" reads as said of her, and the words of several threads do
 * not meet at the top.
 */
const LABEL_AT = 0.15;

/** A point of the quadratic curve from `start` over `control` to `end`. */
const along = (start: number, control: number, end: number): number =>
  (1 - LABEL_AT) ** 2 * start +
  2 * (1 - LABEL_AT) * LABEL_AT * control +
  LABEL_AT ** 2 * end;

export interface Arc {
  d: string;
  /** Where the label sits: on the arc, near the one who had the role. */
  x: number;
  y: number;
}

/** Whether a card lies within the given span across and the given span down. */
const within = (
  box: LayoutNode,
  across: readonly [number, number],
  down: readonly [number, number]
): boolean =>
  box.x < across[1] &&
  box.x + box.width > across[0] &&
  box.y < down[1] &&
  box.y + box.height > down[0];

/**
 * Over the cards from the top of one to the top of the other; two cards
 * on top of each other get a bow to the side with the shorter way round
 * instead. `from` is the one
 * who had the role. The arc keeps clear of the `others` cards between the
 * two, so it never seems to end inside one of them; each end sits on its
 * own card.
 */
export const threadArc = (
  from: LayoutNode,
  to: LayoutNode,
  others: readonly LayoutNode[] = []
): Arc => {
  const fromX = from.x + from.width / 2;
  const toX = to.x + to.width / 2;
  if (Math.abs(fromX - toX) < from.width) {
    const fromY = from.y + from.height / 2;
    const toY = to.y + to.height / 2;
    const down = [Math.min(fromY, toY), Math.max(fromY, toY)] as const;
    const reach = LIFT + Math.abs(toY - fromY) * 0.05;
    // A bow to either side: its middle passes the cards it would cross by
    // `reach`; moving out may meet the next card beside them, so look again.
    const bowTo = (side: 1 | -1) => {
      const edgeOf = (box: LayoutNode) =>
        side === 1 ? box.x + box.width : box.x;
      const start = edgeOf(from);
      const end = edgeOf(to);
      const outer = side === 1 ? Math.max : Math.min;
      let peak = outer(start, end) + side * reach;
      for (let round = 0; round < BOW_ROUNDS; round += 1) {
        const across: readonly [number, number] =
          side === 1
            ? [Math.min(from.x, to.x), peak]
            : [peak, Math.max(from.x + from.width, to.x + to.width)];
        const clear = outer(
          ...others
            .filter((box) => within(box, across, down))
            .map((box) => edgeOf(box) + side * reach),
          peak
        );
        if (clear === peak) {
          break;
        }
        peak = clear;
      }
      return { end, peak, side, start };
    };
    const right = bowTo(1);
    const left = bowTo(-1);
    const detour = (bow: typeof right) =>
      Math.abs(bow.peak - (bow.start + bow.end) / 2);
    const bow = detour(left) < detour(right) ? left : right;
    const control = 2 * bow.peak - (bow.start + bow.end) / 2;
    return {
      d: `M${bow.start} ${fromY}Q${control} ${(fromY + toY) / 2} ${bow.end} ${toY}`,
      x: bow.peak + bow.side * LABEL_GAP,
      y: (fromY + toY) / 2,
    };
  }
  const across = [Math.min(fromX, toX), Math.max(fromX, toX)] as const;
  const low = Math.max(from.y, to.y);
  const high = Math.min(from.y, to.y);
  // Cards in the band the arc crosses on its way from the lower end up.
  const clear = Math.min(
    high,
    ...others
      .filter((box) => within(box, across, [high - LIFT, low]))
      .map((box) => box.y)
  );
  const peak = clear - LIFT - Math.abs(toX - fromX) * 0.04;
  const top = 2 * peak - (from.y + to.y) / 2;
  const middle = (fromX + toX) / 2;
  return {
    d: `M${fromX} ${from.y}Q${middle} ${top} ${toX} ${to.y}`,
    x: along(fromX, middle, toX),
    y: along(from.y, top, to.y) - LABEL_GAP,
  };
};

/**
 * The arc of every thread whose two persons have a card, worked out once
 * for both layers. Unions count as cards too: a thread through a ring
 * would look like part of it.
 */
export const threadArcs = (
  threads: readonly CircleThread[],
  nodes: readonly GraphNode[]
): ReadonlyMap<string, Arc> => {
  const boxes = new Map(
    nodes.flatMap((node) =>
      node.kind === "person" ? [[node.person.personId, node.box] as const] : []
    )
  );
  const cards = nodes.map((node) => node.box);
  const arcs = new Map<string, Arc>();
  for (const thread of threads) {
    const from = boxes.get(thread.fromId);
    const to = boxes.get(thread.toId);
    if (from && to) {
      arcs.set(thread.key, threadArc(from, to, cards));
    }
  }
  return arcs;
};

/**
 * A thread is drawn in two layers: its line under the cards, its words
 * over them, so a word that falls on a card's edge can still be read.
 */
type ThreadPart = "line" | "words";

const ThreadView = ({
  thread,
  arc,
  marked,
  part,
}: {
  thread: CircleThread;
  arc: Arc;
  /** Drawn and named: a thread of the root or of the person pointed at. */
  marked: boolean;
  part: ThreadPart;
}) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const snapshot = useSnapshot();
  const relation = tieLabel(t, thread.role, {
    sex: sexOf(snapshot, thread.fromId),
    wedding: thread.wedding,
  });
  const mark = marked ? "" : undefined;
  if (part === "words") {
    return (
      <g data-marked={mark} data-thread="">
        <text
          className="fill-foreground stroke-background stroke-[4px] text-xs font-medium [paint-order:stroke]"
          textAnchor="middle"
          x={arc.x}
          y={arc.y}
        >
          {relation}
        </text>
      </g>
    );
  }
  return (
    <g data-marked={mark} data-thread="">
      <title>
        {t("graph:circle.thread", {
          of: labels.person(thread.toId),
          relation,
          who: labels.person(thread.fromId),
        })}
      </title>
      <path d={arc.d} strokeDasharray={THREAD_DASH} strokeLinecap="round" />
    </g>
  );
};

/**
 * Many threads with their words at once would cover the tree, so only the
 * threads of the person the tree is built around are always drawn, with
 * their words; any other thread appears only while one of its two persons
 * is pointed at, focused or held (a finger resting on a card focuses it
 * and opens its preview), and stands out then (`data-marked`, styles.css).
 */
const CircleThreadsView = ({
  part,
  threads,
  arcs,
  rootId,
  nodes,
  width,
  height,
}: {
  part: ThreadPart;
  threads: readonly CircleThread[];
  arcs: ReadonlyMap<string, Arc>;
  /** The person the tree is built around. */
  rootId: string | undefined;
  nodes: readonly GraphNode[];
  width: number;
  height: number;
}) => {
  // A node that left the tree under the pointer never said so: only a
  // node that is still shown counts as pointed at.
  const shown = useMemo(() => new Set(nodes.map((node) => node.id)), [nodes]);
  const pointedId = usePointed(shown);
  const pointed = nodes.find((node) => node.id === pointedId);
  const pointedPerson =
    pointed?.kind === "person" ? pointed.person.personId : undefined;
  const isMarked = (thread: CircleThread) =>
    [rootId, pointedPerson].some(
      (id) => id !== undefined && (thread.fromId === id || thread.toId === id)
    );
  return (
    <svg
      aria-hidden="true"
      className="stroke-accent/60 pointer-events-none absolute top-0 left-0 overflow-visible fill-none stroke-[1.25]"
      data-slot="circle-threads"
      height={height}
      width={width}
    >
      {threads.map((thread) => {
        const arc = arcs.get(thread.key);
        return arc ? (
          <ThreadView
            arc={arc}
            key={thread.key}
            marked={isMarked(thread)}
            part={part}
            thread={thread}
          />
        ) : null;
      })}
    </svg>
  );
};

/** Threads between persons of the tree whose circles meet. */
export const CircleThreads = memo(CircleThreadsView);

/** At most this many dots; a number says the rest. */
const MAX_DOTS = 5;

/**
 * The circle of a person as a few dots under their card: filled for who
 * is known, hollow for names no person stands for yet.
 */
export const CircleDots = ({ size }: { size: CircleSize }) => {
  const { t } = useTranslation("graph");
  const total = size.known + size.names;
  const filled = Math.min(size.known, MAX_DOTS);
  const hollow = Math.min(size.names, MAX_DOTS - filled);
  return (
    <span className="absolute end-2 top-full mt-1.5 flex items-center gap-1">
      <span className="sr-only">{t("circle.size", { count: total })}</span>
      {Array.from({ length: filled }, (_, index) => (
        <span
          aria-hidden="true"
          className="bg-accent size-1.5 rounded-full"
          key={`k${index}`}
        />
      ))}
      {Array.from({ length: hollow }, (_, index) => (
        <span
          aria-hidden="true"
          className="border-accent size-1.5 rounded-full border"
          key={`n${index}`}
        />
      ))}
      {total > MAX_DOTS ? (
        <span
          aria-hidden="true"
          className="text-muted-foreground text-[10px] leading-none font-medium tabular-nums"
        >
          {total}
        </span>
      ) : null}
    </span>
  );
};
