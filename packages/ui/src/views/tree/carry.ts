import { useEffect, useLayoutEffect, useState } from "react";
import type { RefObject } from "react";

import { prefersReducedMotion } from "../../components/canvas/canvas";
import { PERSON_ATTRIBUTE } from "../../components/person-card";
import { glide } from "../../lib/glide";
import { currentRoute, isTreeForm, pictureOf } from "../../state/router";
import { fly, FLIGHT_MS, shapeOf } from "./flight";
import type { Flight, Shape } from "./flight";
import { appearing, MOTION_LIMIT } from "./glide";
import type { Point } from "./glide";

/*
 * From one view of the family to another (list, tree, map, time) the
 * persons both show keep their identity: each starts where it stood in the
 * old picture and glides to its place in the new one, and what only the
 * new one has appears as they arrive (docs/adr/009). The pictures are
 * drawn in different ways, so this goes by where a person is on screen
 * and by nothing else. Where a person is only a dot, or stands in a list
 * that would cut them off on their way, they fly there in a layer above both
 * views (`CARRIES`, `flight.ts`): the box of the tree becomes the row of the
 * list, the face on the map, the bar in the time.
 */

/** A picture that is older than this is no longer where one came from. */
const FRESH_MS = 3000;
/** Less than this is no way at all. */
const NEAR = 1;

/**
 * Marks the place of a person who does not move there themselves: a row of
 * the list, a dot in a crowd. They fly to it and from it.
 */
export const CARRIES = "data-carries";
/** From one box of the list to the next, in heights of a box. */
const ROW_SHARE = 1.15;
/** A crowd up to this size knows the place of each of its persons. */
export const PLACED = 150;

/** Where a person stands, and how they look there. */
interface Place extends Point {
  /** Marked by `CARRIES`: from here they fly. */
  carries: boolean;
  shape: Shape;
}

/** Where the persons stood in the variant that was left for `to`. */
let left: { to: string; places: Map<string, Place> } | null = null;

const faceIn = (element: Element): Element | null =>
  element.querySelector("[data-face]");

/** The middle of the face, where there is one: the eye follows it. */
const centreOf = (element: Element): Point => {
  const box = (faceIn(element) ?? element).getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};

/** Each person once, where the picture shows them first. */
const personsIn = (root: Element): Map<string, Element> => {
  const persons = new Map<string, Element>();
  for (const attribute of [CARRIES, PERSON_ATTRIBUTE]) {
    for (const element of root.querySelectorAll(`[${attribute}]`)) {
      const personId = element.getAttribute(attribute);
      if (personId && !persons.has(personId)) {
        persons.set(personId, element);
      }
    }
  }
  return persons;
};

/** Whether any of the box is in the window. */
const inSight = ({ x, y }: Point): boolean =>
  x >= 0 && y >= 0 && x <= window.innerWidth && y <= window.innerHeight;

/**
 * A list has room for a few of its persons only. The others stand in it all
 * the same, above and below: this is where, as far as somebody just out of
 * sight would be. Not for thousands, who would only be a flurry.
 */
const placesBeyond = (
  persons: ReadonlyMap<string, Element>,
  order: readonly string[]
): Map<string, Place> => {
  const beyond = new Map<string, Place>();
  const [first] = persons;
  const at = first ? order.indexOf(first[0]) : -1;
  if (!first || at === -1 || order.length > PLACED) {
    return beyond;
  }
  const shape = shapeOf(first[1]);
  const { height, top } = shape.box;
  for (const [index, personId] of order.entries()) {
    if (!persons.has(personId)) {
      const row = top + (index - at) * height * ROW_SHARE;
      // As far as a window away: from further off they would only flash by.
      const far = window.innerHeight;
      const box = {
        ...shape.box,
        top: Math.min(far * 2, Math.max(-far, row)),
      };
      beyond.set(personId, {
        carries: true,
        shape: { ...shape, box, face: null, look: null, part: null, tint: "" },
        x: box.left + box.width / 2,
        y: box.top + height / 2,
      });
    }
  }
  return beyond;
};

const placesIn = (
  root: Element,
  order: readonly string[]
): Map<string, Place> => {
  const persons = personsIn(root);
  const places = placesBeyond(persons, order);
  for (const [personId, element] of persons) {
    const place = centreOf(element);
    if (inSight(place)) {
      places.set(personId, {
        ...place,
        carries: element.hasAttribute(CARRIES),
        shape: shapeOf(element),
      });
    }
  }
  return places;
};

const remember = (
  root: Element,
  to: string,
  order: readonly string[]
): void => {
  const mine = { places: placesIn(root, order), to };
  left = mine;
  // Their looks hold on to the whole picture they were in.
  setTimeout(() => {
    if (left === mine) {
      left = null;
    }
  }, FRESH_MS);
};

