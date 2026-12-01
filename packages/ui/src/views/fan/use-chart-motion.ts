import { useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";

import {
  easeOut,
  enterOpacity,
  EXIT_MS,
  GLIDE_MS,
  prefersReducedMotion,
} from "../tree/glide";
import {
  isStill,
  leavingOf,
  mixPoints,
  mixShape,
  planChartMotion,
} from "./motion";
import type { ChartMotion, Leaving } from "./motion";
import { elbowPath, shapePath } from "./scene/shape";
import type { ChartScene } from "./scene/types";

const NOTHING: Leaving = { links: new Set(), nodes: new Set() };

/**
 * Shows the chart of another person in two beats, like the tree: first
 * what the new one no longer has fades from the old one (`leaving`), then
 * the new one is shown and `useChartMotion` moves the rest. Without
 * anything to fade, the new chart is shown at once.
 */
export const useStagedScene = (
  scene: ChartScene
): { scene: ChartScene; leaving: Leaving } => {
  const [shown, setShown] = useState(scene);
  const [leaving, setLeaving] = useState(NOTHING);
  const [target, setTarget] = useState(scene);

  if (target !== scene) {
    setTarget(scene);
    const gone = prefersReducedMotion() ? NOTHING : leavingOf(shown, scene);
    // A chart that shares nothing with the next one is simply replaced.
    const fades = gone.nodes.size > 0 && gone.nodes.size < shown.nodes.length;
    setLeaving(fades ? gone : NOTHING);
    if (!fades) {
      setShown(scene);
    }
  }

  useLayoutEffect(() => {
    const timer =
      leaving === NOTHING
        ? undefined
        : setTimeout(() => {
            setLeaving(NOTHING);
            setShown(target);
          }, EXIT_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [leaving, target]);

  return { leaving, scene: shown };
};

/** What the motion moves: marked in the chart's markup. */
const OUTLINE = "[data-outline]";
const CONTENT = "[data-content]";

const slotsIn = (svg: SVGSVGElement): Map<number, SVGElement> => {
  const slots = new Map<number, SVGElement>();
  for (const element of svg.querySelectorAll<SVGElement>("[data-sosa]")) {
    slots.set(Number(element.dataset.sosa), element);
  }
  return slots;
};

const linksIn = (svg: SVGSVGElement): Map<string, SVGElement> => {
  const links = new Map<string, SVGElement>();
  for (const element of svg.querySelectorAll<SVGElement>("[data-link]")) {
    links.set(element.dataset.link ?? "", element);
  }
  return links;
};

const setOutline = (slot: SVGElement, d: string): void => {
  for (const path of slot.querySelectorAll(OUTLINE)) {
    path.setAttribute("d", d);
  }
};

/**
 * Runs a planned motion on the chart's own elements and returns how to
 * end it. A box takes its content along; a bent card of the fan changes
 * its form on the way, so its text only appears where it arrives.
 */
const run = (motion: ChartMotion, svg: SVGSVGElement): (() => void) => {
  const slots = slotsIn(svg);
  const links = linksIn(svg);
  const start = performance.now();
  let frame = 0;

  const show = (time: number): void => {
    const progress = easeOut(time);
    const appeared = String(enterOpacity(time));
    for (const [sosa, move] of motion.nodes) {
      const slot = slots.get(sosa);
      const content = slot?.querySelector<SVGElement>(CONTENT);
      const shape = mixShape(move, progress);
      if (slot) {
        setOutline(slot, shapePath(shape));
      }
      if (shape.kind === "box" && move.to.kind === "box") {
        content?.setAttribute(
          "transform",
          `translate(${shape.x - move.to.x} ${shape.y - move.to.y})`
        );
      } else {
        content?.style.setProperty("opacity", appeared);
      }
    }
    for (const [id, move] of motion.links) {
      links.get(id)?.setAttribute("d", elbowPath(mixPoints(move, progress)));
    }
    for (const sosa of motion.enteringNodes) {
      slots.get(sosa)?.style.setProperty("opacity", appeared);
    }
    for (const id of motion.enteringLinks) {
      links.get(id)?.style.setProperty("opacity", appeared);
    }
  };

  /** Leaves everything as React drew it for the new chart. */
  const stop = (): void => {
    cancelAnimationFrame(frame);
    for (const [sosa, move] of motion.nodes) {
      const slot = slots.get(sosa);
      const content = slot?.querySelector<SVGElement>(CONTENT);
      if (slot) {
        setOutline(slot, shapePath(move.to));
      }
      content?.removeAttribute("transform");
      content?.style.removeProperty("opacity");
    }
    for (const [id, move] of motion.links) {
      links.get(id)?.setAttribute("d", elbowPath(move.to));
    }
    for (const sosa of motion.enteringNodes) {
      slots.get(sosa)?.style.removeProperty("opacity");
    }
    for (const id of motion.enteringLinks) {
      links.get(id)?.style.removeProperty("opacity");
    }
  };

  const step = (now: number): void => {
    const time = Math.min(1, (now - start) / GLIDE_MS);
    if (time < 1) {
      show(time);
      frame = requestAnimationFrame(step);
    } else {
      stop();
    }
  };
  show(0);
  frame = requestAnimationFrame(step);
  return stop;
};

/**
 * Moves the chart to the one of another root person as one motion: every
 * ancestor both charts show glides from the old slot to the new one, with
 * the lines between them; what is new appears as they arrive. `onChange`
 * is called when a chart with another root person has been drawn.
 */
export const useChartMotion = (
  scene: ChartScene,
  svgRef: RefObject<SVGSVGElement | null>
): void => {
  const shown = useRef<ChartScene>(null);
  const underway = useRef<() => void>(null);

  useLayoutEffect(() => {
    const before = shown.current;
    shown.current = scene;
    underway.current?.();
    underway.current = null;
    const svg = svgRef.current;
    if (!(before && svg) || before === scene || prefersReducedMotion()) {
      return;
    }
    const motion = planChartMotion(before, scene);
    // Nothing both charts share: the new one is simply there.
    const shared = motion.enteringNodes.size < scene.nodes.length;
    if (shared && !isStill(motion)) {
      underway.current = run(motion, svg);
    }
  }, [scene, svgRef]);

  useLayoutEffect(
    () => () => {
      underway.current?.();
      underway.current = null;
    },
    []
  );
};
