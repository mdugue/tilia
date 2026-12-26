import { glide } from "../../lib/glide";
import { mix } from "./glide";

/*
 * A person on the way between two views that draw them differently: their
 * shape (a box, a row, a bar, a face, a dot) leaves the old place and becomes
 * that of the new one. A face both have stays the same all the way, and the
 * words around it give way to the new ones. They fly in
 * a layer above both views, so nothing cuts it off (`carry.ts`).
 */

/** As a bar and a dot are filled with their colour, a face and a box are not. */
type Kind = "bar" | "card" | "dot" | "face" | "line";

interface Box {
  height: number;
  left: number;
  top: number;
  width: number;
}

interface Look {
  element: HTMLElement;
  height: number;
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
  /** The element that is this shape; none for a dot, which is only a stroke. */
  part: Element | null;
  /** A ring in their colour, round a face that stands without a box. */
  ringed?: boolean;
  tint: string;
}

/** A dot is this large, in pixels. */
const SPECK = 6;
/** The corners of a bar and of a box, in pixels (styles.css). */
const CORNER = { bar: 4, card: 12 } as const;
const CARD_HEIGHT = 60;

const lookOf = (element: Element): Look | null =>
  element instanceof HTMLElement && element.offsetWidth > 0
    ? { element, height: element.offsetHeight, width: element.offsetWidth }
    : null;

const boxOf = (element: Element): Box => {
  const { height, left, top, width } = element.getBoundingClientRect();
  return { height, left, top, width };
};

const facesOf = (element: Element): Shape["face"] => {
  const face = element.querySelector("[data-face]");
  const look = face && lookOf(face);
  return look ? { box: boxOf(face), look } : null;
};

const tintOf = (element: Element): string =>
  getComputedStyle(element).getPropertyValue("--tint").trim();

/** How the person of `element` looks where they stand now. */
export const shapeOf = (element: Element): Shape => {
  const tint = tintOf(element);
  const face = facesOf(element);
  for (const kind of ["card", "line"] as const) {
    if (element.matches(`.urahn-${kind}`)) {
      return {
        box: boxOf(element),
        face,
        kind,
        look: lookOf(element),
        part: element,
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
      tint,
    };
  }
  if (face && element.matches(".urahn-near")) {
    // Its ring goes with it, and none is left standing empty until then.
    const box = boxOf(element);
    return {
      box,
      face,
      kind: "face",
      look: face.look,
      part: element,
      ringed: true,
      tint,
    };
  }
  if (face) {
    const { box, look } = face;
    return { box, face, kind: "face", look, part: look.element, tint };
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
    tint,
  };
};

const cornerOf = ({ box, kind }: Shape): number => {
  const half = Math.min(box.height, box.width) / 2;
  if (kind === "card" || kind === "line") {
    return CORNER.card * Math.min(1, box.height / CARD_HEIGHT);
  }
  return kind === "bar" ? Math.min(half, CORNER.bar) : half;
};

const isFilled = ({ kind }: Shape): number =>
  kind === "bar" || kind === "dot" ? 1 : 0;

const isRinged = ({ ringed }: Shape): number => (ringed ? 1 : 0);
/** Of the height of a face (`.urahn-near`). */
const RING = 0.06;

const isFramed = ({ kind }: Shape): number => (kind === "card" ? 1 : 0);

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
  // A size in whole pixels may cut off the last letter.
  copy.style.width = `${look.width + 1}px`;
  copy.style.height = `${look.height}px`;
  copy.style.maxWidth = "none";
  // Its letters go by the size of the picture they were in.
  copy.style.fontSize = getComputedStyle(look.element).fontSize;
  return copy;
};

/** The words of a shape: its face goes its own way. */
const wordsOf = (
  look: Look | null,
  isFaceApart: boolean
): HTMLElement | null => {
  if (isFaceApart && look?.element.matches("[data-face]")) {
    return null;
  }
  const copy = copyOf(look);
  const face = isFaceApart ? copy?.querySelector("[data-face]") : null;
  if (face instanceof HTMLElement) {
    face.style.visibility = "hidden";
  }
  return copy;
};

export interface Flight {
  from: Shape;
  to: Shape;
}

/** Longer than a glide: these cross the whole screen. */
export const FLIGHT_MS = 420;
/** What stood in the old shape is gone by then, what stands in the new there. */
const OLD_GONE = 0.45;
const NEW_FROM = 0.1;
const NEW_THERE = 0.55;
/** From here on somebody who becomes a dot dissolves into it. */
const DISSOLVE = 0.6;
/** A ring is only seen while the shape is about round. */
const ROUND_FROM = 0.75;

const between = (from: number, to: number, time: number): number =>
  Math.min(1, Math.max(0, (time - from) / (to - from)));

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

/**
 * How what stands in a shape lies while the shape changes: as high as it is
 * now, or, where the face goes its own way, held to the face.
 */
