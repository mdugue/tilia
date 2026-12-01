import { nearestInDirection } from "@ui-sdk/core";
import { PopoverTrigger } from "@ui-sdk/react/popover";
import type { KeyboardEvent, ReactNode } from "react";

import { openPersonMenu } from "../../../components/person-menu";
import type { GraphNode } from "../layout/scene";
import type { LayoutNode, Point } from "../layout/types";
import { nodeCard } from "./node-card";

/**
 * Room around a node for its focus ring, its branch buttons and their
 * enlarged touch targets:
 * `content-visibility` clips whatever leaves the shell.
 */
const BLEED = 24;

/** The shell's transform for a node whose top left corner is at `point`. */
export const shellTransform = ({ x, y }: Point): string =>
  `translate(${x - BLEED}px, ${y - BLEED}px)`;

/** A node or edge the next layout no longer has: it fades before that comes. */
export const LEAVING =
  "pointer-events-none opacity-0 transition-opacity duration-100 ease-linear";

/**
 * Places a node in canvas units; `useMotion` glides it to its place in a
 * new layout. Off-screen nodes stay in the document, so find in page and
 * Tab reach them, but the browser skips rendering them.
 */
export const NodeShell = ({
  box,
  leaving,
  children,
}: {
  box: LayoutNode;
  leaving: boolean;
  children: ReactNode;
}) => (
  <div
    className={`pointer-events-none absolute top-0 left-0 [content-visibility:auto] ${leaving ? LEAVING : ""}`}
    data-motion-id={box.id}
    inert={leaving}
    style={{
      height: box.height + 2 * BLEED,
      padding: BLEED,
      transform: shellTransform(box),
      width: box.width + 2 * BLEED,
    }}
  >
    <div className="pointer-events-auto relative size-full">{children}</div>
  </div>
);

const ARROWS: Record<string, readonly [number, number]> = {
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
};

/** Moves focus to the nearest node that way; the canvas pans to it. */
const focusNeighbour = (
  from: HTMLElement,
  direction: readonly [number, number]
): void => {
  const world = from.closest('[data-slot="canvas-world"]');
  const others = [
    ...(world?.querySelectorAll<HTMLElement>("[data-node-id]") ?? []),
  ].filter((element) => element !== from);
  const nearest = nearestInDirection(
    from.getBoundingClientRect(),
    others.map((element, index) => ({
      key: String(index),
      rect: element.getBoundingClientRect(),
    })),
    direction
  );
  if (nearest !== undefined) {
    others[Number(nearest)]?.focus();
  }
};

export interface NodeProps<Kind extends GraphNode["kind"]> {
  node: Extract<GraphNode, { kind: Kind }>;
  /** Re-centres the tree on a person. */
  onFocusPerson: (personId: string) => void;
  /** The next layout no longer has this node. */
  leaving: boolean;
}

interface NodeButtonProps extends Omit<
  NodeProps<GraphNode["kind"]>,
  "leaving"
> {
  label: string;
  className: string;
  children: ReactNode;
}

/** The outline of the node whose card is open. */
export const SELECTED =
  "data-open:outline-ring data-open:outline-2 data-open:outline-offset-2";

/**
 * The node itself. A press, Enter or Space opens its card, F re-centres
 * the tree on the person, arrow keys go to the nearest node in that
 * direction.
 */
export const NodeButton = ({
  node,
  onFocusPerson,
  label,
  className,
  children,
}: NodeButtonProps) => {
  const personId = node.kind === "person" ? node.person.personId : null;

  const handleKey = (event: KeyboardEvent<HTMLButtonElement>): boolean => {
    const direction = ARROWS[event.key];
    if (direction) {
      focusNeighbour(event.currentTarget, direction);
      return true;
    }
    if (personId !== null && event.key.toLowerCase() === "f") {
      onFocusPerson(personId);
      return true;
    }
    return false;
  };

  return (
    <PopoverTrigger
      aria-label={label}
      className={className}
      controller={nodeCard}
      data-node-id={node.id}
      onContextMenu={
        personId === null
          ? undefined
          : (event) => {
              openPersonMenu(personId, event);
            }
      }
      onKeyDown={(event) => {
        const modified = event.altKey || event.ctrlKey || event.metaKey;
        if (!modified && handleKey(event)) {
          event.preventDefault();
        }
      }}
      payload={node}
    >
      {children}
    </PopoverTrigger>
  );
};