/**
 * The view the address names; `null` away from the family. All trees are one:
 * between them `tree/picture/use-motion.ts` moves everybody. The list by
 * persons and by families are two.
 */
const variantNow = (): string | null => {
  const route = currentRoute();
  const picture = pictureOf(route);
  if (picture === "list") {
    return route.view === "family" && route.group === "families"
      ? "families"
      : "list";
  }
  return picture && isTreeForm(picture) ? "tree" : picture;
};

/**
 * Where the persons stood in the variant that was just left for this
 * one. Not used up by asking: an effect may run twice (StrictMode); the
 * next change of address forgets it.
 */
const leftPlaces = (): Map<string, Place> | null =>
  left?.to === variantNow() ? left.places : null;

/** Whether somebody comes from another view of the same persons. */
export const isCarried = (): boolean => leftPlaces() !== null;

const NOBODY: ReadonlySet<string> = new Set();

/**
 * Who was in sight in the view somebody comes from, for a picture that
 * draws its persons in a few strokes: it marks the places of these
 * (`CARRIES`) without an element for each of thousands.
 */
export const useArriving = (): ReadonlySet<string> => {
  // oxlint-disable-next-line react/hook-use-state -- those of the arrival, never set again
  const [arriving] = useState<ReadonlySet<string>>(() => {
    const places = leftPlaces();
    return places ? new Set(places.keys()) : NOBODY;
  });
  return arriving;
};

/**
 * How many pixels one unit takes on screen of the space the element is moved
 * in: that of its parent, since it may keep its own size at every zoom.
 */
const scaleOf = (element: Element): number => {
  if (element instanceof SVGGraphicsElement) {
    return element.getScreenCTM()?.a ?? 1;
  }
  const parent = element.parentElement;
  const around = parent && parent.offsetWidth > 0 ? parent : element;
  const width = around instanceof HTMLElement ? around.offsetWidth : 0;
  return width > 0 ? around.getBoundingClientRect().width / width : 1;
};

/** Whether they fly, above both views. */
const isFlight = (person: Element, old: Place): boolean =>
  old.carries || person.hasAttribute(CARRIES);

interface Carried {
  element: HTMLElement | SVGElement;
  /** How far from its place it starts, in its own units. */
  from: Point;
}

const isStyled = (element: Element): element is HTMLElement | SVGElement =>
  element instanceof HTMLElement || element instanceof SVGElement;

