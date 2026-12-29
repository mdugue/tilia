import { beginArrival } from "../../lib/arrival";
import { motionTokens } from "../../lib/css-token";
import {
  AT_ONCE,
  CROSSING_MS,
  FLIGHT_MS,
  LAST_FROM,
  LAST_MS,
  RISE,
} from "./choreography";
import type { Wave } from "./choreography";
import { coversIn } from "./covers";
import { isStyled, mix } from "./glide";
import type { Styled } from "./glide";
import {
  FACE,
  NAME,
  besideOf,
  boxOf,
  heldTo,
  lookOf,
  markOf,
  skinOf,
} from "./shapes";
import type { Box, Look, Shape, Skin, Word } from "./shapes";

/*
 * A person on the way between two views that draw them differently. The whole
 * person goes, not a mark for them: the ground they stand on (a box, a bar, a
 * dot) becomes that of the new place, a face both have stays the same, and
 * each word of the name goes to where it is written there. They fly in a layer
 * above both views, so nothing cuts them off (`carry.ts`), and stay in it
 * until everybody is there: the place itself is empty until then.
 *
 * The browser moves them by itself: only `transform` and `opacity` change,
 * planned once. The next view is drawn meanwhile, which keeps the page busy
 * for many frames, and nobody in the air stops for it. When who sets off is
 * said in `choreography.ts`.
 */

const layerOf = (className: string): HTMLElement => {
  const layer = document.createElement("span");
  layer.className = className;
  return layer;
};

const hide = (root: HTMLElement, selector: string): void => {
  const element = root.matches(selector) ? root : root.querySelector(selector);
  if (element instanceof HTMLElement) {
    element.style.visibility = "hidden";
  }
};

/** What stands in the shape, lifted out of its place. */
const copyOf = (look: Look | null): HTMLElement | null => {
  const copy = look?.element.cloneNode(true);
  if (!(look && copy instanceof HTMLElement)) {
    return null;
  }
  copy.classList.add("urahn-flight-look");
  delete copy.dataset.personId;
  delete copy.dataset.carries;
  delete copy.dataset.flies;
  // A size in whole pixels may cut off the last letter.
  copy.style.width = `${look.width + 1}px`;
  copy.style.height = `${look.height}px`;
  copy.style.maxWidth = "none";
  copy.style.color = look.color;
  copy.style.fontSize = look.fontSize;
  copy.style.fontWeight = look.fontWeight;
  return copy;
};

/** Where something of this size is laid to fill `box`. */
const layIn = (
  box: Box,
  { height, width }: { height: number; width: number }
): string =>
  `translate(${box.left}px, ${box.top}px) scale(${box.width / width}, ${box.height / height})`;

/** As high as `box`, and as wide as it is by itself: letters are never stretched. */
const layLetters = (box: Box, height: number): string =>
  `translate(${box.left}px, ${box.top}px) scale(${box.height / height})`;

/** The face, and what is written: gone and there within this part of the way. */
const GOES: Keyframe[] = [
  { opacity: 1 },
  { offset: 0.35, opacity: 0 },
  { opacity: 0 },
];
const COMES: Keyframe[] = [
  { opacity: 0 },
  { offset: 0.45, opacity: 0 },
  { offset: 0.85, opacity: 1 },
  { opacity: 1 },
];
/** The new ground comes over the old one, which stands until it is there. */
const COVERS: Keyframe[] = [
  { opacity: 0 },
  { offset: 0.45, opacity: 1 },
  { opacity: 1 },
];
const PILL_OPENS: Keyframe[] = [
  { opacity: 1 },
  { offset: 0.7, opacity: 1 },
  { opacity: 0 },
];
const PILL_CLOSES: Keyframe[] = [
  { opacity: 1 },
  { offset: 0.5, opacity: 1 },
  { offset: 0.9, opacity: 0 },
  { opacity: 0 },
];
const COVERED: Keyframe[] = [
  { opacity: 1 },
  { offset: 0.45, opacity: 1 },
  { offset: 0.6, opacity: 0 },
  { opacity: 0 },
];

/** Somebody in the air. */
interface Ghost {
  element: HTMLElement;
  from: Shape;
  /** Where they are going, once that is known. */
  to: Shape | null;
  /** How long after the first they set off. */
  delay: number;
}

