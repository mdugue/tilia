import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode, RefObject } from "react";
import { createPortal } from "react-dom";

import type { PosterDrawing } from "../export";
import { sharedDrawer } from "./client";
import type { SheetData } from "./protocol";
import type { PickArea } from "./scene";
import { createStage } from "./stage";
import type { Stage } from "./stage";

const NO_PICKS: readonly PickArea[] = [];

const svgOf = (markup: string | null): SVGSVGElement | null => {
  const root = markup
    ? new DOMParser().parseFromString(markup, "image/svg+xml").documentElement
    : null;
  return root instanceof SVGSVGElement ? root : null;
};

/**
 * A poster or card as pictures a worker paints (`createStage`), in place of
 * its thousands of shapes: the page stays free while it is drawn, moved
 * and changed. `children` lie over it, in the sheet's millimetres.
 */
export const DrawnSheet = ({
  sheet,
  label,
  className,
  background,
  picksRef,
  drawingRef,
  onBroken,
  onBusy,
  children,
}: {
  sheet: SheetData;
  label: string;
  className: string;
  /** The paper's colour, there before the first picture is. */
  background: string;
  /** What can be pressed on the sheet shown. */
  picksRef: RefObject<readonly PickArea[]>;
  /** The sheet as a file: set while a sheet is drawn apart. */
  drawingRef: RefObject<PosterDrawing | null>;
  /** The worker could not draw: the page draws the poster itself. */
  onBroken: (error: unknown) => void;
  /**
   * Told whether the picture shown is still not the sheet asked for: the
   * page keeps saying that the poster is being made until it is.
   */
  onBusy: (busy: boolean) => void;
  children?: ReactNode;
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const wholeRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<Stage | null>(null);
  /** Where `children` lie: over the sharp picture, which is over the world. */
  const over = useMemo(() => document.createElement("div"), []);
  /** The sheet the picture shows: until it is the one asked for, it is busy. */
  const [painted, setPainted] = useState<SheetData | null>(null);
  // Said once: letting go of a worker that failed fails what it still owed.
  const saidRef = useRef(false);
  const fail = useCallback(
    (error: unknown) => {
      if (!saidRef.current) {
        saidRef.current = true;
        onBroken(error);
      }
    },
    [onBroken]
  );
  useEffect(() => {
    const host = hostRef.current;
    const whole = wholeRef.current;
    const stage =
      host && whole
        ? createStage(host, whole, over, sharedDrawer(), fail)
        : null;
    stageRef.current = stage;
    drawingRef.current = stage
      ? {
          paint: stage.picture,
          svg: async () => svgOf(await stage.markup()),
        }
      : null;
    return () => {
      stage?.close();
      stageRef.current = null;
      drawingRef.current = null;
      picksRef.current = NO_PICKS;
    };
  }, [picksRef, drawingRef, over, fail]);
  useEffect(() => {
    void (async () => {
      try {
        const picks = await stageRef.current?.show(sheet);
        if (picks) {
          picksRef.current = picks;
          setPainted(sheet);
        }
      } catch (error) {
        // A sheet that was left meanwhile (its worker closed) is not broken.
        if (stageRef.current) {
          fail(error);
        }
      }
    })();
  }, [sheet, picksRef, fail]);
  const busy = painted !== sheet;
  // Before the browser paints: the note that the poster is being made
  // stays on screen without a frame between being laid out and being drawn.
  useLayoutEffect(() => {
    onBusy(busy);
    return () => {
      onBusy(false);
    };
  }, [busy, onBusy]);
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
        // Said to assistive technology, and so to a test: the picture
        // shown is not yet the sheet asked for.
        aria-busy={busy}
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
      {children ? createPortal(children, over) : null}
    </div>
  );
};
