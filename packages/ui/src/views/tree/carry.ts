import { useLayoutEffect, useState } from "react";
import type { RefObject } from "react";

import { prefersReducedMotion } from "../../components/canvas/canvas";
import { PERSON_ATTRIBUTE } from "../../components/person-card";
import { motionTokens } from "../../lib/css-token";
import { MOBILE_QUERY } from "../../lib/use-media-query";
import { currentRoute, paneOf } from "../../state/router";
import { AT_ONCE, courseOf, hold, setScene } from "./choreography";
import { pageOf } from "./covers";
import { lift } from "./flight";
import type { Crossing } from "./flight";
import { boxOf, shapeOf } from "./shapes";
import type { Box, Shape } from "./shapes";

/*
 * From one view of the family to another (list, tree, map, time) the
 * persons both show keep their identity (docs/adr/009, 025). The pictures are
 * drawn in different ways, so this goes by where a person is on screen and by
 * nothing else. All of them cross in one layer above both views (`flight.ts`):
 *
 * - The address changes: everybody in sight is lifted off at once, and the
 *   old view goes from under them.
 * - The next view is drawn, however long that takes: everybody flies to their
 *   place in it while it appears.
 */

/** A picture that is older than this is no longer where one came from. */
const FRESH_MS = 3000;
/** A view that has drawn nobody by then has nobody to fly to. */
const PATIENCE_MS = 1200;
/** So many cross; the others go and come with their view. */
const MOST = 160;
/** A phone has less room and less strength. */
const MOST_ON_PHONE = 90;

/**
 * Marks the place of a person who is no link there: a row of the list, a dot
 * in a crowd. They fly to it and from it.
 */
export const CARRIES = "data-carries";
/** From one box of the list to the next, in heights of a box. */
const ROW_SHARE = 1.15;
/** A crowd up to this size knows the place of each of its persons. */
export const PLACED = 150;

/** Where the persons stood in the variant that was left for `to`. */
interface Left {
  crossing: Crossing | null;
  persons: ReadonlySet<string>;
  /** Shows the old view again, where it is still the one there is. */
  stay: () => void;
  to: string;
}
let left: Left | null = null;
/** Those who are in the air, also once their view is there. */
let flying: Crossing | null = null;

const NOBODY: ReadonlySet<string> = new Set();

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

/** Whether the middle of it is in the window. */
const inSight = ({ height, left: start, top, width }: Box): boolean => {
  const x = start + width / 2;
  const y = top + height / 2;
  return x >= 0 && y >= 0 && x <= window.innerWidth && y <= window.innerHeight;
};

/**
 * A list has room for a few of its persons only. The others stand in it all
 * the same, above and below: this is where, as far as somebody just out of
 * sight would be. Not for thousands, who would only be a flurry.
 */
const beyondIn = (
  persons: ReadonlyMap<string, Element>,
  order: readonly string[]
): Map<string, Shape> => {
  const beyond = new Map<string, Shape>();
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
        ...shape,
        box,
        face: null,
        look: null,
        part: null,
        tint: "",
        words: [],
      });
    }
  }
  return beyond;
};

/** Those of `crossing` among `persons`, and how they look there. */
const placesOf = (
  persons: ReadonlyMap<string, Element>,
  order: readonly string[],
  crossing: Crossing
): Map<string, Shape> => {
  const places = beyondIn(persons, order);
  for (const [personId, element] of persons) {
    // Reading how somebody looks takes its time: not for who does not fly.
    if (crossing.has(personId)) {
      places.set(personId, shapeOf(element));
    }
  }
  return places;
};

/**
 * The parts of the window that change with the view; `data-lens` names the
 * variants a part belongs to, where it is there for more than one.
 */
const LENS = "[data-lens]";

/** Whoever is chosen, as each view marks them in its own way. */
const LEAD = `:is([${CARRIES}], [${PERSON_ATTRIBUTE}]):is([aria-current], [data-chosen])`;

/** Everybody flies to their place in the view under `root`, and the rest of it comes along. */
const arriveIn = (
  root: Element,
  order: readonly string[],
  crossing: Crossing
): void => {
  const persons = personsIn(root);
  const places = placesOf(persons, order, crossing);
  const lead = [...root.querySelectorAll(LEAD)].map(boxOf).find(inSight);
  const drawn = [...places.values()].filter(({ part }) => part !== null);
  const course =
    drawn.length > 0
      ? courseOf(
          drawn.map(({ box }) => box),
          lead ?? null,
          window.innerHeight
        )
      : AT_ONCE;
  setScene({
    course,
    flying: new Set(drawn.map(({ part }) => part)),
    persons: persons.values(),
    view: root.closest(LENS) ?? root,
  });
  crossing.land(places, pageOf(root), course.wave);
};

/** Lifts off whoever is in sight; who is in the air already goes on from there. */
const liftFrom = (root: Element, order: readonly string[]) => {
  const drawn = personsIn(root);
  const beyond = beyondIn(drawn, order);
  const midway = flying?.shapes();
  // Those of a list come from out of sight as well.
  const rows = new Set(order.length > PLACED ? [] : order);
  const persons = new Map<string, Shape>();
  const most = matchMedia(MOBILE_QUERY).matches ? MOST_ON_PHONE : MOST;
  const add = (personId: string, box: Box, shape: () => Shape): void => {
    const now = midway?.get(personId);
    const goes = rows.has(personId) || inSight(now?.box ?? box);
    if (goes && persons.size < most) {
      persons.set(personId, now ?? shape());
    }
  };
  for (const [personId, shape] of beyond) {
    add(personId, shape.box, () => shape);
  }
  for (const [personId, element] of drawn) {
    add(personId, boxOf(element), () => shapeOf(element));
  }
  // Read first, and only then moved: each reading lays the page out.
  flying?.end();
  const crossing = lift(persons, pageOf(root));
  flying = crossing;
  return { crossing, persons: new Set(persons.keys()) };
};

