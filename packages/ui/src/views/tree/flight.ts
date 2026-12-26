import { glide } from "../../lib/glide";
import { mix } from "./glide";

/*
 * A person on the way between two views that draw them differently: their
 * shape (a box, a bar, a face, a dot) leaves the old place and becomes that
 * of the new one, with what stood in it giving way to what will. It flies in
 * a layer above both views, so nothing cuts it off (`carry.ts`).
 */

/** As a bar and a dot are filled with their colour, a face and a box are not. */
type Kind = "bar" | "card" | "dot" | "face";

interface Box {
  height: number;
  left: number;
  top: number;
  width: number;
}

/** How a person looks at one place on screen. */
export interface Shape {
  box: Box;
  kind: Kind;
  /** What is drawn in it, at its own size; nothing in a dot and a bar. */
  look: { element: HTMLElement; height: number; width: number } | null;
  /** The element that is this shape; none for a dot, which is only a stroke. */
  part: Element | null;
  tint: string;
}

/** A dot is this large, in pixels. */
const SPECK = 6;
/** The corners of a bar and of a box, in pixels (styles.css). */
const CORNER = { bar: 4, card: 12 } as const;
const CARD_HEIGHT = 60;

const lookOf = (element: Element): Shape["look"] =>
  element instanceof HTMLElement && element.offsetWidth > 0
    ? { element, height: element.offsetHeight, width: element.offsetWidth }
    : null;

const boxOf = (element: Element): Box => {
  const { height, left, top, width } = element.getBoundingClientRect();
  return { height, left, top, width };
};

const tintOf = (element: Element): string =>
  getComputedStyle(element).getPropertyValue("--tint").trim();

/** How the person of `element` looks where they stand now. */
export const shapeOf = (element: Element): Shape => {
  const tint = tintOf(element);
  if (element.matches(".urahn-card")) {
    return {
      box: boxOf(element),
      kind: "card",
      look: lookOf(element),
      part: element,
      tint,
    };
  }
  const bar = element.querySelector(".urahn-life-bar");
  if (bar) {
    return { box: boxOf(bar), kind: "bar", look: null, part: bar, tint };
  }
  const face = element.querySelector("[data-face]");
  if (face) {
    return {
      box: boxOf(face),
      kind: "face",
      look: lookOf(face),
      part: face,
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
    kind: "dot",
    look: null,
    part: null,
    tint,
  };
};

const cornerOf = ({ box, kind }: Shape): number => {
  const half = Math.min(box.height, box.width) / 2;
  if (kind === "card") {
    return CORNER.card * Math.min(1, box.height / CARD_HEIGHT);
  }
  return kind === "bar" ? Math.min(half, CORNER.bar) : half;
};

const isFilled = ({ kind }: Shape): number =>
  kind === "bar" || kind === "dot" ? 1 : 0;

const isFramed = ({ kind }: Shape): number => (kind === "card" ? 1 : 0);

const layerOf = (className: string): HTMLElement => {
  const layer = document.createElement("span");
  layer.className = className;
  return layer;
};

/** What stands in the shape, lifted out of its place. */
const copyOf = (look: Shape["look"]): HTMLElement | null => {
  const copy = look?.element.cloneNode(true);
  if (!(look && copy instanceof HTMLElement)) {
    return null;
  }
  copy.classList.add("urahn-flight-look");
  delete copy.dataset.personId;
  delete copy.dataset.carries;
  copy.style.cssText = `width:${look.width}px;height:${look.height}px`;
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

const between = (from: number, to: number, time: number): number =>
  Math.min(1, Math.max(0, (time - from) / (to - from)));

/** Lays what stands in a shape over it, as high as the shape is now. */
const placeLook = (
  copy: HTMLElement | null,
  look: Shape["look"],
  height: number,
  opacity: number
): void => {
  if (copy && look) {
    copy.style.transform = `scale(${height / look.height})`;
    copy.style.opacity = String(opacity);
  }
};

/** One person in the air, and how they look at a moment of the way. */
const ghostOf = ({ from, to }: Flight) => {
  const ghost = layerOf("urahn-flight-shape");
  const frame = layerOf("urahn-flight-frame");
  const fill = layerOf("urahn-flight-fill");
  const before = copyOf(from.look);
  const after = copyOf(to.look);
  ghost.style.setProperty(
    "--tint",
    to.tint || from.tint || "var(--urahn-tint-none)"
  );
  ghost.append(frame, fill, ...[before, after].filter((copy) => copy !== null));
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
    // A box that leaves the view for its row out of sight stays as it is.
    const gone = after || isFilled(to) ? between(0, OLD_GONE, time) : 0;
    placeLook(before, from.look, height, 1 - gone);
    placeLook(
      after,
      to.look,
      height,
      before ? between(NEW_FROM, NEW_THERE, time) : between(0, OLD_GONE, time)
    );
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
      target.style.removeProperty("visibility");
    }
  };
  for (const target of targets) {
    target.style.setProperty("visibility", "hidden");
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
