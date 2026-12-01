import type { KeyboardEvent, ReactNode } from "react";

import type { LayoutNode } from "../layout/types";
import type { GraphNode } from "./scene";

/**
 * Room around a node for its focus ring and branch buttons:
 * `content-visibility` clips whatever leaves the shell.
 */
const BLEED = 14;

export interface NodeActions {
  select: (node: GraphNode) => void;
  focusPerson: (personId: string) => void;
  keyDown: (event: KeyboardEvent<HTMLButtonElement>, node: GraphNode) => void;
  register: (nodeId: string, element: HTMLButtonElement | null) => void;
}

/**
 * Places a node in canvas units. Off-screen nodes stay in the document, so
 * find in page and Tab reach them, but the browser skips rendering them.
 */
export const NodeShell = ({
  box,
  children,
}: {
  box: LayoutNode;
  children: ReactNode;
}) => (
  <div
    className="pointer-events-none absolute top-0 left-0 transition-transform duration-[240ms] ease-linear [content-visibility:auto] motion-reduce:transition-none"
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

interface NodeButtonProps {
  node: GraphNode;
  label: string;
  selected: boolean;
  actions: NodeActions;
  className: string;
  children: ReactNode;
}

/** The node itself: press selects, double press re-centres the tree on it. */
export const NodeButton = ({
  node,
  label,
  selected,
  actions,
  className,
  children,
}: NodeButtonProps) => (
  <button
    aria-label={label}
    aria-pressed={selected}
    className={className}
    onClick={() => {
      actions.select(node);
    }}
    onDoubleClick={() => {
      if (node.kind === "person") {
        actions.focusPerson(node.person.personId);
      }
    }}
    onKeyDown={(event) => {
      actions.keyDown(event, node);
    }}
    ref={(element) => {
      actions.register(node.id, element);
      return () => {
        actions.register(node.id, null);
      };
    }}
    type="button"
  >
    {children}
  </button>
);
