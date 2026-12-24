import { useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

import { prefersReducedMotion } from "../../components/canvas/canvas";
import type { CanvasController } from "../../components/canvas/canvas";
import { glide } from "../../lib/glide";
import { appearing, byData, mix } from "../tree/glide";
import type { Point } from "../tree/glide";
import type { CircleLayout } from "./layout";

/** One circle as it is drawn: its layout around its person. */
export interface CircleScene {
  layout: CircleLayout;
  rootId: string;
}

/** The key a card carries in `data-circle-key`: the middle has its person. */
export const CENTER_KEY = (rootId: string): string => rootId;

/** Where each card's centre stands in canvas units, by its key. */
const centresOf = ({ layout, rootId }: CircleScene): Map<string, Point> => {
  const { extent } = layout;
  const centres = new Map<string, Point>([
    [CENTER_KEY(rootId), { x: extent, y: extent }],
  ]);
  for (const member of layout.members) {
    centres.set(member.key, { x: extent + member.x, y: extent + member.y });
  }
  return centres;
};

/** What the next circle no longer has: it fades before the rest moves. */
export const goneFrom = (
  shown: CircleScene,
  next: CircleScene
): Set<string> | null => {
  if (shown.layout === next.layout) {
    return null;
  }
  const kept = centresOf(next);
  const gone = new Set(
    [...centresOf(shown).keys()].filter((key) => !kept.has(key))
  );
  return gone.size > 0 ? gone : null;
};

/**
 * Moves one circle into the next, like every tree (`tree/glide.ts`): the
 * person pressed keeps their place on screen as they become the middle,
 * everyone both circles have glides to their new place, what is new
 * appears as they arrive, and the view glides to centre the new middle.
 *
 * `orbitsRef` is the drawing of the orbits; the cards are its siblings.
 */
export const useCircleMotion = (
  scene: CircleScene,
  controller: CanvasController,
  orbitsRef: RefObject<SVGSVGElement | null>
): void => {
  const shown = useRef<CircleScene>(null);
  const stop = useRef<(() => void) | null>(null);
  const follow = useRef(0);

  useLayoutEffect(() => {
    const before = shown.current;
    shown.current = scene;
    stop.current?.();
    stop.current = null;
    cancelAnimationFrame(follow.current);
    const orbits = orbitsRef.current;
    const world = orbits?.parentElement;
    if (!(before && world) || before.layout === scene.layout) {
      return;
    }
    // The view centres the new middle in any case.
    follow.current = requestAnimationFrame(() => {
      controller.start();
    });
    if (prefersReducedMotion()) {
      return;
    }
    const from = centresOf(before);
    const to = centresOf(scene);
    // The new middle stays where it was pressed, as the tree's root does.
    const key = CENTER_KEY(scene.rootId);
    const was = from.get(key);
    const is = to.get(key);
    const moved = was && is ? { x: is.x - was.x, y: is.y - was.y } : null;
    const offset =
      moved && (moved.x !== 0 || moved.y !== 0)
        ? controller.hold(moved.x, moved.y)
        : { x: 0, y: 0 };

    const cards = byData<HTMLElement>(world, "circle-key");
    const moving: { element: HTMLElement; dx: number; dy: number }[] = [];
    const fresh: Element[] = [orbits];
    for (const [cardKey, element] of cards) {
      const start = from.get(cardKey);
      const end = to.get(cardKey);
      if (start && end) {
        moving.push({
          dx: start.x + offset.x - end.x,
          dy: start.y + offset.y - end.y,
          element,
        });
      } else {
        fresh.push(element);
      }
    }
    const appear = appearing(fresh);
    const place = (progress: number) => {
      for (const { element, dx, dy } of moving) {
        const x = mix(dx, 0, progress);
        const y = mix(dy, 0, progress);
        element.style.setProperty("transform", `translate(${x}px, ${y}px)`);
      }
    };
    place(0);
    appear.at(0);
    stop.current = glide(
      (progress, time) => {
        place(progress);
        appear.at(time);
      },
      () => {
        for (const { element } of moving) {
          element.style.removeProperty("transform");
        }
        appear.arrive();
        stop.current = null;
      }
    );
  }, [scene, controller, orbitsRef]);

  useLayoutEffect(
    () => () => {
      cancelAnimationFrame(follow.current);
      stop.current?.();
    },
    []
  );
};