const planCarry = (
  persons: Map<string, Element>,
  places: Map<string, Place>
): Carried[] => {
  const carried: Carried[] = [];
  for (const [personId, person] of persons) {
    const old = places.get(personId);
    // A person of a tree moves as a whole, with the room around them.
    const element = person.closest("[data-part]") ?? person;
    if (old && !isFlight(person, old) && isStyled(element)) {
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

/** What the browser animates of the page change that is running. */
const pageMotions = (part: string): Animation[] =>
  document.getAnimations().filter(({ effect }) => {
    const layer =
      effect instanceof KeyframeEffect ? effect.pseudoElement : null;
    return layer?.startsWith(`::view-transition${part}`) ?? false;
  });

/** The mark in the menu glides on for longer, and is nearly there by then. */
const BRIEF_MS = 150;
const isBrief = ({ effect }: Animation): boolean =>
  Number(effect?.getTiming().duration ?? 0) <= BRIEF_MS;

/**
 * Waits for the page change the picture arrives with, where there is one. A
 * picture that had to be laid out first comes when the page change is under
 * way, whose images lie over everything: once the old page is gone it ends,
 * so that those who fly are seen.
 */
const pageChange = async (): Promise<void> => {
  const change = document.activeViewTransition;
  if (!change) {
    return;
  }
  const isLate = pageMotions("").length > 0;
  try {
    await change.ready;
    if (isLate) {
      await Promise.all(
        pageMotions("-old")
          .filter(isBrief)
          .map(async (motion) => await motion.finished)
      );
      change.skipTransition();
    }
  } catch {
    // Skipped: the picture is simply there.
  }
};

/** Those whose place is marked, each with their way. */
const planFlights = (
  persons: ReadonlyMap<string, Element>,
  places: ReadonlyMap<string, Place>,
  beyond: ReadonlyMap<string, Place>
): Flight[] => {
  const flights: Flight[] = [];
  for (const [personId, person] of persons) {
    const old = places.get(personId);
    if (old && isFlight(person, old)) {
      flights.push({ from: old.shape, to: shapeOf(person) });
    }
  }
  // Out of sight in the list, they leave the old picture for there.
  for (const [personId, { shape }] of beyond) {
    const old = places.get(personId);
    if (old) {
      flights.push({ from: old.shape, to: shape });
    }
  }
  return flights;
};

const NOWHERE: ReadonlyMap<string, Place> = new Map();
const NO_ORDER: readonly string[] = [];

const paneOf = (root: Element): Element | null =>
  root.closest('[data-slot="page-body"]');

/** The second beat, what is only around the persons, takes this long. */
const LATER_MS = 420;

const run = (
  carried: Carried[],
  rest: readonly Element[],
  later: readonly Element[],
  duration?: number
): (() => void) => {
  const moving = new Set<Element>(carried.map(({ element }) => element));
  const waiting = new Set(later.filter((element) => !moving.has(element)));
  const others = appearing(
    rest.filter((element) => !(moving.has(element) || waiting.has(element)))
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
  let cancel: (() => void) | null = null;
  let over = false;
  // Everybody stands where they stood before the first frame is seen.
  show(0, 0);
  after.at(0);
  const start = async (): Promise<void> => {
    await pageChange();
    if (!over) {
      cancel = glide(
        show,
        () => {
          settle();
          cancel =
            waiting.size > 0
              ? glide(
                  (_, time) => {
                    after.at(time);
                  },
                  after.arrive,
                  LATER_MS
                )
              : null;
        },
        duration
      );
    }
  };
  void start();
  return () => {
    over = true;
    cancel?.();
    settle();
    after.arrive();
  };
};

/**
 * For a picture that shows its persons in another way from one moment to the
 * next: call it while the old one stands, and what it returns once the new
 * one does.
 */
export const carryWithin = (root: Element): (() => void) => {
  const places = placesIn(root, NO_ORDER);
  return () => {
    const persons = personsIn(root);
    run(planCarry(persons, places), [], []);
    fly(planFlights(persons, places, NOWHERE), paneOf(root), pageChange);
  };
};

/** Starts the carry into the picture under `root`, if there is one. */
const carryInto = (
  root: Element,
  rest: string,
  later: string | undefined,
  order: readonly string[]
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
  const persons = personsIn(root);
  const carried = planCarry(persons, places);
  const flights = planFlights(persons, places, placesBeyond(persons, order));
  const afterwards = later ? [...root.querySelectorAll(later)] : [];
  const stops = [
    // What is around those who fly waits until they are nearly there.
    carried.length > 0 || flights.length > 0
      ? run(
          carried,
          others,
          afterwards,
          flights.length > 0 ? FLIGHT_MS : undefined
        )
      : null,
    flights.length > 0 ? fly(flights, paneOf(root), pageChange) : null,
  ];
  return () => {
    for (const stop of stops) {
      stop?.();
    }
  };
};

/**
 * Calls `then` once somebody is drawn under `root`, before they are painted:
 * a list measures itself first, and a large tree is laid out first. Returns
 * how to stop waiting.
 */
const whenDrawn = (
  root: Element,
  then: () => void
): (() => void) | undefined => {
  if (personsIn(root).size > 0) {
    then();
    return undefined;
  }
  const observer = new MutationObserver(() => {
    if (personsIn(root).size > 0) {
      observer.disconnect();
      then();
    }
  });
  observer.observe(root, { childList: true, subtree: true });
  return () => {
    observer.disconnect();
  };
};

/**
 * For a tree variant: `drawing` is an element of its picture (its parent
 * holds everything that is drawn, each person marked with
 * `data-person-id`), `rest` selects whatever else in it is drawn per
 * person or line. Coming from another variant, the persons both show
 * glide over from where they stood; this variant in turn remembers where
 * its persons stand when it is left for another. `later` selects what
 * comes only once the persons have arrived, one after another (the outer
 * rings of the Umfeld), so the picture opens in two beats. `order` is who
 * stands in a list, from its top, also out of sight.
 */
export const useCarried = (
  drawing: RefObject<Element | null>,
  rest: string,
  later?: string,
  order?: RefObject<readonly string[]>
): void => {
  // Once, for the picture this variant starts with.
  useLayoutEffect((): (() => void) | undefined => {
    const root = drawing.current?.parentElement;
    let stop: (() => void) | undefined;
    let over = false;
    // Whoever comes from nowhere waits for nobody.
    if (!(root && isCarried())) {
      return undefined;
    }
    queueMicrotask(() => {
      if (!over) {
        const wait = whenDrawn(root, () => {
          stop = carryInto(root, rest, later, order?.current ?? NO_ORDER);
        });
        stop ??= wait;
      }
    });
    return () => {
      over = true;
      stop?.();
    };
  }, [drawing, rest, later, order]);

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
        remember(root, next, order?.current ?? NO_ORDER);
      } else {
        left = null;
      }
    };
    globalThis.addEventListener("hashchange", note);
    return () => {
      globalThis.removeEventListener("hashchange", note);
    };
  }, [drawing, order]);
};