/** Lets go of those who were lifted off for a view that never came. */
const forget = (): void => {
  left?.crossing?.end();
  left?.stay();
  left = null;
};

const goesFor = (element: HTMLElement, to: string): boolean =>
  !element.dataset.lens?.split(" ").includes(to);

/** Without motion the old view simply goes. */
const noWay = (): void => undefined;

const leave = (root: Element, to: string, order: readonly string[]): void => {
  if (prefersReducedMotion()) {
    left = { crossing: null, persons: NOBODY, stay: noWay, to };
    return;
  }
  const lifted = liftFrom(root, order);
  const { ease, quick } = motionTokens();
  const old = [...document.querySelectorAll<HTMLElement>(LENS)]
    .filter((element) => goesFor(element, to))
    .map((element) =>
      element.animate([{ opacity: 0 }], {
        duration: quick,
        easing: ease,
        fill: "forwards",
      })
    );
  const mine: Left = {
    ...lifted,
    stay: () => {
      for (const motion of old) {
        motion.cancel();
      }
    },
    to,
  };
  left = mine;
  setTimeout(() => {
    if (left === mine) {
      forget();
    }
  }, FRESH_MS);
};

/**
 * The view the address names; `null` away from the family. Between trees
 * `tree/picture/use-motion.ts` moves everybody.
 */
const variantNow = (): string | null => paneOf(currentRoute());

/**
 * Who was lifted off for this variant. Not used up by asking: an effect may
 * run twice (StrictMode); the next change of address forgets it.
 */
const leftForThis = (): Left | null =>
  left?.to === variantNow() ? left : null;

/** The view that is there now. */
interface Standing {
  order: () => readonly string[];
  /** The variant it is: the address when it came. */
  own: string | null;
  root: () => Element | null;
}
let standing: Standing | null = null;

/**
 * The address has changed and the picture has not yet: this is the last moment
 * the old places can be read. Only a change of variant needs them; anything
 * else ends what was remembered before.
 */
const note = (): void => {
  const next = variantNow();
  if (!standing) {
    // Pressed on before the view was there: whoever is in the air waits for
    // the one that comes instead.
    if (left && next) {
      left.to = next;
    } else {
      forget();
    }
    return;
  }
  const root = standing.root();
  if (root && standing.own && next && next !== standing.own) {
    leave(root, next, standing.order());
  } else {
    forget();
  }
};
globalThis.addEventListener?.("hashchange", note);

/** Whether somebody comes from another view of the same persons. */
export const isCarried = (): boolean => leftForThis() !== null;

/**
 * Who was in sight in the view somebody comes from, for a picture that
 * draws its persons in a few strokes: it marks the places of these
 * (`CARRIES`) without an element for each of thousands.
 */
export const useArriving = (): ReadonlySet<string> => {
  // oxlint-disable-next-line react/hook-use-state -- those of the arrival, never set again
  const [arriving] = useState(() => leftForThis()?.persons ?? NOBODY);
  return arriving;
};

const NO_ORDER: readonly string[] = [];

/**
 * For a picture that shows its persons in another way from one moment to the
 * next: call it while the old one stands, and what it returns once the new
 * one does.
 */
export const carryWithin = (root: Element): (() => void) => {
  const { crossing } = liftFrom(root, NO_ORDER);
  return () => {
    crossing.land(placesOf(personsIn(root), NO_ORDER, crossing), pageOf(root));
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
 * For a view of the family: `drawing` is an element of its picture (its parent
 * holds everything that is drawn, each person marked with `data-person-id` or
 * `CARRIES`). Coming from another view, the persons both show fly over from
 * where they stood; this one in turn lifts its persons off when it is left for
 * another. `order` is who stands in a list, from its top, also out of sight.
 */
export const useCarried = (
  drawing: RefObject<Element | null>,
  order?: RefObject<readonly string[]>
): void => {
  // Once, for the picture this variant starts with.
  useLayoutEffect((): (() => void) | undefined => {
    const root = drawing.current?.parentElement;
    const crossing = leftForThis()?.crossing;
    // Whoever comes from nowhere waits for nobody.
    if (!(root && crossing)) {
      return undefined;
    }
    let stop: (() => void) | undefined;
    let over = false;
    const show = hold(root);
    const patience = setTimeout(() => {
      crossing.end();
      show();
    }, PATIENCE_MS);
    queueMicrotask(() => {
      if (!over) {
        stop = whenDrawn(root, () => {
          clearTimeout(patience);
          arriveIn(root, order?.current ?? NO_ORDER, crossing);
          show();
        });
      }
    });
    return () => {
      over = true;
      clearTimeout(patience);
      show();
      stop?.();
    };
  }, [drawing, order]);

  // Before it is seen: somebody may press on while it is being drawn.
  useLayoutEffect(() => {
    const mine: Standing = {
      order: () => order?.current ?? NO_ORDER,
      own: variantNow(),
      root: () => drawing.current?.parentElement ?? null,
    };
    standing = mine;
    return () => {
      if (standing === mine) {
        standing = null;
      }
    };
  }, [drawing, order]);
};

/** For what stands in a view's place while it has nobody to show. */
export const useNobodyCarried = (): void => {
  useLayoutEffect(() => {
    leftForThis()?.crossing?.end();
  }, []);
};
