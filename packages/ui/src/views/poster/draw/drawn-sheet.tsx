import { useEffect, useLayoutEffect, useRef } from "react";
import type { ReactNode, RefObject } from "react";

import { sharedDrawer } from "./client";
import type { SheetData } from "./protocol";
import type { PickArea } from "./scene";
import { createStage } from "./stage";
import type { Stage } from "./stage";

/** Reads the drawing as SVG, for a file; set while a sheet is drawn apart. */
export type DrawnSvg = () => Promise<SVGSVGElement | null>;

const NO_PICKS: readonly PickArea[] = [];

const svgOf = (markup: string | null): SVGSVGElement | null => {
  const root = markup
    ? new DOMParser().parseFromString(markup, "image/svg+xml").documentElement
    : null;
  return root instanceof SVGSVGElement ? root : null;
};

/**
 * A large poster as pictures a worker paints (`createStage`), in place of
 * its thousands of shapes: the page stays free while it is drawn, moved
 * and changed. `children` lie over it, in the sheet's millimetres.
 */
export const DrawnSheet = ({
  sheet,
  label,
  className,
  background,
  picksRef,
  svgRef,
  onBroken,
  children,
}: {
  sheet: SheetData;
  label: string;
  className: string;
  /** The paper's colour, there before the first picture is. */
  background: string;
  /** What can be pressed on the sheet shown. */
  picksRef: RefObject<readonly PickArea[]>;
  svgRef: RefObject<DrawnSvg | null>;
  /** The worker could not draw: the page draws the poster itself. */
  onBroken: (error: unknown) => void;
  children?: ReactNode;
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const wholeRef = useRef<HTMLCanvasElement>(null);
  const nearRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<Stage | null>(null);
  useEffect(() => {
    const host = hostRef.current;
    const whole = wholeRef.current;
    const near = nearRef.current;
    const stage =
      host && whole && near
        ? createStage(host, whole, near, sharedDrawer())
        : null;
    stageRef.current = stage;
    svgRef.current = stage ? async () => svgOf(await stage.markup()) : null;
    return () => {
      stage?.close();
      stageRef.current = null;
      svgRef.current = null;
      picksRef.current = NO_PICKS;
    };
  }, [picksRef, svgRef]);
  // Said to assistive technology, and so to a test: the picture shown is
  // not yet the sheet asked for. With the change itself, not after it.
  const paintedRef = useRef<SheetData | null>(null);
  useLayoutEffect(() => {
    wholeRef.current?.setAttribute(
      "aria-busy",
      String(paintedRef.current !== sheet)
    );
  }, [sheet]);
  useEffect(() => {
    void (async () => {
      try {
        const picks = await stageRef.current?.show(sheet);
        if (picks) {
          picksRef.current = picks;
          paintedRef.current = sheet;
          wholeRef.current?.setAttribute("aria-busy", "false");
        }
      } catch (error) {
        // A sheet that was left meanwhile (its worker closed) is not broken.
        if (stageRef.current) {
          onBroken(error);
        }
      }
    })();
  }, [sheet, picksRef, onBroken]);
  return (
    <div
      className={className}
      data-slot="poster-drawn"
      ref={hostRef}
      style={{
        background,
        height: sheet.height,
        position: "relative",
        width: sheet.width,
      }}
    >
      <canvas
        aria-label={label}
        ref={wholeRef}
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a canvas is a picture only by its role; there is no element for one that is drawn
        role="img"
        style={{
          height: "100%",
          inset: 0,
          position: "absolute",
          width: "100%",
        }}
      />
      <canvas
        aria-hidden="true"
        hidden
        ref={nearRef}
        // Presses go to the picture under it, which is the poster.
        style={{ pointerEvents: "none", position: "absolute" }}
      />
      {children}
    </div>
  );
};
