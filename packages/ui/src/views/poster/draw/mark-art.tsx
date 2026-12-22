import { createElement, memo, useId, useMemo } from "react";
import type { ReactElement } from "react";

import type { Mark } from "./marks";
import type { SheetData } from "./protocol";
import { artOf } from "./sheet";
import { svgOf } from "./svg";
import type { SvgNode } from "./svg";

const elementOf = (
  { attrs, children, style, tag }: SvgNode,
  key: number
): ReactElement =>
  createElement(
    tag,
    { ...attrs, key, style },
    children.map((child, index) =>
      typeof child === "string" ? child : elementOf(child, index)
    )
  );

/**
 * A drawing of marks among the page's own SVG: for small pictures, for
 * printing, and where a browser cannot paint in a worker. Give it the same
 * `of` while the drawing is the same: a large one is thousands of shapes.
 */
export const MarkArt = memo(({ of }: { of: Mark | null }) => {
  const id = useId();
  return of ? elementOf(svgOf(of, id), 0) : null;
});
MarkArt.displayName = "MarkArt";

/** A whole sheet, drawn once for the same `of`. */
export const SheetArt = ({ of }: { of: SheetData }) => (
  <MarkArt of={useMemo(() => artOf(of), [of])} />
);
