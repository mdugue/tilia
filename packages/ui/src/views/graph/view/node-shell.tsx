import type { ReactNode } from "react";

import { LEAVING } from "../../tree/glide";
import type { GraphNode } from "../layout/scene";
import type { LayoutNode, Point } from "../layout/types";

/**
 * Room around a node for its focus ring, its branch buttons and their
 * enlarged touch targets:
 * `content-visibility` clips whatever leaves the shell.
 */
const BLEED = 24;

/** A node's box as the canvas takes it. */
export const rectOf = (box: LayoutNode) => ({
  bottom: box.y + box.height,
  left: box.x,
  right: box.x + box.width,
  top: box.y,
});

/** The shell's transform for a node whose top left corner is at `point`. */
export const shellTransform = ({ x, y }: Point): string =>
  `translate(${x - BLEED}px, ${y - BLEED}px)`;

/**
 * Places a node in canvas units; `useMotion` glides it to its place in a
 * new layout. Off-screen nodes stay in the document, so find in page and
 * the arrow keys reach them, but the browser skips rendering them.
 */
export const NodeShell = ({
  box,
  leaving,
  rendered = false,
  children,
}: {
  box: LayoutNode;
  leaving: boolean;
  /**
   * Rendered from its first frame on, not once the browser has found it
   * in view: what a page closes into must be there when the page arrives.
   */
  rendered?: boolean;
  children: ReactNode;
}) => (
  <div
    className={`pointer-events-none absolute top-0 left-0 ${rendered ? "" : "[content-visibility:auto]"} ${leaving ? LEAVING : ""}`}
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
