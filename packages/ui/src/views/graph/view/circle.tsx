import type { TreeSnapshot } from "@urahn/core";
import { memo } from "react";

import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { personCircle } from "../../person/circle";
import type { CircleOccasion } from "../../person/circle";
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
        add({ fromId: tie.associateId, role: tie, toId: personId });
      }
    }
    // Close family is no thread: the tree already joins them.
    for (const entry of personCircle(snapshot, personId).persons) {
      if (shown.has(entry.personId) && entry.first.side === "theirs") {
        add({ fromId: entry.personId, role: entry.first, toId: personId });
      }
    }
  }
  return [...threads.values()];
};

/** How far a thread rises above the higher of its two cards. */
const LIFT = 36;
const LABEL_GAP = 6;

interface Arc {
  d: string;
  /** Where the label sits: the top of the arc. */
  x: number;
  y: number;
}

/**
 * Over the cards from the top of one to the top of the other; two cards
 * on top of each other get a bow to the right instead.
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
    x: middle,
    y: (from.y + to.y) / 4 + top / 2 - LABEL_GAP,
  };
};

const ThreadView = ({
  thread,
  from,
  to,
}: {
  thread: CircleThread;
  from: LayoutNode;
  to: LayoutNode;
}) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const arc = threadArc(from, to);
  const relation = tieLabel(t, thread.role);
  return (
    <g data-ends={`${thread.fromId} ${thread.toId}`}>
      <title>
        {t("graph:circle.thread", {
          of: labels.person(thread.toId),
          relation,
          who: labels.person(thread.fromId),
        })}
      </title>
      <path d={arc.d} strokeDasharray="5 4" />
      <text
        className="fill-primary stroke-background stroke-[4px] text-xs font-medium opacity-0 [paint-order:stroke]"
        textAnchor="middle"
        x={arc.x}
        y={arc.y}
      >
        {relation}
      </text>
    </g>
  );
};

/**
 * Many threads with their words at once would cover the tree, so a
 * thread names its tie only while one of its two persons is pointed at
 * or focused, and stands out then.
 */
const revealRules = (threads: readonly CircleThread[]): string => {
  const ends = new Set(
    threads.flatMap((thread) => [thread.fromId, thread.toId])
  );
  return [...ends]
    .map(
      (id) =>
        `:has([data-person-id="${id}"]:is(:hover,:focus-visible))>svg [data-ends~="${id}"]{stroke:var(--color-primary)}` +
        `:has([data-person-id="${id}"]:is(:hover,:focus-visible))>svg [data-ends~="${id}"] text{opacity:1}`
    )
    .join("");
};

const CircleThreadsView = ({
  threads,
  nodes,
  width,
  height,
}: {
  threads: readonly CircleThread[];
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
      className="stroke-primary/60 pointer-events-none absolute top-0 left-0 overflow-visible fill-none stroke-[1.5]"
      height={height}
      width={width}
    >
      <style>{revealRules(threads)}</style>
      {threads.map((thread) => {
        const from = boxes.get(thread.fromId);
        const to = boxes.get(thread.toId);
        return from && to ? (
          <ThreadView from={from} key={thread.key} thread={thread} to={to} />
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
          className="bg-primary size-1.5 rounded-full"
          key={`k${index}`}
        />
      ))}
      {Array.from({ length: hollow }, (_, index) => (
        <span
          aria-hidden="true"
          className="border-primary size-1.5 rounded-full border border-dashed"
          key={`n${index}`}
        />
      ))}
      {total > MAX_DOTS ? (
        <span
          aria-hidden="true"
          className="text-primary text-[10px] leading-none font-semibold tabular-nums"
        >
          {total}
        </span>
      ) : null}
    </span>
  );
};
