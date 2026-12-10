import { useEffect, useLayoutEffect } from "react";
import type { RefObject } from "react";

import { prefersReducedMotion } from "../../components/canvas/canvas";
import { PERSON_ATTRIBUTE } from "../../components/person-card";
import { currentRoute } from "../../state/router";
import type { TreeMode } from "../../state/router";
import { appearing, glide, MOTION_LIMIT } from "./glide";
import type { Point } from "./glide";

/*
 * From one kind of tree to another (family graph, fan chart, pedigree) the
 * persons both show keep their identity: each starts where it stood in the
 * old picture and glides to its place in the new one, and what only the
 * new one has appears as they arrive (docs/adr/009). The pictures are
 * drawn in different ways, so this goes by where a person is on screen
 * and by nothing else.
 */

/** A picture that is older than this is no longer where one came from. */
const FRESH_MS = 3000;
/** Less than this is no way at all. */
const NEAR = 1;

/** Where the persons stood in the variant that was left for `to`. */
let left: { at: number; to: TreeMode; places: Map<string, Point> } | null =
  null;

const centreOf = (element: Element): Point => {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};

/** Each person once, where the picture shows them first. */
const personsIn = (root: Element): Map<string, Element> => {
  const persons = new Map<string, Element>();
  for (const element of root.querySelectorAll(`[${PERSON_ATTRIBUTE}]`)) {
    const personId = element.getAttribute(PERSON_ATTRIBUTE);
    if (personId && !persons.has(personId)) {
      persons.set(personId, element);
    }
  }
  return persons;
};

/** Whether any of the box is in the window. */
const inSight = ({ x, y }: Point): boolean =>
  x >= 0 && y >= 0 && x <= window.innerWidth && y <= window.innerHeight;

const remember = (root: Element, to: TreeMode): void => {
  const places = new Map<string, Point>();
  for (const [personId, element] of personsIn(root)) {
    const place = centreOf(element);
    if (inSight(place)) {
      places.set(personId, place);
    }
  }
  left = { at: performance.now(), places, to };
};

/** The variant the address names; `null` away from the tree. */
const variantNow = (): TreeMode | null => {
  const route = currentRoute();
  return route.view === "tree" ? (route.mode ?? "graph") : null;
};

/**
 * Where the persons stood in the variant that was just left for this
 * one. Not used up by asking: an effect may run twice (StrictMode); the
 * next change of address forgets it.
 */
const leftPlaces = (): Map<string, Point> | null => {
  const fresh = left !== null && performance.now() - left.at < FRESH_MS;
  return left && fresh && left.to === variantNow() ? left.places : null;
};

/** How many pixels one unit of the element's own space takes on screen. */
const scaleOf = (element: Element): number => {
  if (element instanceof SVGGraphicsElement) {
    return element.getScreenCTM()?.a ?? 1;
  }
  const width = element instanceof HTMLElement ? element.offsetWidth : 0;
  return width > 0 ? element.getBoundingClientRect().width / width : 1;
};

interface Carried {
  element: HTMLElement | SVGElement;
  /** How far from its place it starts, in its own units. */
  from: Point;
}

const isStyled = (element: Element): element is HTMLElement | SVGElement =>
  element instanceof HTMLElement || element instanceof SVGElement;

const planCarry = (root: Element, places: Map<string, Point>): Carried[] => {
  const carried: Carried[] = [];
  for (const [personId, person] of personsIn(root)) {
    const old = places.get(personId);
    // A node of the graph moves as a whole, with the room around it.
    const element = person.closest("[data-motion-id]") ?? person;
    if (old && isStyled(element)) {
      const now = centreOf(person);
      const scale = scaleOf(element);
      const from = { x: (old.x - now.x) / scale, y: (old.y - now.y) / scale };
      if (Math.abs(from.x) > NEAR || Math.abs(from.y) > NEAR) {
        carried.push({ element, from });
      }
    }
  }
  return carried;
};

