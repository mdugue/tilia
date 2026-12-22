import type { CanvasRect } from "@ui-sdk/core";

import { boxUnder, IDENTITY } from "./draw/matrix";
import type { Matrix } from "./draw/matrix";
import type { PickArea } from "./draw/scene";
import { drawnIn } from "./layout";
import type { PosterLayout } from "./layout";
import { pickFromMarks } from "./pick";
import type { Pick as Picked } from "./pick";

/*
 * Where a person stands on a poster, to lead the view there. The names are
 * painted, so the page has no text to search: a person is looked for in the
 * tree, and their place in the shapes that answer a press (`PickArea`).
 */

/** Where a person stands: in the sheet's millimetres. */
export interface FoundPlace {
  box: CanvasRect;
  /** What the frame around them follows, in its own coordinates. */
  outline: { d: string; matrix: Matrix };
}

/** The shape that stands for all of a place covers this much of its box. */
const WHOLE_SHARE = 0.85;
const HALF = 2;

/** Whether a shape is `personId`'s own, or names them inside someone else's. */
const shows = (pick: Picked, personId: string): boolean =>
  pick.kind === "person" &&
  (pick.personId === personId || pick.named?.includes(personId) === true);

/**
 * Whose name stands on the poster. The people around someone (Umfeld) are
 * on it too; of a founder's partners the disc names only the first.
 */
export const namedOn = (
  layout: Pick<PosterLayout, "boxes" | "fan" | "sun" | "timeline" | "umfeld">
): Set<string> => {
  const { sun, umfeld } = layout;
  const named = drawnIn({
    ...layout,
    sun: sun && {
      ...sun,
      fans: sun.fans.map((fan) => ({
        ...fan,
        partnerIds: fan.partnerIds.slice(0, 1),
      })),
    },
  });
  for (const { personId } of umfeld?.entries ?? []) {
    if (personId) {
      named.add(personId);
    }
  }
  return named;
};

/** How high a person's name is set, in millimetres at scale 1. */
export const nameHeightOf = (
  layout: Pick<PosterLayout, "fan" | "nameSizes" | "sun">,
  personId: string
): number => {
  const segments = [
    ...(layout.fan?.segments ?? []),
    ...(layout.sun?.fans ?? []).flatMap((fan) => fan.segments),
  ];
  const own = segments
    // A field too small for its name says nothing about how close to go.
    .filter(
      (segment) => segment.personId === personId && segment.lines.length > 0
    )
    .map((segment) => segment.fontSize);
  const { nameSizes } = layout;
  return own.length > 0
    ? Math.min(...own)
    : (nameSizes[Math.floor(nameSizes.length / HALF)] ?? 0);
};

const areaOf = (box: CanvasRect): number =>
  (box.right - box.left) * (box.bottom - box.top);

const around = (one: CanvasRect, other: CanvasRect): CanvasRect => ({
  bottom: Math.max(one.bottom, other.bottom),
  left: Math.min(one.left, other.left),
  right: Math.max(one.right, other.right),
  top: Math.min(one.top, other.top),
});

const touch = (one: CanvasRect, other: CanvasRect): boolean =>
  one.left <= other.right &&
  other.left <= one.right &&
  one.top <= other.bottom &&
  other.top <= one.bottom;

const rectPath = ({ left, top, right, bottom }: CanvasRect): string =>
  `M${left} ${top}H${right}V${bottom}H${left}Z`;

interface Cluster {
  box: CanvasRect;
  areas: PickArea[];
}

/** The frame follows the one shape that is the place (a box, a field of a fan), else the box around all. */
const outlineOf = ({ areas, box }: Cluster): FoundPlace["outline"] => {
  const [largest] = areas.toSorted(
    (one, other) => areaOf(other.box) - areaOf(one.box)
  );
  return largest && areaOf(largest.box) >= areaOf(box) * WHOLE_SHARE
    ? { d: largest.d, matrix: largest.matrix }
    : { d: rectPath(box), matrix: IDENTITY };
};

/**
 * Every place where a person stands, from the top down: shapes that touch (a life's bar and the name on it) are one place. Someone two lines
 * lead to stands in several.
 */
export const placesIn = (
  areas: readonly PickArea[],
  personId: string
): FoundPlace[] => {
  let clusters: Cluster[] = [];
  for (const area of areas) {
    if (!shows(area.pick, personId)) {
      continue;
    }
    let joined: Cluster = { areas: [area], box: area.box };
    const apart: Cluster[] = [];
    for (const cluster of clusters) {
      if (touch(cluster.box, joined.box)) {
        joined = {
          areas: [...cluster.areas, ...joined.areas],
          box: around(cluster.box, joined.box),
        };
      } else {
        apart.push(cluster);
      }
    }
    clusters = [...apart, joined];
  }
  return clusters
    .toSorted(
      (one, other) =>
        one.box.top - other.box.top || one.box.left - other.box.left
    )
    .map((cluster) => ({ box: cluster.box, outline: outlineOf(cluster) }));
};

/** The same shapes of a poster the page draws itself. */
export const areasOnPage = (svg: SVGSVGElement, personId: string): PickArea[] =>
  [...svg.querySelectorAll<SVGGraphicsElement>("[data-pick='person']")].flatMap(
    (el) => {
      const pick = pickFromMarks(el.dataset);
      if (!(pick && shows(pick, personId))) {
        return [];
      }
      const { x, y, width, height } = el.getBBox();
      const own = { bottom: y + height, left: x, right: x + width, top: y };
      const at = el.getCTM();
      const matrix: Matrix = at
        ? [at.a, at.b, at.c, at.d, at.e, at.f]
        : IDENTITY;
      const d = el.getAttribute("d") ?? rectPath(own);
      return [{ box: boxUnder(matrix, own), d, matrix, pick }];
    }
  );