const wear = (element: HTMLElement, skin: Skin | null): void => {
  if (skin) {
    element.style.background = skin.background;
    element.style.border = skin.border;
    element.style.borderRadius = skin.radius;
    element.style.boxShadow = skin.shadow;
    element.style.maskImage = skin.mask;
  }
};

/** The ground of a box, a bar or a dot, laid out at its own size. */
interface Ground {
  element: HTMLElement;
  height: number;
  width: number;
}

/** A dot is laid out this large at least: magnified, it would be a blur. */
const DOT_SIZE = 32;

const groundOf = ({ kind, skin }: Shape): Ground | null => {
  if (!(skin || kind === "dot")) {
    return null;
  }
  const { height, width } = skin ?? { height: DOT_SIZE, width: DOT_SIZE };
  const element = layerOf("urahn-flight-ground");
  element.style.width = `${width}px`;
  element.style.height = `${height}px`;
  wear(element, skin);
  return { element, height, width };
};

/** Lifts somebody off: they look as they did, above the view they leave. */
const liftOff = (from: Shape): Ghost => {
  const element = layerOf("urahn-flight-shape");
  element.style.setProperty("--tint", from.tint || "var(--urahn-tint-none)");
  const ground = groundOf(from);
  if (ground) {
    ground.element.style.transform = layIn(from.box, ground);
    element.append(ground.element);
  }
  const look = copyOf(from.look);
  if (look && from.look) {
    look.style.transform = layLetters(from.look.box, from.look.height);
    element.append(look);
  }
  return { delay: 0, element, from, to: null };
};

/** Moves one element, by the browser and not by us. */
type Mover = (element: Element, frames: Keyframe[]) => Animation;

interface Way {
  from: Shape;
  move: Mover;
  to: Shape;
}

/**
 * Between a dot or a face and a bar: a round end stays where the face was
 * and the other one runs out along the years. Three parts, since one that is
 * stretched would have no round ends on the way.
 */
const movePill = ({ from, move, to }: Way): HTMLElement[] => {
  const ends = [from, to];
  const places = ends.map((shape) =>
    shape.kind === "bar" ? shape.box : markOf(shape)
  );
  const isBar = to.kind === "bar";
  const [first, last] = [
    layerOf("urahn-flight-ground"),
    layerOf("urahn-flight-ground"),
  ];
  const middle = layerOf("urahn-flight-ground");
  for (const element of [first, middle, last]) {
    element.style.width = `${DOT_SIZE}px`;
    element.style.height = `${DOT_SIZE}px`;
    // As strong as the bar, but for a dot, which is its colour.
    if (!ends.some(({ kind }) => kind === "dot")) {
      element.style.background = "var(--person-mid)";
    }
  }
  middle.style.borderRadius = "0";
  const lay = (of: (box: Box, round: number) => Box): Keyframe[] =>
    places.map((box) => {
      const round = Math.min(box.height, box.width);
      const { height, width, ...at } = of(box, round);
      return {
        transform: layIn(
          { ...at, height, top: box.top + (box.height - round) / 2, width },
          { height: DOT_SIZE, width: DOT_SIZE }
        ),
      };
    });
  move(
    first,
    lay((box, round) => ({ ...box, height: round, width: round }))
  );
  move(
    middle,
    lay((box, round) => ({
      ...box,
      height: round,
      left: box.left + round / 2,
      width: box.width - round,
    }))
  );
  move(
    last,
    lay((box, round) => ({
      ...box,
      height: round,
      left: box.left + box.width - round,
      width: round,
    }))
  );
  const parts = [first, middle, last];
  if (isBar || to.kind !== "dot") {
    // Its own corners and its open end, or the face, take over.
    for (const part of parts) {
      move(part, isBar ? PILL_OPENS : PILL_CLOSES);
    }
  }
  return parts;
};

/** A box, a bar or a dot, on its way into the next. */
const moveGround = (
  own: Shape,
  way: Way,
  amounts?: Keyframe[]
): HTMLElement[] => {
  const ground = groundOf(own);
  if (!ground) {
    return [];
  }
  const { from, move, to } = way;
  // A dot grows out of the face and ends in it; the rest fills the shape.
  const places = [from, to].map((shape) =>
    own.kind === "dot" ? markOf(shape) : shape.box
  );
  move(
    ground.element,
    places.map((box) => ({ transform: layIn(box, ground) }))
  );
  if (amounts) {
    move(ground.element, amounts);
  }
  return [ground.element];
};

