import { beginArrival } from "../../lib/arrival";
import { motionTokens } from "../../lib/css-token";
import { coversIn } from "./covers";
import { isStyled, mix } from "./glide";
import type { Styled } from "./glide";

/*
 * A person on the way between two views that draw them differently: their
 * shape (a box, a row, a bar, a face, a dot) leaves the old place and becomes
 * that of the new one. A face both have stays the same all the way, and the
 * words around it give way to the new ones. They fly in a layer above both
 * views, so nothing cuts them off (`carry.ts`).
 *
 * The browser moves them by itself: only `transform` and `opacity` change,
 * planned once. The next view is drawn meanwhile, which keeps the page busy
 * for many frames, and nobody in the air stops for it.
 */

/** As a bar and a dot are filled with their colour, a face and a box are not. */
type Kind = "bar" | "card" | "dot" | "face" | "line";

export interface Box {
  height: number;
  left: number;
  top: number;
  width: number;
}

interface Look {
  element: HTMLElement;
  /** Its letters go by the size of the picture they were in. */
  fontSize: string;
  height: number;
  width: number;
}

/** What a box and a bar are drawn with, at their own size. */
interface Skin {
  background: string;
  border: string;
  height: number;
  radius: string;
  shadow: string;
  width: number;
}

/** How a person looks at one place on screen. */
export interface Shape {
  box: Box;
  kind: Kind;
  /** What is drawn in it, at its own size; nothing in a dot and a bar. */
  look: Look | null;
  /** The face in it, and where that is on screen. */
  face: { box: Box; look: Look } | null;
  /** The element that is this shape; none for a dot that is only a stroke. */
  part: Element | null;
  /** None for what has no ground, and for a dot, which is its colour. */
  skin: Skin | null;
  tint: string;
}

/** A dot is this large, in pixels. */
const SPECK = 6;
const lookOf = (element: Element): Look | null =>
  element instanceof HTMLElement && element.offsetWidth > 0
    ? {
        element,
        // Read here, before anybody is lifted off: between two copies it
        // would make the browser work out the styles again for each.
        fontSize: getComputedStyle(element).fontSize,
        height: element.offsetHeight,
        width: element.offsetWidth,
      }
    : null;

export const boxOf = (element: Element): Box => {
  const { height, left, top, width } = element.getBoundingClientRect();
  return { height, left, top, width };
};

const facesOf = (element: Element): Shape["face"] => {
  const face = element.querySelector("[data-face]");
  const look = face && lookOf(face);
  return look ? { box: boxOf(face), look } : null;
};

/** Read here like the size of the letters (`lookOf`). */
const skinOf = (element: Element): Skin | null => {
  if (!(element instanceof HTMLElement)) {
    return null;
  }
  const style = getComputedStyle(element);
  return {
    background: style.backgroundColor,
    border: style.border,
    height: element.offsetHeight,
    radius: style.borderRadius,
    shadow: style.boxShadow,
    width: element.offsetWidth,
  };
};

const tintOf = (element: Element): string =>
  getComputedStyle(element).getPropertyValue("--tint").trim();

/** How the person of `element` looks where they stand now. */
export const shapeOf = (element: Element): Shape => {
  const tint = tintOf(element);
  if (element.matches('.urahn-card[data-detail="field"]')) {
    // From afar a box is the dot in its middle.
    const { height, left, top, width } = boxOf(element);
    return {
      box: { height, left: left + (width - height) / 2, top, width: height },
      face: null,
      kind: "dot",
      look: null,
      part: element,
      skin: null,
      tint,
    };
  }
  const face = facesOf(element);
  for (const kind of ["card", "line"] as const) {
    if (element.matches(`.urahn-${kind}`)) {
      return {
        box: boxOf(element),
        face,
        kind,
        look: lookOf(element),
        part: element,
        skin: kind === "card" ? skinOf(element) : null,
        tint,
      };
    }
  }
  const bar = element.querySelector(".urahn-life-bar");
  if (bar) {
    return {
      box: boxOf(bar),
      face: null,
      kind: "bar",
      look: null,
      part: bar,
      skin: skinOf(bar),
      tint,
    };
  }
  if (face) {
    const { box, look } = face;
    return {
      box,
      face,
      kind: "face",
      look,
      part: look.element,
      skin: null,
      tint,
    };
  }
  const { height, left, top, width } = boxOf(element);
  return {
    box: {
      height: SPECK,
      left: left + (width - SPECK) / 2,
      top: top + (height - SPECK) / 2,
      width: SPECK,
    },
    face: null,
    kind: "dot",
    look: null,
    part: null,
    skin: null,
    tint,
  };
};

const layerOf = (className: string): HTMLElement => {
  const layer = document.createElement("span");
  layer.className = className;
  return layer;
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
  copy.style.fontSize = look.fontSize;
  return copy;
};

/** Longer than a glide: these cross the whole screen. */
const FLIGHT_MS = 420;
/** What stood in the old shape is gone by then, what stands in the new there. */
const OLD_GONE = 0.45;
const NEW_FROM = 0.1;
const NEW_THERE = 0.55;
/** From here on somebody who becomes a stroke dissolves into it. */
const DISSOLVE = 0.6;

