import { useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";

import type { CanvasController } from "../../../components/canvas/canvas";
import {
  easeOut,
  enterOpacity,
  EXIT_MS,
  GLIDE_MS,
  prefersReducedMotion,
} from "../../tree/glide";
import {
  isStill,
  leavingIds,
  mixPoint,
  mixRoute,
  planMotion,
} from "../layout/motion";
import type { Motion, Scene } from "../layout/motion";
import { routePath } from "../layout/path";
import type { LayoutNode, Point } from "../layout/types";
import { shellTransform } from "./node-shell";
import { useGraphView } from "./state";
import type { LaidOutGraph } from "./use-graph-layout";

/** Above this many moving parts a new layout is shown at once. */
const MOTION_LIMIT = 900;

const NONE: ReadonlySet<string> = new Set();

/**
 * Shows a new layout in two beats: first what it no longer has fades from
 * the old one (`leaving`), then the new one is shown and `useMotion` moves
 * the rest. Without anything to fade, the new layout is shown at once.
 */
export const useStagedGraph = (
  graph: LaidOutGraph
): { graph: LaidOutGraph; leaving: ReadonlySet<string> } => {
  const [shown, setShown] = useState(graph);
  const [leaving, setLeaving] = useState(NONE);
  const [target, setTarget] = useState(graph);

  if (target !== graph) {
    setTarget(graph);
    const gone = prefersReducedMotion()
      ? NONE
      : leavingIds(
          [...shown.layout.nodes, ...shown.model.edges],
          [...graph.layout.nodes, ...graph.model.edges]
        );
    setLeaving(gone);
    if (gone.size === 0) {
      setShown(graph);
    }
  }

  useLayoutEffect(() => {
    const timer =
      leaving.size === 0
        ? undefined
        : setTimeout(() => {
            setLeaving(NONE);
            setShown(target);
          }, EXIT_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [leaving, target]);

  return { graph: shown, leaving };
};

interface Running {
  frame: number;
  /** Where the moving nodes and routes are right now. */
  nodes: Map<string, Point>;
  edges: Map<string, Point[]>;
  /**
   * Ends it where it is. The nodes and lines are not put anywhere: by then
   * React has placed them for a newer layout, and a new motion starts there.
   */
  stop: () => void;
  /** It has arrived or was stopped. */
  done: boolean;
}

const elementsById = (
  world: Element
): Map<string, HTMLElement | SVGElement> => {
  const elements = new Map<string, HTMLElement | SVGElement>();
  for (const element of world.querySelectorAll<HTMLElement | SVGElement>(
    "[data-motion-id]"
  )) {
    const id = element.dataset.motionId;
    if (id !== undefined) {
      elements.set(id, element);
    }
  }
  return elements;
};

const setRoute = (group: Element, points: readonly Point[]): void => {
  const d = routePath(points);
  for (const path of group.querySelectorAll("path")) {
    path.setAttribute("d", d);
  }
};

/** Runs a planned motion on the nodes and lines in `world`. */
const run = (motion: Motion, world: Element): Running => {
  const elements = elementsById(world);
  const start = performance.now();
  const running: Running = {
    done: false,
    edges: new Map(),
    frame: 0,
    nodes: new Map(),
    stop: () => {
      cancelAnimationFrame(running.frame);
      running.done = true;
      for (const id of motion.entering) {
        elements.get(id)?.style.removeProperty("opacity");
      }
    },
  };

  const show = (time: number): void => {
    const progress = easeOut(time);
    for (const [id, move] of motion.nodes) {
      const point = mixPoint(move, progress);
      running.nodes.set(id, point);
      elements.get(id)?.style.setProperty("transform", shellTransform(point));
    }
    for (const [id, move] of motion.edges) {
      const route = mixRoute(move, progress);
      running.edges.set(id, route);
      const group = elements.get(id);
      if (group) {
        setRoute(group, route);
      }
    }
    const opacity = String(enterOpacity(time));
    for (const id of motion.entering) {
      elements.get(id)?.style.setProperty("opacity", opacity);
    }
  };

  const step = (now: number): void => {
    const time = Math.min(1, (now - start) / GLIDE_MS);
    if (time < 1) {
      show(time);
      running.frame = requestAnimationFrame(step);
    } else {
      show(1);
      running.stop();
    }
  };
  show(0);
  running.frame = requestAnimationFrame(step);
  return running;
};

/** Puts what a stopped motion left in between where `scene` has it. */
const settle = (paused: Running, scene: Scene, world: Element): void => {
  const elements = elementsById(world);
  for (const { id, box } of scene.nodes) {
    if (paused.nodes.has(id)) {
      elements.get(id)?.style.setProperty("transform", shellTransform(box));
    }
  }
  for (const { id, points } of scene.edges) {
    const group = paused.edges.has(id) ? elements.get(id) : undefined;
    if (group) {
      setRoute(group, points);
    }
  }
};

const boxOf = (scene: Scene, id: string | undefined): LayoutNode | undefined =>
  scene.nodes.find((node) => node.id === id)?.box;

/**
 * The box around the new nodes and the node they hang on, with the empty
 * places a new relative pushed aside: the next one is added there.
 */
const reachOf = (scene: Scene, motion: Motion, anchor: LayoutNode) => {
  const reach = {
    bottom: anchor.y + anchor.height,
    left: anchor.x,
    right: anchor.x + anchor.width,
    top: anchor.y,
  };
  for (const { id, box, kind } of scene.nodes) {
    const pushed = kind === "slot" && motion.nodes.has(id);
    if (motion.entering.has(id) || pushed) {
      reach.left = Math.min(reach.left, box.x);
      reach.top = Math.min(reach.top, box.y);
      reach.right = Math.max(reach.right, box.x + box.width);
      reach.bottom = Math.max(reach.bottom, box.y + box.height);
    }
  }
  return reach;
};

interface Shown {
  scene: Scene;
  focusId: string | undefined;
  /** The tree is shown with its empty places. */
  editing: boolean;
}

/**
 * A tree around another person, or one that gained or lost its empty
 * places: the focus person keeps their place and the view fits the whole.
 */
const isRebuilt = (before: Shown, now: Shown): boolean =>
  before.focusId !== now.focusId || before.editing !== now.editing;

/**
 * Keeps the node the user acted on (or the person the tree is built
 * around) where it is on screen. Returns how far the view was moved for
 * that and where the node is now, if both layouts have it.
 */
const holdAnchor = (
  before: Shown,
  now: Shown,
  controller: CanvasController
): { offset: Point; anchor: LayoutNode | undefined } => {
  const refocused = isRebuilt(before, now);
  const anchorId = refocused
    ? now.focusId
    : (useGraphView.getState().anchorNodeId ?? now.focusId);
  const from = boxOf(before.scene, anchorId);
  const to = boxOf(now.scene, anchorId);
  const offset =
    from && to ? { x: to.x - from.x, y: to.y - from.y } : { x: 0, y: 0 };
  if (offset.x !== 0 || offset.y !== 0) {
    controller.hold(offset.x, offset.y);
  }
  return { anchor: from && to, offset };
};

/**
 * Moves the tree from one layout to the next as one motion: the node the
 * user acted on (or the person the tree is built around) stays where it is
 * on screen, the other nodes glide to their new places with their lines
 * attached, and what is new appears as they arrive. A new person to build
 * the tree around keeps their place too, and the view then glides to show
 * the whole tree; the same goes for entering and leaving `editing`.
 *
 * `edgesRef` is the SVG of the lines; the nodes are its siblings.
 */
export const useMotion = (
  scene: Scene,
  focusId: string | undefined,
  editing: boolean,
  controller: CanvasController,
  edgesRef: RefObject<SVGSVGElement | null>
): void => {
  const shown = useRef<Shown>(null);
  const underway = useRef<Running>(null);
  // The view follows one frame later: a glide starts from what was last
  // painted, and that has to be the view that holds the anchor.
  const follow = useRef(0);

  useLayoutEffect(() => {
    const before = shown.current;
    const now = { editing, focusId, scene };
    shown.current = now;
    const interrupted = underway.current;
    // What was still moving starts the new motion from where it is.
    const paused = interrupted?.done === false ? interrupted : undefined;
    underway.current = null;
    interrupted?.stop();
    cancelAnimationFrame(follow.current);
    const world = edgesRef.current?.parentElement;
    if (!(before && world) || before.scene === scene) {
      return;
    }

    const refocused = isRebuilt(before, now);
    const { offset, anchor } = holdAnchor(before, now, controller);
    if (refocused) {
      follow.current = requestAnimationFrame(() => {
        controller.fit();
      });
    }
    const motion = planMotion(before.scene, scene, offset, paused);
    const parts = motion.nodes.size + motion.edges.size + motion.entering.size;
    // Without a node both layouts share there is nothing to follow.
    const jump =
      (refocused && !anchor) ||
      prefersReducedMotion() ||
      isStill(motion) ||
      parts > MOTION_LIMIT;
    if (jump) {
      if (paused) {
        settle(paused, scene, world);
      }
      return;
    }
    if (!refocused && anchor && motion.entering.size > 0) {
      const reach = reachOf(scene, motion, anchor);
      follow.current = requestAnimationFrame(() => {
        controller.reveal(reach);
      });
    }
    underway.current = run(motion, world);
  }, [scene, focusId, editing, controller, edgesRef]);

  useLayoutEffect(
    () => () => {
      cancelAnimationFrame(follow.current);
      underway.current?.stop();
      underway.current = null;
    },
    []
  );
};
