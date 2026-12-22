import { useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

import type { PickArea } from "./draw/scene";

const SVG = "http://www.w3.org/2000/svg";

/**
 * Lays the paper's colour over some persons of a drawn sheet: how the
 * poster would look without them, there at once and without drawing the
 * poster anew. It lies in the sheet's millimetres, over its pictures.
 */
export const Veil = ({
  personIds,
  picksRef,
  colour,
  width,
  height,
}: {
  personIds: ReadonlySet<string>;
  /** The shapes of the sheet shown, and whom they stand for. */
  picksRef: RefObject<readonly PickArea[]>;
  colour: string;
  width: number;
  height: number;
}) => {
  const shapesRef = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    const shapes = picksRef.current.flatMap(({ d, matrix, pick }) => {
      if (pick.kind !== "person" || !personIds.has(pick.personId)) {
        return [];
      }
      const shape = document.createElementNS(SVG, "path");
      shape.setAttribute("d", d);
      shape.setAttribute("transform", `matrix(${matrix.join(" ")})`);
      return [shape];
    });
    shapesRef.current?.replaceChildren(...shapes);
  }, [personIds, picksRef]);
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full"
      data-slot="poster-veil"
      viewBox={`0 0 ${width} ${height}`}
    >
      <g fill={colour} fillOpacity="0.82" ref={shapesRef} />
    </svg>
  );
};