/** Where the face is within its shape, on screen. */
interface FaceSpot {
  left: number;
  top: number;
  width: number;
}

const spotIn = (box: Box, face: Box): FaceSpot => ({
  left: face.left - box.left,
  top: face.top - box.top,
  width: face.width,
});

const spotOf = ({ box, face }: Shape): FaceSpot | null =>
  face && spotIn(box, face.box);

/**
 * How what stands in a shape lies while the shape is that of `now`: as high
 * as it is, or, where the face goes its own way, held to the face.
 */
const layOf = (
  { box, face }: Shape,
  look: Look,
  now: Shape,
  isFaceApart: boolean
): string => {
  const spot = isFaceApart ? spotOf(now) : null;
  if (!(face && spot)) {
    return `translate(0px, 0px) scale(${now.box.height / look.height})`;
  }
  const own = spotIn(box, face.box);
  const scale = spot.width / own.width;
  const x = spot.left - own.left * scale;
  const y = spot.top - own.top * scale;
  return `translate(${x}px, ${y}px) scale(${(scale * box.height) / look.height})`;
};

const placeOf = ({ box }: Shape): string =>
  `translate(${box.left}px, ${box.top}px)`;

/** Somebody in the air. */
interface Ghost {
  element: HTMLElement;
  /** Their words and face as they were in the old view. */
  before: HTMLElement | null;
  from: Shape;
  /** Where they are going, once that is known. */
  to: Shape | null;
}

const wear = (element: HTMLElement, skin: Skin | null): void => {
  if (skin) {
    element.style.background = skin.background;
    element.style.border = skin.border;
    element.style.borderRadius = skin.radius;
    element.style.boxShadow = skin.shadow;
  }
};

/** The ground of a box, a bar or a dot, laid out at its own size. */
interface Ground {
  element: HTMLElement;
  height: number;
  width: number;
}

const groundOf = ({ box, kind, skin }: Shape): Ground | null => {
  if (!(skin || kind === "dot")) {
    return null;
  }
  const { height, width } = skin ?? box;
  const element = layerOf("urahn-flight-ground");
  element.style.width = `${width}px`;
  element.style.height = `${height}px`;
  wear(element, skin);
  return { element, height, width };
};

/**
 * How the ground of `own` lies in the shape of `now`. A dot stays round: it
 * is the face of whoever has one, else the middle of their shape.
 */
const layGround = (ground: Ground, own: Shape, now: Shape): string => {
  if (own.kind === "dot" && now.kind !== "bar") {
    const height = Math.min(now.box.height, now.box.width);
    const spot = spotOf(now) ?? {
      left: (now.box.width - height) / 2,
      top: (now.box.height - height) / 2,
      width: height,
    };
    return `translate(${spot.left}px, ${spot.top}px) scale(${spot.width / ground.width})`;
  }
  const x = now.box.width / ground.width;
  const y = now.box.height / ground.height;
  return `translate(0px, 0px) scale(${x}, ${y})`;
};

/** Lifts somebody off: they look as they did, above the view they leave. */
const liftOff = (from: Shape): Ghost => {
  const element = layerOf("urahn-flight-shape");
  element.style.transform = placeOf(from);
  element.style.setProperty("--tint", from.tint || "var(--urahn-tint-none)");
  const ground = groundOf(from);
  if (ground) {
    ground.element.style.transform = layGround(ground, from, from);
    element.append(ground.element);
  }
  const before = copyOf(from.look);
  if (before && from.look) {
    before.style.transform = layOf(from, from.look, from, false);
    element.append(before);
  }
  return { before, element, from, to: null };
};

/** Moves one element, by the browser and not by us. */
type Mover = (element: Element, frames: Keyframe[]) => Animation;

interface Way {
  from: Shape;
  to: Shape;
  /** Both have a face, which goes its own way. */
  isFaceApart: boolean;
}

/** The ground of one end; `amounts` is how much of it is seen, and when. */
const moveGround = (
  move: Mover,
  own: Shape,
  { from, to }: Way,
  amounts: Keyframe[]
): HTMLElement | null => {
  const ground = groundOf(own);
  if (!ground) {
    return null;
  }
  move(
    ground.element,
    [from, to].map((now) => ({ transform: layGround(ground, own, now) }))
  );
  move(ground.element, amounts);
  return ground.element;
};

/** The new ground comes over the old one, which stands until it is there. */
const COMES: Keyframe[] = [
  { opacity: 0 },
  { offset: OLD_GONE, opacity: 1 },
  { opacity: 1 },
];
const STAYS_UNDER: Keyframe[] = [
  { opacity: 1 },
  { offset: OLD_GONE, opacity: 1 },
  { offset: NEW_THERE, opacity: 0 },
  { opacity: 0 },
];
const GOES: Keyframe[] = [
  { opacity: 1 },
  { offset: OLD_GONE, opacity: 0 },
  { opacity: 0 },
];

