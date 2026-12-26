import type { ReactNode } from "react";

import { LEAVING } from "../glide";
import type { Detail } from "./detail";
import type { Placed } from "./types";

/**
 * Room around a part for its focus ring, its handles and their enlarged
 * touch targets: `content-visibility` clips whatever leaves the shell.
 */
export const BLEED = 24;

/** The transform of a shell whose middle is at `x`, `y`. */
export const shellTransform = ({
  height,
  scale,
  width,
  x,
  y,
}: Pick<Placed, "height" | "scale" | "width" | "x" | "y">): string => {
  const left = x - width / 2 - BLEED;
  const top = y - height / 2 - BLEED;
  return `translate(${left}px, ${top}px) scale(${scale})`;
};

/**
 * Places a part in canvas units; `usePictureMotion` moves it to its place in
 * the next picture. Parts out of sight stay in the document, so find in page
 * and the arrow keys reach them, but the browser skips rendering them.
 */
export const PartShell = ({
  part,
  isBent = false,
  isGuest = false,
  leaving = false,
  rendered = false,
  detail,
  children,
}: {
  part: Placed;
  /** Only its outline takes the pointer: around it are its neighbours. */
  isBent?: boolean;
  /**
   * Somebody as the picture before drew them, who is drawn another way here:
   * they go along until this picture has taken over.
   */
  isGuest?: boolean;
  leaving?: boolean;
  /**
   * Rendered from its first frame on, not once the browser has found it
   * in view: what a page closes into must be there when the page arrives.
   */
  rendered?: boolean;
  /** How much there is to see of a person drawn at its scale. */
  detail?: Detail;
  children: ReactNode;
}) => (
  <div
    aria-hidden={isGuest ? "true" : undefined}
    className={`pointer-events-none absolute top-0 left-0 ${rendered || isGuest ? "" : "[content-visibility:auto]"} ${leaving ? LEAVING : ""}`}
    data-around={detail}
    data-guest={isGuest ? part.key : undefined}
    data-later={part.later ? "" : undefined}
    data-part={isGuest ? undefined : part.key}
    inert={leaving || isGuest}
    style={{
      height: part.height + 2 * BLEED,
      padding: BLEED,
      transform: shellTransform(part),
      width: part.width + 2 * BLEED,
    }}
  >
    <div
      className={`relative size-full ${isBent ? "" : "pointer-events-auto"}`}
    >
      {children}
    </div>
  </div>
);
