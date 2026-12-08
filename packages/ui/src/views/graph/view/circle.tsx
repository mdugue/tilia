import type { TreeSnapshot } from "@urahn/core";
import { memo } from "react";

import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { useSnapshot } from "../../../state/app";
import { isWedding, personCircle } from "../../person/circle";
import type { CircleOccasion } from "../../person/circle";
import { sexOf } from "../../person/record/circle";
import { tieLabel } from "../../person/record/tie-rows";
import type { GraphNode } from "../layout/scene";
import type { LayoutNode } from "../layout/types";

/** How many people stand around a person, as their card shows it. */
export interface CircleSize {
  /** Ties entered by hand and persons the entries name. */
  known: number;
  /** Names from the entries that no person stands for yet. */
  names: number;
}

/** The size of the circle of every person a tree shows. */
export const circleSizes = (
  snapshot: TreeSnapshot,
  personIds: readonly string[]
): ReadonlyMap<string, CircleSize> => {
  const sizes = new Map<string, CircleSize>();
  for (const personId of personIds) {
    const circle = personCircle(snapshot, personId);
    const ties =
      (snapshot.associationsByPerson.get(personId)?.length ?? 0) +
      (snapshot.associationsByAssociate.get(personId)?.length ?? 0);
    const known = circle.persons.length + ties;
    if (known + circle.names.length > 0) {
      sizes.set(personId, { known, names: circle.names.length });
    }
  }
  return sizes;
};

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

/**
 * Who in the tree stood godparent, witness or friend for whom else in it:
 * the uncle at a baptism, two families who were neighbours. One thread per
 * pair, named by the earliest entry.
 */
export const circleThreads = (
  snapshot: TreeSnapshot,
  personIds: readonly string[]
): CircleThread[] => {
  const shown = new Set(personIds);
  const threads = new Map<string, CircleThread>();
  const add = (thread: Omit<CircleThread, "key">) => {
    const key = [thread.fromId, thread.toId].toSorted().join("|");
    if (!threads.has(key)) {
      threads.set(key, { ...thread, key });
    }
  };
  for (const personId of personIds) {
    for (const tie of snapshot.associationsByPerson.get(personId) ?? []) {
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
    for (const entry of personCircle(snapshot, personId).persons) {
      if (shown.has(entry.personId) && entry.first.side === "theirs") {
        add({
          fromId: entry.personId,
          role: entry.first,
          toId: personId,
          wedding: isWedding(entry.first.event),
        });
      }
    }
  }
  return [...threads.values()];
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

interface Arc {
  d: string;
  /** Where the label sits: on the arc, near the one who had the role. */
  x: number;
  y: number;
}

/**
 * Over the cards from the top of one to the top of the other; two cards
 * on top of each other get a bow to the right instead. `from` is the one
 * who had the role.
 */
export const threadArc = (from: LayoutNode, to: LayoutNode): Arc => {
  const fromX = from.x + from.width / 2;
  const toX = to.x + to.width / 2;
  if (Math.abs(fromX - toX) < from.width) {
    const x = Math.max(from.x + from.width, to.x + to.width);
    const fromY = from.y + from.height / 2;
    const toY = to.y + to.height / 2;
    const bow = x + LIFT + Math.abs(toY - fromY) * 0.15;
    return {
      d: `M${x} ${fromY}Q${bow} ${(fromY + toY) / 2} ${x} ${toY}`,
      x: (x + bow) / 2 + LABEL_GAP,
      y: (fromY + toY) / 2,
    };
  }
  const top = Math.min(from.y, to.y) - LIFT - Math.abs(toX - fromX) * 0.08;
  const middle = (fromX + toX) / 2;
  return {
    d: `M${fromX} ${from.y}Q${middle} ${top} ${toX} ${to.y}`,
    x: along(fromX, middle, toX),
    y: along(from.y, top, to.y) - LABEL_GAP,
  };
};

/**
 * A thread is drawn in two layers: its line under the cards, its words
 * over them, so a word that falls on a card's edge can still be read.
 */
type ThreadPart = "line" | "words";

const ThreadView = ({
  thread,
  from,
  to,
  part,
}: {
  thread: CircleThread;
  from: LayoutNode;
  to: LayoutNode;
  part: ThreadPart;
}) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const arc = threadArc(from, to);
  const snapshot = useSnapshot();
  const relation = tieLabel(t, thread.role, {
    sex: sexOf(snapshot, thread.fromId),
    wedding: thread.wedding,
  });
  const ends = `${thread.fromId} ${thread.toId}`;
  if (part === "words") {
    return (
      <g data-ends={ends}>
        <text
          className="fill-foreground stroke-background stroke-[4px] text-xs font-medium opacity-0 [paint-order:stroke]"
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
    <g data-ends={ends}>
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
 * Many threads with their words at once would cover the tree, so the
 * threads of the person the tree is built around always name their tie,
 * and any other thread only while one of its two persons is pointed at,
 * focused or held (a finger resting on a card focuses it and opens its
 * preview), and stands out then. Touch has no pointing, so the person in
 * the middle carries the words there.
 */
const revealRules = (
  threads: readonly CircleThread[],
  rootId: string | undefined
): string => {
  const ends = new Set(
    threads.flatMap((thread) => [thread.fromId, thread.toId])
  );
  const shown = rootId
    ? `[data-ends~="${rootId}"]{stroke:var(--color-accent);stroke-width:1.75px}[data-ends~="${rootId}"] text{opacity:1}`
    : "";
  return (
    shown +
    [...ends]
      .map((id) => {
        const near = `:has([data-person-id="${id}"]:is(:hover,:focus))>svg [data-ends~="${id}"]`;
        return `${near}{stroke:var(--color-accent);stroke-width:1.75px}${near} text{opacity:1}`;
      })
      .join("")
  );
};

const CircleThreadsView = ({
  part,
  threads,
  rootId,
  nodes,
  width,
  height,
}: {
  part: ThreadPart;
  threads: readonly CircleThread[];
  /** The person the tree is built around. */
  rootId: string | undefined;
  nodes: readonly GraphNode[];
  width: number;
  height: number;
}) => {
  const boxes = new Map(
    nodes.flatMap((node) =>
      node.kind === "person" ? [[node.person.personId, node.box] as const] : []
    )
  );
  return (
    <svg
      aria-hidden="true"
      className="stroke-accent/60 pointer-events-none absolute top-0 left-0 overflow-visible fill-none stroke-[1.25]"
      height={height}
      width={width}
    >
      {part === "line" ? <style>{revealRules(threads, rootId)}</style> : null}
      {threads.map((thread) => {
        const from = boxes.get(thread.fromId);
        const to = boxes.get(thread.toId);
        return from && to ? (
          <ThreadView
            from={from}
            key={thread.key}
            part={part}
            thread={thread}
            to={to}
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