/** The words of one end, on the way from one shape to the other. */
const moveWords = (
  move: Mover,
  copy: HTMLElement,
  { from, isFaceApart, own, to }: Way & { own: Shape }
): void => {
  const { look } = own;
  if (look) {
    move(
      copy,
      [from, to].map((now) => ({
        transform: layOf(own, look, now, isFaceApart),
      }))
    );
  }
  const face = isFaceApart ? copy.querySelector("[data-face]") : null;
  if (face instanceof HTMLElement) {
    face.style.visibility = "hidden";
  }
};

/** Where the face goes its own way, it is the whole look of a face. */
const isOnlyFace = ({ kind }: Shape, isFaceApart: boolean): boolean =>
  isFaceApart && kind === "face";

const moveOldWords = (
  move: Mover,
  copy: HTMLElement | null,
  way: Way,
  isReplaced: boolean
): HTMLElement | null => {
  if (!copy || isOnlyFace(way.from, way.isFaceApart)) {
    return null;
  }
  moveWords(move, copy, { ...way, own: way.from });
  if (isReplaced) {
    move(copy, GOES);
  }
  return copy;
};

const moveNewWords = (
  move: Mover,
  way: Way,
  isAlone: boolean
): HTMLElement | null => {
  const copy = isOnlyFace(way.to, way.isFaceApart) ? null : copyOf(way.to.look);
  if (copy) {
    moveWords(move, copy, { ...way, own: way.to });
    move(copy, [
      { opacity: 0 },
      { offset: isAlone ? 0 : NEW_FROM, opacity: 0 },
      { offset: isAlone ? OLD_GONE : NEW_THERE, opacity: 1 },
      { opacity: 1 },
    ]);
  }
  return copy;
};

/** The face both ends have: it stays the same all the way. */
const moveFace = (move: Mover, from: Shape, to: Shape): HTMLElement | null => {
  const copy = from.face && to.face ? copyOf(to.face.look) : null;
  if (!(from.face && to.face && copy)) {
    return null;
  }
  const { look } = to.face;
  copy.style.width = `${look.width}px`;
  const spots = [spotIn(from.box, from.face.box), spotIn(to.box, to.face.box)];
  move(
    copy,
    spots.map(({ left, top, width }) => ({
      transform: `translate(${left}px, ${top}px) scale(${width / look.width})`,
    }))
  );
  return copy;
};

const hasGround = ({ kind, skin }: Shape): boolean =>
  skin !== null || kind === "dot";

/** Sends somebody who was lifted off to their new place. */
const send = (ghost: Ghost, to: Shape, move: Mover): void => {
  const { before, element, from } = ghost;
  ghost.to = to;
  const way: Way = {
    from,
    isFaceApart: from.face !== null && to.face !== null,
    to,
  };
  if (to.tint) {
    element.style.setProperty("--tint", to.tint);
  }
  const after = moveNewWords(move, way, before === null);
  const parts = [
    moveGround(move, from, way, hasGround(to) ? STAYS_UNDER : GOES),
    moveGround(move, to, way, COMES),
    // A box that leaves the view for its row out of sight stays as it is.
    moveOldWords(move, before, way, after !== null || hasGround(to)),
    after,
    moveFace(move, from, to),
  ];
  element.replaceChildren(...parts.filter((part) => part !== null));
  move(element, [{ transform: placeOf(from) }, { transform: placeOf(to) }]);
  if (to.kind === "dot" && !to.part) {
    move(element, [
      { opacity: 1 },
      { offset: DISSOLVE, opacity: 1 },
      { opacity: 0 },
    ]);
  }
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
  const face =
    from.face && to.face
      ? { ...to.face, box: mixBox(from.face.box, to.face.box, progress) }
      : null;
  return { ...to, box: mixBox(from.box, to.box, progress), face };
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
  land: (targets: ReadonlyMap<string, Shape>, pane: Element | null) => void;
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
  const land: Crossing["land"] = (places, next) => {
    if (over) {
      return;
    }
    const { easeMove, quick } = motionTokens();
    const flying: KeyframeAnimationOptions = {
      duration: FLIGHT_MS,
      fill: "both",
    };
    const move: Mover = (element, frames) =>
      element.animate(
        frames,
        // What moves has the curve; what fades says its own times.
        frames.some(({ opacity }) => opacity !== undefined)
          ? flying
          : { ...flying, easing: easeMove }
      );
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
        move(cover.copy, COMES);
      }
    }
    for (const [personId, ghost] of ghosts) {
      const to = places.get(personId);
      if (to) {
        send(ghost, to, move);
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
    for (const target of targets) {
      target.dataset.flies = "";
    }
    clock = layer.animate([], flying);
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
      const time = Number(clock?.currentTime ?? 0) / FLIGHT_MS;
      const progress = motionTokens().moveAt(Math.min(1, time));
      return new Map(
        [...ghosts].map(([personId, ghost]) => [
          personId,
          midway(ghost, progress),
        ])
      );
    },
  };
};