const hasGround = ({ kind, skin }: Shape): boolean =>
  skin !== null || kind === "dot";

/** One of them is a bar, and the other nothing but a dot or a face. */
const isPill = ({ from, to }: Way): boolean =>
  (from.kind === "bar" && to.skin === null && to.part !== null) ||
  (to.kind === "bar" && from.skin === null);

const moveGrounds = (way: Way): HTMLElement[] => {
  const { from, to } = way;
  if (isPill(way)) {
    const pill = movePill(way);
    return from.kind === "bar"
      ? [...pill, ...moveGround(from, way, GOES)]
      : [...pill, ...moveGround(to, way, COMES)];
  }
  if (from.kind === "dot" && to.kind === "dot") {
    return moveGround(to, way);
  }
  return [
    ...moveGround(from, way, hasGround(to) ? COVERED : GOES),
    // Out of a list, from beyond its edge, they come as they will be.
    ...moveGround(to, way, from.part ? COVERS : undefined),
  ];
};

const wordOf = (word: Word): HTMLElement => {
  const element = layerOf("urahn-flight-word");
  element.textContent = word.text;
  element.style.lineHeight = `${word.height}px`;
  element.style.color = word.color;
  element.style.fontSize = word.fontSize;
  element.style.fontWeight = word.fontWeight;
  return element;
};

/** The words both ends have, each with its counterpart. */
const pairsOf = (from: Shape, to: Shape): Map<Word, Word> => {
  const pairs = new Map<Word, Word>();
  const rest = [...from.words];
  for (const word of to.words) {
    const at = rest.findIndex(({ key }) => key === word.key);
    const [before] = at === -1 ? [] : rest.splice(at, 1);
    if (before) {
      pairs.set(word, before);
    }
  }
  return pairs;
};

/**
 * The name: each word goes to where it stands in the next view, "Sabine" from
 * behind the comma to the front. A word only one end has goes along with the
 * others while it fades.
 */
const moveNames = ({ from, move, to }: Way): HTMLElement[] => {
  const pairs = pairsOf(from, to);
  const [pair] = pairs;
  // What the words that have no counterpart are held to. By the face alone
  // they keep their size: out of a dot they would be magnified.
  const before = pair?.[1].box ?? markOf(from);
  const after = pair?.[0].box ?? markOf(to);
  const held = (word: Word, start: Box, end: Box): Box =>
    pair ? heldTo(word.box, start, end) : besideOf(word.box, start, end);
  const kept = new Set(pairs.values());
  const old = from.words
    .filter((word) => !kept.has(word))
    .map((word) => {
      const element = wordOf(word);
      const ends = [word.box, held(word, before, after)];
      move(
        element,
        ends.map((box) => ({ transform: layLetters(box, word.height) }))
      );
      move(element, GOES);
      return element;
    });
  const next = to.words.map((word) => {
    const element = wordOf(word);
    const start = pairs.get(word)?.box ?? held(word, after, before);
    move(
      element,
      [start, word.box].map((box) => ({
        transform: layLetters(box, word.height),
      }))
    );
    if (!pairs.has(word) && from.part) {
      move(element, COMES);
    }
    return element;
  });
  return [...old, ...next];
};

/** The face: the same all the way where both ends have one, else it goes into the dot or the start of the bar, or comes out of it. */
const moveFace = ({ from, move, to }: Way): HTMLElement[] => {
  const look = to.face ?? from.face;
  const copy = copyOf(look);
  if (!(look && copy)) {
    return [];
  }
  copy.style.width = `${look.width}px`;
  move(
    copy,
    [from, to].map((shape) => ({
      transform: layLetters(markOf(shape), look.height),
    }))
  );
  if (!to.face && to.part) {
    move(copy, GOES);
  } else if (!from.face && from.part) {
    move(copy, COMES);
  }
  return [copy];
};

