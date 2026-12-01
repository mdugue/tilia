import type { ReactNode } from "react";

import type { GraphNode } from "../layout/scene";
import type { LayoutNode, Point } from "../layout/types";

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
 * the arrow keys reach them, but the browser skips rendering them.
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

export interface NodeProps<Kind extends GraphNode["kind"]> {
  node: Extract<GraphNode, { kind: Kind }>;
  /** The next layout no longer has this node. */
  leaving: boolean;
}
