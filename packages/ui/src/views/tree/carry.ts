import { useEffect, useLayoutEffect } from "react";
import type { RefObject } from "react";

import { prefersReducedMotion } from "../../components/canvas/canvas";
import { PERSON_ATTRIBUTE } from "../../components/person-card";
import { currentRoute, parseRoute } from "../../state/router";
import { enterOpacity, glide } from "./glide";

/*
 * From one kind of tree to another (family graph, fan chart, pedigree) the
 * persons both show keep their identity: each starts where it stood in the
 * old picture and glides to its place in the new one, and what only the
 * new one has appears as they arrive (docs/adr/009). The pictures are
 * drawn in different ways, so this goes by where a person is on screen
 * and by nothing else.
 */

interface Point {
  x: number;
  y: number;
}

/** A picture that is older than this is no longer where one came from. */
const FRESH_MS = 3000;
/** Less than this is no way at all. */
const NEAR = 1;

let left: { at: number; places: Map<string, Point> } | null = null;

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

const remember = (root: Element): void => {
  const places = new Map<string, Point>();
  for (const [personId, element] of personsIn(root)) {
    const place = centreOf(element);
    if (inSight(place)) {
      places.set(personId, place);
    }
  }
  left = { at: performance.now(), places };
};

/** Where the persons stood in the picture that was just left. */
const leftPlaces = (): Map<string, Point> | null =>
  left && performance.now() - left.at < FRESH_MS ? left.places : null;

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
  const { activeViewTransition } = document as {
    activeViewTransition?: ViewTransition | null;
  };
  try {
    await activeViewTransition?.ready;
  } catch {
    // Skipped: the picture is simply there.
  }
};

const run = (root: Element, carried: Carried[], rest: string): (() => void) => {
  const moving = new Set<Element>(carried.map(({ element }) => element));
  const appearing = [...root.querySelectorAll(rest)].filter(
    (element) => isStyled(element) && !moving.has(element)
  );
  const show = (progress: number, time: number): void => {
    const away = 1 - progress;
    for (const { element, from } of carried) {
      element.style.setProperty(
        "translate",
        `${from.x * away}px ${from.y * away}px`
      );
    }
    const opacity = String(enterOpacity(time));
    for (const element of appearing) {
      if (isStyled(element)) {
        element.style.setProperty("opacity", opacity);
      }
    }
  };
  const settle = (): void => {
    for (const { element } of carried) {
      element.style.removeProperty("translate");
    }
    for (const element of appearing) {
      if (isStyled(element)) {
        element.style.removeProperty("opacity");
      }
    }
  };
  let cancel: (() => void) | null = null;
  let over = false;
  // Everybody stands where they stood before the first frame is seen.
  show(0, 0);
  const start = async (): Promise<void> => {
    await pageChange();
    if (!over) {
      cancel = glide(show, settle);
    }
  };
  void start();
  return () => {
    over = true;
    cancel?.();
    settle();
  };
};

const isTree = (hash: string): boolean => parseRoute(hash).view === "tree";

/**
 * For a tree variant: `drawing` is an element of its picture (its parent
 * holds everything that is drawn, each person marked with
 * `data-person-id`), `rest` selects whatever else in it is drawn per
 * person or line. Coming from another variant, the persons both show
 * glide over from where they stood; this variant in turn remembers where
 * its persons stand when it is left for another.
 */
export const useCarried = (
  drawing: RefObject<Element | null>,
  rest: string
): void => {
  // Once, for the picture this variant starts with.
  useLayoutEffect(() => {
    const root = drawing.current?.parentElement;
    const places = leftPlaces();
    const carried =
      root && places && !prefersReducedMotion() ? planCarry(root, places) : [];
    const stop =
      root && carried.length > 0 ? run(root, carried, rest) : undefined;
    return () => {
      stop?.();
    };
  }, [drawing, rest]);

  useEffect(() => {
    // The address has changed and the picture has not yet: this is the
    // last moment the old places can be read.
    const note = (event: HashChangeEvent): void => {
      const root = drawing.current?.parentElement;
      const stays =
        event.oldURL !== "" &&
        isTree(new URL(event.oldURL).hash) &&
        currentRoute().view === "tree";
      if (root && stays) {
        remember(root);
      }
    };
    globalThis.addEventListener("hashchange", note);
    return () => {
      globalThis.removeEventListener("hashchange", note);
    };
  }, [drawing]);
};