/** Whatever is written beside the name and the face; a box with a name alone has nothing. */
const moveRest = (own: Shape, { from, move, to }: Way): HTMLElement[] => {
  const { look, words } = own;
  const isBare =
    own.kind === "face" || look?.element.dataset.detail === "called";
  const copy = isBare ? null : copyOf(look);
  if (!(look && copy)) {
    return [];
  }
  hide(copy, FACE);
  if (words.length > 0) {
    hide(copy, NAME);
  }
  const other = besideOf(
    look.box,
    markOf(own),
    markOf(own === from ? to : from)
  );
  const ends = own === from ? [look.box, other] : [other, look.box];
  move(
    copy,
    ends.map((box) => ({ transform: layLetters(box, look.height) }))
  );
  if (from.part) {
    move(copy, own === from ? GOES : COMES);
  }
  return [copy];
};

/** Sends somebody who was lifted off to their new place. */
const send = (ghost: Ghost, to: Shape, move: Mover): void => {
  const { element, from } = ghost;
  ghost.to = to;
  if (to.tint) {
    element.style.setProperty("--tint", to.tint);
  }
  const way: Way = { from, move, to };
  if (to.part === null) {
    // They leave for a row out of sight as they are.
    const held = heldTo(from.box, markOf(from), markOf(to));
    move(element, [
      { transform: "none" },
      {
        transform: `translate(${held.left - from.box.left}px, ${held.top - from.box.top}px)`,
      },
    ]);
    return;
  }
  element.replaceChildren(
    ...moveGrounds(way),
    ...moveRest(from, way),
    ...moveRest(to, way),
    ...moveNames(way),
    ...moveFace(way)
  );
};

const mixBox = (from: Box, to: Box, progress: number): Box => ({
  height: mix(from.height, to.height, progress),
  left: mix(from.left, to.left, progress),
  top: mix(from.top, to.top, progress),
  width: mix(from.width, to.width, progress),
});

/** Somebody on their way, as they are at this moment. */
const midway = ({ from, to }: Ghost, progress: number): Shape => {
  if (!to) {
    return from;
  }
  const pairs = pairsOf(from, to);
  const mark = mixBox(markOf(from), markOf(to), progress);
  const goes = (box: Box): Box => heldTo(box, markOf(to), mark);
  return {
    ...to,
    box: to.kind === "dot" ? mark : mixBox(from.box, to.box, progress),
    face: to.face && { ...to.face, box: mark },
    look: to.look && { ...to.look, box: goes(to.look.box) },
    words: to.words.map((word) => ({
      ...word,
      box: mixBox(pairs.get(word)?.box ?? goes(word.box), word.box, progress),
    })),
  };
};

/** So near, in pixels, what covers two views is at the same place. */
const SAME = 2;

interface Cover {
  box: Box;
  copy: HTMLElement;
}

/** What covers a view stays where both views have it. */
const copiesOfCovers = (pane: Element | null): Cover[] =>
  coversIn(pane).flatMap((element) => {
    const copy = copyOf(lookOf(element));
    if (!copy) {
      return [];
    }
    const box = boxOf(element);
    // Its place in the page says how large its tools are, and it leaves that.
    for (const [index, child] of [...element.children].entries()) {
      const { [index]: own } = copy.children;
      if (child instanceof HTMLElement && own instanceof HTMLElement) {
        own.style.flex = "none";
        own.style.width = `${child.offsetWidth}px`;
        own.style.height = `${child.offsetHeight}px`;
      }
    }
    copy.style.position = "absolute";
    copy.style.inset = "auto";
    copy.style.left = `${box.left}px`;
    copy.style.top = `${box.top}px`;
    copy.style.width = `${box.width}px`;
    // Its place in the page says how it is drawn, and it has left that.
    wear(copy, skinOf(element));
    return [{ box, copy }];
  });

const isAmong = ({ box }: Cover, others: readonly Cover[]): boolean =>
  others.some(
    (other) =>
      Math.abs(other.box.left - box.left) < SAME &&
      Math.abs(other.box.top - box.top) < SAME
  );

/** Those who are on their way from one view to the next. */
export interface Crossing {
  /** Whether this person is among them. */
  has: (personId: string) => boolean;
  /** How everybody in the air looks at this moment, by person; nobody once it is over. */
  shapes: () => Map<string, Shape>;
  /** The next view stands: everybody flies to their place in it. */
  land: (
    targets: ReadonlyMap<string, Shape>,
    pane: Element | null,
    /** When who sets off; without it all at once. */
    wave?: Wave
  ) => void;
  /** Breaks it off; everybody is at once where they belong. */
  end: () => void;
}

