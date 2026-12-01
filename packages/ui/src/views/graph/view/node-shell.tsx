import { nearestInDirection } from "@ui-sdk/core";
import type { KeyboardEvent, ReactNode } from "react";

import { openPerson, treeSlot } from "../../../components/morph";
import { openPersonMenu } from "../../../components/person-menu";
import type { GraphNode } from "../layout/scene";
import type { LayoutNode } from "../layout/types";
import { nodeIdOf, selectNode, useGraphView } from "./state";

/**
 * Room around a node for its focus ring, its branch buttons and their
 * enlarged touch targets:
 * `content-visibility` clips whatever leaves the shell.
 */
const BLEED = 24;

/**
 * Places a node in canvas units; a new layout glides it to its new place.
 * Off-screen nodes stay in the document, so find in page and Tab reach
 * them, but the browser skips rendering them.
 */
export const NodeShell = ({
  box,
  children,
}: {
  box: LayoutNode;
  children: ReactNode;
}) => (
  <div
    className="pointer-events-none absolute top-0 left-0 transition-transform duration-(--tilia-glide) ease-linear [content-visibility:auto]"
    style={{
      height: box.height + 2 * BLEED,
      padding: BLEED,
      transform: `translate(${box.x - BLEED}px, ${box.y - BLEED}px)`,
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
}

interface NodeButtonProps extends NodeProps<GraphNode["kind"]> {
  label: string;
  /** Receives whether the node is selected. */
  className: (selected: boolean) => string;
  children: ReactNode;
}

/**
 * The node itself. Press or Space selects, a double press or F re-centres
 * the tree on the person, Enter opens them, arrow keys go to the nearest
 * node in that direction.
 */
export const NodeButton = ({
  node,
  onFocusPerson,
  label,
  className,
  children,
}: NodeButtonProps) => {
  const selected = useGraphView(
    (state) => nodeIdOf(state.selection) === node.id
  );
  const personId = node.kind === "person" ? node.person.personId : null;

  const handleKey = (event: KeyboardEvent<HTMLButtonElement>): boolean => {
    const direction = ARROWS[event.key];
    if (direction) {
      focusNeighbour(event.currentTarget, direction);
      return true;
    }
    if (personId === null) {
      return false;
    }
    if (event.key === "Enter") {
      openPerson(personId, treeSlot(node.id));
      return true;
    }
    if (event.key.toLowerCase() === "f") {
      onFocusPerson(personId);
      return true;
    }
    return false;
  };

  return (
    <button
      aria-label={label}
      aria-pressed={selected}
      className={className(selected)}
      data-node-id={node.id}
      onClick={() => {
        selectNode(node);
      }}
      onContextMenu={
        personId === null
          ? undefined
          : (event) => {
              openPersonMenu(personId, event);
            }
      }
      onDoubleClick={() => {
        if (personId !== null) {
          onFocusPerson(personId);
        }
      }}
      onKeyDown={(event) => {
        const modified = event.altKey || event.ctrlKey || event.metaKey;
        if (!modified && handleKey(event)) {
          event.preventDefault();
        }
      }}
      type="button"
    >
      {children}
    </button>
  );
};
