import { useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

import { prefersReducedMotion } from "../../components/canvas/canvas";
import { enterOpacity, glide, mixRoute, useStaged } from "../tree/glide";
import type { Move } from "../tree/glide";
import { isStill, leavingOf, mixShape, planChartMotion } from "./motion";
import type { ChartMotion, Leaving } from "./motion";
import { elbowPath, shapePath } from "./scene/shape";
import type { SceneShape } from "./scene/shape";
import type { ChartScene } from "./scene/types";

const NOTHING: Leaving = { links: new Set(), nodes: new Set() };

/** What of `shown` fades before `next` comes, if the two share anything. */
const goneFrom = (shown: ChartScene, next: ChartScene): Leaving | null => {
  const gone = leavingOf(shown, next);
  // A chart that shares nothing with the next one is simply replaced.
  const fades = gone.nodes.size > 0 && gone.nodes.size < shown.nodes.length;
  return fades ? gone : null;
};

/**
 * Shows the chart of another person in two beats, like the tree: first
 * what the new one no longer has fades from the old one (`leaving`), then
 * the new one is shown and `useChartMotion` moves the rest. Without
 * anything to fade, the new chart is shown at once.
 */
export const useStagedScene = (
  latest: ChartScene
): { scene: ChartScene; leaving: Leaving } => {
  const { shown, leaving } = useStaged(latest, NOTHING, goneFrom);
  return { leaving, scene: shown };
};

/** The chart's elements with `data-<name>`, by that value. */
const byData = (
  svg: SVGSVGElement,
  name: "sosa" | "link"
): Map<string, SVGElement> => {
  const found = new Map<string, SVGElement>();
  for (const element of svg.querySelectorAll<SVGElement>(`[data-${name}]`)) {
    found.set(element.dataset[name] ?? "", element);
  }
  return found;
};

/** A slot on its way, with the parts of it the motion writes to. */
interface MovingSlot {
  move: Move<SceneShape>;
  slot: SVGElement;
  content: SVGElement | null;
}

/**
 * Asked for anew each time: the outline for hover or focus can come and
 * go while the slot moves.
 */
const setOutline = ({ slot }: MovingSlot, d: string): void => {
  for (const path of slot.querySelectorAll("[data-outline]")) {
    path.setAttribute("d", d);
  }
};

const setOpacity = (elements: readonly SVGElement[], value: string): void => {
  for (const element of elements) {
    element.style.setProperty("opacity", value);
  }
};

/**
 * Runs a planned motion on the chart's own elements and returns how to
 * end it. A box takes its content along; a bent card of the fan changes
 * its form on the way, so its text only appears where it arrives.
 */
const run = (motion: ChartMotion, svg: SVGSVGElement): (() => void) => {
  const slotOf = byData(svg, "sosa");
  const linkOf = byData(svg, "link");
  const slots: MovingSlot[] = [];
  /** What appears on arrival: new slots and lines, and re-bent texts. */
  const appearing: SVGElement[] = [];
  for (const [sosa, move] of motion.nodes) {
    const slot = slotOf.get(String(sosa));
    if (slot) {
      const content = slot.querySelector<SVGElement>("[data-content]");
      slots.push({ content, move, slot });
      const carried = move.from.kind === "box" && move.to.kind === "box";
      if (content && !carried) {
        appearing.push(content);
      }
    }
  }
  const links = [...motion.links].map(([id, move]) => ({
    move,
    path: linkOf.get(id),
  }));
  const entering = [
    ...[...motion.enteringNodes].map((sosa) => slotOf.get(String(sosa))),
    ...[...motion.enteringLinks].map((id) => linkOf.get(id)),
  ];
  for (const element of entering) {
    if (element) {
      appearing.push(element);
    }
  }
  let appeared = "";

  const show = (progress: number, time: number): void => {
    for (const slot of slots) {
      const shape = mixShape(slot.move, progress);
      setOutline(slot, shapePath(shape));
      const { to } = slot.move;
      if (shape.kind === "box" && to.kind === "box") {
        slot.content?.setAttribute(
          "transform",
          `translate(${shape.x - to.x} ${shape.y - to.y})`
        );
      }
    }
    for (const { move, path } of links) {
      path?.setAttribute("d", elbowPath(mixRoute(move, progress)));
    }
    const opacity = String(enterOpacity(time));
    if (opacity !== appeared) {
      appeared = opacity;
      setOpacity(appearing, opacity);
    }
  };

  /**
   * Leaves everything as React drew it for the new chart, and lets go of
   * the elements: the handle of a finished motion is kept until the next.
   */
  const settle = (): void => {
    for (const slot of slots) {
      setOutline(slot, shapePath(slot.move.to));
      slot.content?.removeAttribute("transform");
    }
    for (const { move, path } of links) {
      path?.setAttribute("d", elbowPath(move.to));
    }
    for (const element of appearing) {
      element.style.removeProperty("opacity");
    }
    slots.length = 0;
    links.length = 0;
    appearing.length = 0;
  };

  let done = false;
  const cancel = glide(show, () => {
    done = true;
    settle();
  });
  return () => {
    if (!done) {
      done = true;
      cancel();
      settle();
    }
  };
};

/**
 * Moves the chart to the one of another root person as one motion: every
 * ancestor both charts show glides from the old slot to the new one, with
 * the lines between them; what is new appears as they arrive.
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
