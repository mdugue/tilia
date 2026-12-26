import { useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

import { prefersReducedMotion } from "../../../components/canvas/canvas";
import type {
  CanvasController,
  CanvasView,
} from "../../../components/canvas/canvas";
import { glide } from "../../../lib/glide";
import { arcPath } from "../../fan/scene/shape";
import { routePath } from "../../graph/layout/path";
import { takeAnchor } from "../../graph/view/state";
import { appearing, byData, mix, mixRoute, MOTION_LIMIT } from "../glide";
import type { Move, Point } from "../glide";
import {
  isRebuilt,
  mixStand,
  planMotion,
  reachOf,
  sameArc,
  seenThrough,
  sizeOf,
  standsOf,
} from "./motion";
import type { Left, PictureMotion } from "./motion";
import { AS_IS, closedPath, outlinePoints } from "./outline";
import type { Outline, Seen } from "./outline";
import { BLEED, shellTransform } from "./shell";
import { FACE_AT, FACE_SIZE } from "./stands";
import type { Stand } from "./stands";
import { personKey } from "./types";
import type { Part, TreePicture } from "./types";

/** The round corners of a box, `rounded-xl`. */
const RADIUS = 12;
const SVG = "http://www.w3.org/2000/svg";

type Styled = HTMLElement | SVGElement;

/** A clip that shows all of a box and its mark, and one that shows its face. */
const WHOLE_CLIP = [-2, -2, -2, -2, RADIUS + 2] as const;
const FACE_CLIP = [14, 146, 14, 10, 16] as const;

const clipAt = ({ from, to }: Move<Stand>, progress: number): string => {
  const start = from.face ? FACE_CLIP : WHOLE_CLIP;
  const end = to.face ? FACE_CLIP : WHOLE_CLIP;
  const [top, right, bottom, left, round] = start.map((value, index) =>
    mix(value, end[index] ?? value, progress)
  );
  return `inset(${top}px ${right}px ${bottom}px ${left}px round ${round}px)`;
};

const outlineOf = ({
  arc,
  face,
  height,
  scale,
  seen,
  width,
  x,
  y,
}: Stand): Outline => {
  if (arc) {
    return { kind: "arc", seen, shape: arc };
  }
  if (face) {
    // Of a dot or a face its round is what somebody comes out of.
    const size = FACE_SIZE * scale;
    const box = {
      height: size,
      radius: size / 2,
      width: size,
      x: x + FACE_AT * scale,
      y,
    };
    return { box, kind: "box" };
  }
  return {
    box: {
      height: height * scale,
      radius: RADIUS * scale,
      width: width * scale,
      x,
      y,
    },
    kind: "box",
  };
};

/** Where somebody is drawn: as they are now, and as they were before. */
interface Drawn {
  guest: Element | undefined;
  layer: Element;
  shell: Element;
}

/** Halfway the outline takes on what the new picture shows of them. */
const HALFWAY = 0.5;

/**
 * The outline of somebody who leaves the bent form or takes it on: drawn
 * under the persons, in their colour, while their own is hidden. Between
 * two bent cards the angles change, so the card turns round the middle.
 */
const outlineFor = (
  move: Move<Stand>,
  { layer, guest, shell }: Drawn
): ((progress: number) => void) | null => {
  const { from, to } = move;
  if (sameArc(from.arc, to.arc)) {
    return null;
  }
  const path = document.createElementNS(SVG, "path");
  const own = shell.querySelector<HTMLElement>("[data-person-id]");
  path.classList.add("urahn-slot");
  path.style.setProperty("--tint", own?.style.getPropertyValue("--tint") ?? "");
  path.style.setProperty("--scale", String(to.scale));
  path.toggleAttribute("data-root", own?.hasAttribute("aria-current") ?? false);
  layer.append(path);
  const old = guest?.querySelector<HTMLElement>("[data-person-id]") ?? own;
  /** How near it is seen may still change after the first moment. */
  const fill = (progress: number): void => {
    const like = progress < HALFWAY ? old : own;
    path.toggleAttribute("data-field", like?.dataset.detail === "field");
  };
  if (from.arc && to.arc) {
    return (progress) => {
      fill(progress);
      const { arc, seen } = mixStand(move, progress);
      path.setAttribute("d", arc ? arcPath(arc) : "");
      path.setAttribute(
        "transform",
        `translate(${seen.dx} ${seen.dy}) scale(${seen.k})`
      );
    };
  }
  const start = outlinePoints(outlineOf(from));
  const end = outlinePoints(outlineOf(to));
  return (progress) => {
    fill(progress);
    path.setAttribute(
      "d",
      closedPath(mixRoute({ from: start, to: end }, progress))
    );
  };
};

/** Somebody near in a crowd is as large at every zoom, around their face. */
const nearTransform = (at: Stand, to: Stand): string => {
  const x = to.face ? at.x + FACE_AT * at.scale : at.x;
  return `translate(${x}px, ${at.y}px) scale(calc(${at.scale / to.scale} / var(--canvas-zoom)))`;
};

const setRoute = (group: Element, points: readonly Point[]): void => {
  const d = routePath(points);
  for (const path of group.querySelectorAll("path")) {
    path.setAttribute("d", d);
  }
};

interface Running {
  /** Where everybody is right now, to start the next motion from. */
  now: Map<string, Stand>;
  lines: Map<string, Point[]>;
  /** Ends it, and leaves everything where the picture has it. */
  stop: () => void;
  done: boolean;
}

/** Bent, and not as it was: such words stand still where they appear. */
const isRebent = ({ from, to }: Move<Stand>): boolean =>
  to.arc !== undefined && !sameArc(from.arc, to.arc);

/** What stands in a box or on a bent card. */
const WORDS = "[data-content], .urahn-card > *";
/** By this share of the way the words of the old picture are gone. */
const GONE_BY = 0.4;
/** Sooner between two bends: straight ahead they would leave their card. */
const GONE_SOON = 0.15;
/** From here on whoever becomes a dot gives way to it. */
const DOTS_FROM = 0.6;

/** Comes once the others are there. */
const isLater = (element: Element | undefined): boolean =>
  element instanceof HTMLElement && element.dataset.later !== undefined;

/** Runs a planned motion on what is drawn in `world`. */
const run = (
  motion: PictureMotion,
  world: HTMLElement,
  layer: SVGSVGElement,
  arrive: () => void
): Running => {
  const shells = byData<HTMLElement>(world, "part");
  const groups = byData<SVGElement>(world, "line");
  /** Those who change from a box to a dot or a bent card, as they were. */
  const guests = byData<HTMLElement>(world, "guest");
  // Read once: between two moves each reading would lay the page out.
  const sizes = new Map(
    [...shells.values(), ...guests.values()].map((shell) => [
      shell,
      {
        height: shell.offsetHeight - 2 * BLEED,
        width: shell.offsetWidth - 2 * BLEED,
      },
    ])
  );
  const toDots = shells.size === 0;
  const outlines = new Map<string, (progress: number) => void>();
  const rewritten: Element[] = [];
  const before: { gone: number; words: Styled }[] = [];
  for (const [key, move] of motion.parts) {
    const guest = guests.get(key);
    const shell = shells.get(key);
    const drawn = shell ?? guest;
    const outline = drawn && outlineFor(move, { guest, layer, shell: drawn });
    if (outline) {
      outlines.set(key, outline);
      // The words are set anew: the old ones go, the new ones come with the
      // outline, which alone is seen all the way.
      if (shell) {
        shell.dataset.morphing = "";
        rewritten.push(...shell.querySelectorAll(WORDS));
      }
      if (guest) {
        guest.dataset.morphing = "";
        const gone = move.from.arc && move.to.arc ? GONE_SOON : GONE_BY;
        for (const words of guest.querySelectorAll<Styled>(WORDS)) {
          before.push({ gone, words });
        }
      }
    }
  }
  for (const [key, guest] of toDots ? [] : guests) {
    if (!outlines.has(key)) {
      // Looks the same in both pictures: one of them is enough.
      guest.style.setProperty("opacity", "0");
    }
  }
  const fresh = [...motion.entering].map(
    (key) => shells.get(key) ?? groups.get(key)
  );
  // On a card that goes along they can be read before it is there.
  const words = appearing(rewritten, { from: 0.25 });
  const first = appearing([
    ...fresh.filter((element) => !isLater(element)),
    ...world.querySelectorAll("[data-enter]:not([data-later])"),
  ]);
  const later = appearing(
    [
      ...fresh.filter(isLater),
      ...world.querySelectorAll("[data-enter][data-later]"),
    ],
    { from: 0.5, spread: 0.3 }
  );

  const place = (key: string, move: Move<Stand>, progress: number): void => {
    const shell = shells.get(key);
    const guest = guests.get(key);
    const at = mixStand(move, progress);
    // Bent words stand where their card arrives.
    for (const moved of [guest, isRebent(move) ? undefined : shell]) {
      moved?.style.setProperty(
        "transform",
        shellTransform({ ...at, ...sizes.get(moved) })
      );
    }
    if (
      !(move.from.arc || move.to.arc) &&
      Boolean(move.from.face) !== Boolean(move.to.face)
    ) {
      const card = (shell ?? guest)?.querySelector<HTMLElement>(
        "[data-person-id]"
      );
      card?.style.setProperty("clip-path", clipAt(move, progress));
    }
  };

  const show = (progress: number, time: number): void => {
    // Asked for anew: with the new view more or fewer of a crowd are near.
    const near = byData<Styled>(world, "near");
    for (const [key, move] of motion.parts) {
      running.now.set(key, mixStand(move, progress));
      place(key, move, progress);
      outlines.get(key)?.(progress);
      const person = near.get(key);
      if (person) {
        person.style.setProperty("animation", "none");
        person.style.setProperty(
          "transform",
          nearTransform(mixStand(move, progress), move.to)
        );
      }
    }
    for (const [id, move] of motion.lines) {
      const route = mixRoute(move, progress);
      running.lines.set(id, route);
      const group = groups.get(id);
      if (group) {
        setRoute(group, route);
      }
    }
    for (const { gone, words: old } of before) {
      old.style.setProperty("opacity", String(Math.max(0, 1 - time / gone)));
    }
    if (toDots) {
      const seen = String(Math.min(1, (1 - time) / (1 - DOTS_FROM)));
      for (const old of [layer, ...guests.values()]) {
        old.style.setProperty("opacity", seen);
      }
    }
    words.at(time);
    first.at(time);
    later.at(time);
  };

  const settle = (): void => {
    show(1, 1);
    words.arrive();
    first.arrive();
    later.arrive();
    for (const key of motion.parts.keys()) {
      const shell = shells.get(key);
      if (shell) {
        delete shell.dataset.morphing;
        shell
          .querySelector<HTMLElement>("[data-person-id]")
          ?.style.removeProperty("clip-path");
      }
    }
    for (const person of byData<Styled>(world, "near").values()) {
      if (person.style.animation !== "") {
        person.style.removeProperty("animation");
        // They are there already: they do not appear once more.
        for (const appearance of person.getAnimations()) {
          appearance.finish();
        }
      }
    }
    layer.replaceChildren();
    layer.style.removeProperty("opacity");
  };

  let cancel: (() => void) | null = null;
  const running: Running = {
    done: false,
    lines: new Map(),
    now: new Map(),
    stop: () => {
      cancel?.();
      if (!running.done) {
        running.done = true;
        // What it had reached is what the next motion starts from.
        const lines = new Map(running.lines);
        const now = new Map(running.now);
        settle();
        running.lines = lines;
        running.now = now;
      }
    },
  };
  cancel = glide(show, () => {
    running.done = true;
    settle();
    arrive();
  });
  return running;
};

const partOf = (picture: TreePicture, key: string | null): Part | undefined =>
  key === null ? undefined : picture.parts.find((part) => part.key === key);

/**
 * Keeps the part the user acted on (or the person the tree is built around)
 * where it is on screen while the tree around it changes.
 */
const holdAnchor = (
  before: TreePicture,
  now: TreePicture,
  controller: CanvasController
): { anchor: Part | undefined; seen: Seen } => {
  const acted = takeAnchor();
  const root = now.rootId === null ? null : personKey(now.rootId);
  const key = partOf(before, acted) && partOf(now, acted) ? acted : root;
  const from = partOf(before, key);
  const anchor = partOf(now, key);
  if (!(from && anchor)) {
    return { anchor: undefined, seen: AS_IS };
  }
  const dx = anchor.x - from.x;
  const dy = anchor.y - from.y;
  // The view stops at the edge of its content: the motion is planned with
  // how far it really went, or everything would start out of place.
  const went = dx === 0 && dy === 0 ? { x: 0, y: 0 } : controller.hold(dx, dy);
  return { anchor, seen: { dx: went.x, dy: went.y, k: 1 } };
};

/** What was shown before: its lines and where everybody stood on screen. */
const leftOf = (
  picture: TreePicture,
  zoom: number,
  paused: Running | null
): Left => {
  const stands = standsOf(picture, zoom);
  for (const [key, stand] of paused?.now ?? []) {
    stands.set(key, stand);
  }
  return {
    crowded: picture.crowd !== undefined,
    lines: picture.lines.map((line) => ({
      ...line,
      points: paused?.lines.get(line.id) ?? line.points,
    })),
    stands,
  };
};

const FADE = 200;

/**
 * Moves one picture into the next as one motion (ADR 013). Around another
 * person, or in another arrangement, the view stands where the new picture
 * starts at once, and everybody goes there from where they were on screen.
 * Where the same tree gained or lost a branch, what was acted on stays where
 * it is, and the view follows to what is new.
 */
export const usePictureMotion = (
  picture: TreePicture,
  controller: CanvasController,
  worldRef: RefObject<HTMLElement | null>,
  layerRef: RefObject<SVGSVGElement | null>,
  /** Told what the view shows once it is placed. */
  onPlaced: (view: CanvasView) => void,
  onArrived: () => void
): void => {
  const shown = useRef<TreePicture>(null);
  const underway = useRef<Running>(null);
  const told = useRef({ onArrived, onPlaced });
  useLayoutEffect(() => {
    told.current = { onArrived, onPlaced };
  });

  useLayoutEffect(() => {
    const before = shown.current;
    shown.current = picture;
    if (!before || before === picture) {
      return;
    }
    const interrupted = underway.current;
    const paused = interrupted?.done === false ? interrupted : null;
    underway.current = null;
    paused?.stop();
    const world = worldRef.current;
    const layer = layerRef.current;
    if (!(world && layer) || (before.crowd && picture.crowd)) {
      return;
    }
    const old = controller.view();
    const left = leftOf(before, old.zoom, paused);
    const rebuilt = isRebuilt(before, picture);
    let seen: Seen;
    let anchor: Part | undefined;
    if (rebuilt) {
      takeAnchor();
      controller.place();
      seen = seenThrough(old, controller.view());
    } else {
      ({ anchor, seen } = holdAnchor(before, picture, controller));
    }
    const view = controller.view();
    told.current.onPlaced(view);
    const motion = planMotion(
      left,
      picture,
      standsOf(picture, view.zoom),
      seen
    );
    const size = sizeOf(motion);
    if (size === 0 || prefersReducedMotion()) {
      told.current.onArrived();
      return;
    }
    if (size > MOTION_LIMIT) {
      told.current.onArrived();
      world.animate([{ opacity: 0 }, { opacity: 1 }], FADE);
      return;
    }
    if (anchor && motion.entering.size > 0) {
      const reach = reachOf(picture.parts, motion.entering, anchor);
      // One frame later: a glide starts from what was last painted, and that
      // has to be the view that holds the anchor.
      requestAnimationFrame(() => {
        controller.reveal(reach);
      });
    }
    underway.current = run(motion, world, layer, () => {
      told.current.onArrived();
    });
  }, [picture, controller, worldRef, layerRef]);

  useLayoutEffect(
    () => () => {
      underway.current?.stop();
    },
    []
  );
};