const clipTo = (layer: HTMLElement, pane: Element | null): void => {
  if (pane) {
    const { bottom, left, right, top } = pane.getBoundingClientRect();
    layer.style.clipPath = `inset(${top}px ${window.innerWidth - right}px ${window.innerHeight - bottom}px ${left}px)`;
  }
};

/**
 * Lifts `persons` off the view in `pane`, which can go at once: they stand
 * above it until the next view is drawn, however long that takes.
 */
export const lift = (
  persons: ReadonlyMap<string, Shape>,
  pane: Element | null
): Crossing => {
  const arrived = beginArrival();
  const layer = document.createElement("div");
  layer.className = "urahn-flight";
  layer.setAttribute("aria-hidden", "true");
  layer.inert = true;
  clipTo(layer, pane);
  const ghosts = new Map(
    [...persons].map(([personId, shape]) => [personId, liftOff(shape)])
  );
  let covers = copiesOfCovers(pane);
  layer.append(
    ...[...ghosts.values()].map(({ element }) => element),
    ...covers.map(({ copy }) => copy)
  );
  document.body.append(layer);
  // Seen twice, a name would grow bold for a moment.
  let left = [...persons.values()].map(({ part }) => part).filter(isStyled);
  for (const element of left) {
    element.dataset.flies = "";
  }
  const showLeft = (): void => {
    for (const element of left) {
      delete element.dataset.flies;
    }
  };
  let clock: Animation | null = null;
  let targets: Styled[] = [];
  let over = false;
  const end = (): void => {
    over = true;
    layer.remove();
    showLeft();
    for (const target of targets) {
      delete target.dataset.flies;
    }
    // The views they flew between can be let go of.
    targets = [];
    left = [];
    covers = [];
    ghosts.clear();
    arrived();
  };
  const land: Crossing["land"] = (places, next, wave = AT_ONCE.wave) => {
    if (over) {
      return;
    }
    const { ease, easeMove, quick } = motionTokens();
    const moverOf =
      (delay: number): Mover =>
      (element, frames) =>
        element.animate(frames, {
          delay,
          duration: FLIGHT_MS,
          // What moves has the curve; what fades says its own times.
          easing: frames.some(({ opacity }) => opacity !== undefined)
            ? "linear"
            : easeMove,
          fill: "both",
        });
    const fade = (element: Element): void => {
      element.animate([{ opacity: 0 }], {
        duration: quick,
        fill: "forwards",
      });
    };
    // Read before anything is moved.
    const nextCovers = copiesOfCovers(next);
    clipTo(layer, next);
    for (const cover of covers) {
      if (isAmong(cover, nextCovers)) {
        cover.copy.remove();
      } else {
        fade(cover.copy);
      }
    }
    for (const cover of nextCovers) {
      layer.append(cover.copy);
      if (!isAmong(cover, covers)) {
        cover.copy.animate(
          [{ opacity: 0, translate: `0 ${RISE}px` }, { opacity: 1 }],
          { delay: LAST_FROM, duration: LAST_MS, easing: ease, fill: "both" }
        );
      }
    }
    for (const [personId, ghost] of ghosts) {
      const to = places.get(personId);
      if (to) {
        ghost.delay = wave(to.box);
        send(ghost, to, moverOf(ghost.delay));
      } else {
        fade(ghost.element);
      }
    }
    targets = [...places]
      .filter(([personId]) => ghosts.has(personId))
      .map(([, { part }]) => part)
      .filter(isStyled);
    // The same element may be where somebody left and where somebody arrives.
    showLeft();
    targets.push(...coversIn(next).filter(isStyled));
    for (const target of targets) {
      target.dataset.flies = "";
    }
    clock = layer.animate([], { duration: CROSSING_MS, fill: "both" });
    clock.addEventListener("finish", end);
  };
  return {
    end,
    has: (personId) => ghosts.has(personId),
    land,
    shapes: () => {
      if (over) {
        return new Map();
      }
      const time = Number(clock?.currentTime ?? 0);
      const { moveAt } = motionTokens();
      return new Map(
        [...ghosts].map(([personId, ghost]) => {
          const own = (time - ghost.delay) / FLIGHT_MS;
          return [
            personId,
            midway(ghost, moveAt(Math.min(1, Math.max(0, own)))),
          ];
        })
      );
    },
  };
};