const layOf = (
  { box, face }: Shape,
  look: Look,
  height: number,
  spot: FaceSpot | null
): string => {
  if (!(face && spot)) {
    return `scale(${height / look.height})`;
  }
  const own = spotIn(box, face.box);
  const scale = spot.width / own.width;
  const x = spot.left - own.left * scale;
  const y = spot.top - own.top * scale;
  return `translate(${x}px, ${y}px) scale(${(scale * box.height) / look.height})`;
};

/**
 * The face on its way from one shape to the other, or `null` where only one
 * of them has a face.
 */
const faceBetween = ({ from, to }: Flight) => {
  const copy = from.face && to.face ? copyOf(to.face.look) : null;
  if (!(from.face && to.face && copy)) {
    return null;
  }
  const { look } = to.face;
  copy.style.width = `${look.width}px`;
  const old = spotIn(from.box, from.face.box);
  const next = spotIn(to.box, to.face.box);
  const show = (progress: number): FaceSpot => {
    const spot = {
      left: mix(old.left, next.left, progress),
      top: mix(old.top, next.top, progress),
      width: mix(old.width, next.width, progress),
    };
    copy.style.transform = `translate(${spot.left}px, ${spot.top}px) scale(${spot.width / look.width})`;
    return spot;
  };
  return { copy, show };
};

/** One person in the air, and how they look at a moment of the way. */
const ghostOf = (flight: Flight) => {
  const { from, to } = flight;
  const ghost = layerOf("urahn-flight-shape");
  const frame = layerOf("urahn-flight-frame");
  const fill = layerOf("urahn-flight-fill");
  const ring = layerOf("urahn-flight-ring");
  const face = faceBetween(flight);
  const before = wordsOf(from.look, face !== null);
  const after = wordsOf(to.look, face !== null);
  ghost.style.setProperty(
    "--tint",
    to.tint || from.tint || "var(--urahn-tint-none)"
  );
  ghost.append(
    frame,
    fill,
    ...[before, after, face?.copy ?? null].filter((copy) => copy !== null),
    ring
  );
  const corners = { from: cornerOf(from), to: cornerOf(to) };
  const show = (progress: number, time: number): void => {
    const left = mix(from.box.left, to.box.left, progress);
    const top = mix(from.box.top, to.box.top, progress);
    const height = mix(from.box.height, to.box.height, progress);
    ghost.style.transform = `translate(${left}px, ${top}px)`;
    ghost.style.width = `${mix(from.box.width, to.box.width, progress)}px`;
    ghost.style.height = `${height}px`;
    ghost.style.borderRadius = `${mix(corners.from, corners.to, progress)}px`;
    frame.style.opacity = String(mix(isFramed(from), isFramed(to), progress));
    fill.style.opacity = String(mix(isFilled(from), isFilled(to), progress));
    ring.style.opacity = String(
      mix(
        isRinged(from) * (1 - between(0, 1 - ROUND_FROM, progress)),
        isRinged(to) * between(ROUND_FROM, 1, progress),
        progress
      )
    );
    ring.style.borderWidth = `${height * RING}px`;
    const spot = face?.show(progress) ?? null;
    // A box that leaves the view for its row out of sight stays as it is.
    const gone = after || isFilled(to) ? between(0, OLD_GONE, time) : 0;
    if (before && from.look) {
      before.style.transform = layOf(from, from.look, height, spot);
      before.style.opacity = String(1 - gone);
    }
    if (after && to.look) {
      after.style.transform = layOf(to, to.look, height, spot);
      after.style.opacity = String(
        before ? between(NEW_FROM, NEW_THERE, time) : between(0, OLD_GONE, time)
      );
    }
    if (to.kind === "dot") {
      ghost.style.opacity = String(1 - between(DISSOLVE, 1, time));
    }
  };
  return { ghost, show };
};

type Styled = HTMLElement | SVGElement;

const isStyled = (element: Element | null): element is Styled =>
  element instanceof HTMLElement || element instanceof SVGElement;

/**
 * Lets them fly, once `ready`, and shows each at their new place when they
 * have arrived. `pane` is the part of the window they are seen in. Returns
 * how to break it off.
 */
export const fly = (
  flights: readonly Flight[],
  pane: Element | null,
  ready: () => Promise<void>
): (() => void) => {
  const layer = document.createElement("div");
  layer.className = "urahn-flight";
  layer.setAttribute("aria-hidden", "true");
  if (pane) {
    const { bottom, left, right, top } = pane.getBoundingClientRect();
    layer.style.clipPath = `inset(${top}px ${window.innerWidth - right}px ${window.innerHeight - bottom}px ${left}px)`;
  }
  const ghosts = flights.map(ghostOf);
  layer.append(...ghosts.map(({ ghost }) => ghost));
  document.body.append(layer);
  const targets = flights.map(({ to }) => to.part).filter(isStyled);
  const show = (progress: number, time: number): void => {
    for (const ghost of ghosts) {
      ghost.show(progress, time);
    }
  };
  const land = (): void => {
    layer.remove();
    for (const target of targets) {
      delete target.dataset.away;
    }
  };
  for (const target of targets) {
    target.dataset.away = "";
  }
  show(0, 0);
  let cancel: (() => void) | null = null;
  let over = false;
  const start = async (): Promise<void> => {
    await ready();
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
