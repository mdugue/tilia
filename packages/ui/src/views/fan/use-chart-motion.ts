import { useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

import { prefersReducedMotion } from "../../components/canvas/canvas";
import { glide } from "../../lib/glide";
import { routePath } from "../graph/layout/path";
import { appearing, byData, mixRoute, useStaged } from "../tree/glide";
import type { Move } from "../tree/glide";
import { isStill, leavingOf, mixShape, planChartMotion } from "./motion";
import type { ChartMotion, Leaving } from "./motion";
import { shapePath } from "./scene/shape";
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
export const useStagedScene = (latest: ChartScene) =>
  useStaged(latest, NOTHING, goneFrom);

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

/**
 * Runs a planned motion on the chart's own elements and returns how to
 * end it. A box takes its content along; a bent card of the fan changes
 * its form on the way, so its text only appears where it arrives.
 */
const run = (motion: ChartMotion, svg: SVGSVGElement): (() => void) => {
  const slotOf = byData<SVGElement>(svg, "sosa");
  const linkOf = byData<SVGElement>(svg, "link");
  const slots: MovingSlot[] = [];
  /** Texts that are bent anew: they appear where they arrive. */
  const rebent: SVGElement[] = [];
  for (const [sosa, move] of motion.nodes) {
    const slot = slotOf.get(String(sosa));
    if (slot) {
      const content = slot.querySelector<SVGElement>("[data-content]");
      slots.push({ content, move, slot });
      const carried = move.from.kind === "box" && move.to.kind === "box";
      if (content && !carried) {
        rebent.push(content);
      }
    }
  }
  const links = [...motion.links].map(([id, move]) => ({
    move,
    path: linkOf.get(id),
  }));
  const entering = appearing([
    ...rebent,
    ...[...motion.enteringNodes].map((sosa) => slotOf.get(String(sosa))),
    ...[...motion.enteringLinks].map((id) => linkOf.get(id)),
  ]);

  const show = (progress: number, time: number): void => {
    for (const slot of slots) {
      const shape = mixShape(slot.move, progress);
      setOutline(slot, shapePath(shape));
      const { to } = slot.move;
      if (shape.kind === "box" && to.kind === "box") {
        slot.content?.setAttribute(
          "transform",
          `translate(${shape.x} ${shape.y}) scale(${shape.scale / to.scale}) translate(${-to.x} ${-to.y})`
        );
      }
    }
    for (const { move, path } of links) {
      path?.setAttribute("d", routePath(mixRoute(move, progress)));
    }
    entering.at(time);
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
      path?.setAttribute("d", routePath(move.to));
    }
    entering.arrive();
    slots.length = 0;
    links.length = 0;
  };

  const cancel = glide(show, settle);
  return () => {
    cancel();
    settle();
  };
};

/** The way from one chart to the next, where there is one to be seen. */
const motionBetween = (
  before: ChartScene | null,
  scene: ChartScene
): ChartMotion | null => {
  if (!before || before === scene || prefersReducedMotion()) {
    return null;
  }
  const motion = planChartMotion(before, scene);
  // Nothing both charts share: the new one is simply there.
  const shared = motion.enteringNodes.size < scene.nodes.length;
  return shared && !isStill(motion) ? motion : null;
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

  useLayoutEffect(() => {
    const motion = motionBetween(shown.current, scene);
    shown.current = scene;
    const svg = svgRef.current;
    // What this returns ends the motion: before the next one, and at the end.
    return motion && svg ? run(motion, svg) : undefined;
  }, [scene, svgRef]);
};