/** Waits for the page change the picture arrives with, where there is one. */
const pageChange = async (): Promise<void> => {
  try {
    await document.activeViewTransition?.ready;
  } catch {
    // Skipped: the picture is simply there.
  }
};

/** The second beat, what is only around the persons, takes this long. */
const LATER_MS = 420;

const run = (
  carried: Carried[],
  rest: readonly Element[],
  later: readonly Element[]
): (() => void) => {
  const moving = new Set<Element>(carried.map(({ element }) => element));
  const waiting = later.filter((element) => !moving.has(element));
  const held = new Set<Element>(waiting);
  const others = appearing(
    rest.filter((element) => !(moving.has(element) || held.has(element)))
  );
  // Comes after the persons have arrived, one after another.
  const after = appearing(waiting, { from: 0, spread: 0.5 });
  const show = (progress: number, time: number): void => {
    const away = 1 - progress;
    for (const { element, from } of carried) {
      element.style.setProperty(
        "translate",
        `${from.x * away}px ${from.y * away}px`
      );
    }
    others.at(time);
  };
  const settle = (): void => {
    for (const { element } of carried) {
      element.style.removeProperty("translate");
    }
    others.arrive();
  };
  const settleLater = (): void => {
    after.arrive();
  };
  let cancel: (() => void) | null = null;
  let over = false;
  // Everybody stands where they stood before the first frame is seen.
  show(0, 0);
  after.at(0);
  const start = async (): Promise<void> => {
    await pageChange();
    if (!over) {
      cancel = glide(show, () => {
        settle();
        cancel =
          waiting.length > 0
            ? glide(
                (_, time) => {
                  after.at(time);
                },
                settleLater,
                LATER_MS
              )
            : null;
        if (!cancel) {
          settleLater();
        }
      });
    }
  };
  void start();
  return () => {
    over = true;
    cancel?.();
    settle();
    settleLater();
  };
};

/** Starts the carry into the picture under `root`, if there is one. */
const carryInto = (
  root: Element,
  rest: string,
  later: string | undefined
): (() => void) | undefined => {
  const places = prefersReducedMotion() ? null : leftPlaces();
  if (!places) {
    return undefined;
  }
  const others = [...root.querySelectorAll(rest)];
  // Too much to move frame by frame: the picture is simply there.
  if (others.length > MOTION_LIMIT) {
    return undefined;
  }
  const carried = planCarry(root, places);
  const afterwards = later ? [...root.querySelectorAll(later)] : [];
  return carried.length > 0 ? run(carried, others, afterwards) : undefined;
};

/**
 * For a tree variant: `drawing` is an element of its picture (its parent
 * holds everything that is drawn, each person marked with
 * `data-person-id`), `rest` selects whatever else in it is drawn per
 * person or line. Coming from another variant, the persons both show
 * glide over from where they stood; this variant in turn remembers where
 * its persons stand when it is left for another. `later` selects what
 * comes only once the persons have arrived, one after another (the outer
 * rings of the Umfeld), so the picture opens in two beats.
 */
export const useCarried = (
  drawing: RefObject<Element | null>,
  rest: string,
  later?: string
): void => {
  // Once, for the picture this variant starts with.
  useLayoutEffect(() => {
    const root = drawing.current?.parentElement;
    const stop = root ? carryInto(root, rest, later) : undefined;
    return () => {
      stop?.();
    };
  }, [drawing, rest, later]);

  useEffect(() => {
    // The variant this one is: the address when it came.
    const own = variantNow();
    // The address has changed and the picture has not yet: this is the
    // last moment the old places can be read. Only a change of variant
    // needs them; anything else ends what was remembered before.
    const note = (): void => {
      const root = drawing.current?.parentElement;
      const next = variantNow();
      if (root && own && next && next !== own) {
        remember(root, next);
      } else {
        left = null;
      }
    };
    globalThis.addEventListener("hashchange", note);
    return () => {
      globalThis.removeEventListener("hashchange", note);
    };
  }, [drawing]);
};
