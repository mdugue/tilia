import { useEffect, useLayoutEffect, useState } from "react";
import type { RefObject } from "react";

import { prefersReducedMotion } from "../../components/canvas/canvas";
import { PERSON_ATTRIBUTE } from "../../components/person-card";
import { glide } from "../../lib/glide";
import { currentRoute, isTreeForm, pictureOf } from "../../state/router";
import { appearing, mix, MOTION_LIMIT } from "./glide";
import type { Point } from "./glide";

/*
 * From one view of the family to another (list, tree, map, time) the
 * persons both show keep their identity: each starts where it stood in the
 * old picture and glides to its place in the new one, and what only the
 * new one has appears as they arrive (docs/adr/009). The pictures are
 * drawn in different ways, so this goes by where a person is on screen
 * and by nothing else. Where a person is only a dot, or a row of the list
 * that would be cut off on its way, their face flies there instead
 * (`CARRIES`), in a layer above both pictures.
 */

/** A picture that is older than this is no longer where one came from. */
const FRESH_MS = 3000;
/** Less than this is no way at all. */
const NEAR = 1;

/**
 * Marks the place of a person who does not move there themselves: a row of
 * the list, a dot in a crowd. Their face flies to it and from it.
 */
export const CARRIES = "data-carries";
/** A crowd up to this size knows the place of each of its persons. */
export const PLACED = 150;

/** Where a person stands, and their face if the picture shows it. */
interface Place extends Point {
  /** Marked by `CARRIES`: from here the face flies. */
  carries: boolean;
  face: Element | null;
  size: number;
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

/** As large as a face is where none was shown before. */
const FACE = 32;
/** A face that arrives at a dot is this small then. */
const SPECK = 6;

const sizeOf = (element: Element | null, other: number): number =>
  element ? element.getBoundingClientRect().width : other;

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

const placesIn = (root: Element): Map<string, Place> => {
  const places = new Map<string, Place>();
  for (const [personId, element] of personsIn(root)) {
    const place = centreOf(element);
    if (inSight(place)) {
      const face = faceIn(element);
      places.set(personId, {
        ...place,
        carries: element.hasAttribute(CARRIES),
        face,
        size: sizeOf(face, SPECK),
      });
    }
  }
  return places;
};

const remember = (root: Element, to: string): void => {
  const mine = { places: placesIn(root), to };
  left = mine;
  // The faces hold on to the whole picture they were in.
  setTimeout(() => {
    if (left === mine) {
      left = null;
    }
  }, FRESH_MS);
};

/**
 * The view the address names; `null` away from the family. All trees are one:
 * between them `tree/picture/use-motion.ts` moves everybody.
 */
const variantNow = (): string | null => {
  const picture = pictureOf(currentRoute());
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

/** Whether the face goes alone, above both pictures. */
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

/** Waits for the page change the picture arrives with, where there is one. */
const pageChange = async (): Promise<void> => {
  try {
    await document.activeViewTransition?.ready;
  } catch {
    // Skipped: the picture is simply there.
  }
};

interface Flight {
  /** The face on its way, in the layer above. */
  ghost: HTMLElement;
  /** The face it becomes; none where the person is a dot. */
  target: HTMLElement | SVGElement | null;
  from: Point & { size: number };
  to: Point & { size: number };
}

/** The faces of those whose place is marked, each with its way. */
const planFlights = (
  persons: Map<string, Element>,
  places: Map<string, Place>
): Flight[] => {
  const flights: Flight[] = [];
  for (const [personId, person] of persons) {
    const old = places.get(personId);
    if (!old || !isFlight(person, old)) {
      continue;
    }
    const face = faceIn(person);
    const ghost =
      (face ?? old.face)?.cloneNode(true) ?? document.createElement("span");
    if (ghost instanceof HTMLElement) {
      // A bar of the time has no face: a dot goes for it.
      const isDot = !(face ?? old.face);
      ghost.classList.add(isDot ? "urahn-flight-dot" : "urahn-flight-face");
      flights.push({
        from: { size: old.size, x: old.x, y: old.y },
        ghost,
        target: face && isStyled(face) ? face : null,
        to: { ...centreOf(person), size: sizeOf(face, SPECK) },
      });
    }
  }
  return flights;
};

/** Longer than a glide: these cross the whole screen. */
const FLIGHT_MS = 420;
/** From here on a face that becomes a dot dissolves into it. */
const DISSOLVE = 0.6;

const fly = (flights: readonly Flight[]): (() => void) => {
  const layer = document.createElement("div");
  layer.className = "urahn-flight";
  layer.setAttribute("aria-hidden", "true");
  layer.append(...flights.map(({ ghost }) => ghost));
  document.body.append(layer);
  // Read once: between two moves each reading would lay the page out.
  const widths = flights.map(({ ghost }) => ghost.offsetWidth || FACE);
  const show = (progress: number, time: number): void => {
    for (const [index, { from, ghost, target, to }] of flights.entries()) {
      const x = mix(from.x, to.x, progress);
      const y = mix(from.y, to.y, progress);
      const size = mix(from.size, to.size, progress);
      const own = widths[index] ?? FACE;
      ghost.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${size / own})`;
      if (!target) {
        const gone = Math.max(0, time - DISSOLVE) / (1 - DISSOLVE);
        ghost.style.opacity = String(1 - gone);
      }
    }
  };
  const land = (): void => {
    layer.remove();
    for (const { target } of flights) {
      target?.style.removeProperty("visibility");
    }
  };
  for (const { target } of flights) {
    target?.style.setProperty("visibility", "hidden");
  }
  show(0, 0);
  let cancel: (() => void) | null = null;
  let over = false;
  const start = async (): Promise<void> => {
    await pageChange();
    if (!over) {
      cancel = glide(show, land, FLIGHT_MS);
    }
  };
  void start();
  return () => {
    over = true;
    cancel?.();
    land();
  };
};

/** The second beat, what is only around the persons, takes this long. */
const LATER_MS = 420;

const run = (
  carried: Carried[],
  rest: readonly Element[],
  later: readonly Element[]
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
      cancel = glide(show, () => {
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
      });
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
  const places = placesIn(root);
  return () => {
    const persons = personsIn(root);
    run(planCarry(persons, places), [], []);
    fly(planFlights(persons, places));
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
  const persons = personsIn(root);
  const carried = planCarry(persons, places);
  const flights = planFlights(persons, places);
  const afterwards = later ? [...root.querySelectorAll(later)] : [];
  const stops = [
    carried.length > 0 ? run(carried, others, afterwards) : null,
    flights.length > 0 ? fly(flights) : null,
  ];
  return () => {
    for (const stop of stops) {
      stop?.();
    }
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
    let stop: (() => void) | undefined;
    let over = false;
    // A list measures itself first: its rows in view come one render later,
    // which is still before anything is painted.
    queueMicrotask(() => {
      if (root && !over) {
        stop = carryInto(root, rest, later);
      }
    });
    return () => {
      over = true;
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
