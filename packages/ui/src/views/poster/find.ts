import type { CanvasRect } from "@ui-sdk/core";

import { boxUnder } from "./draw/matrix";
import type { Matrix } from "./draw/matrix";
import type { PickArea } from "./draw/scene";
import type { PosterLayout } from "./layout";
import { pickFromMarks } from "./pick";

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

type Drawn = Pick<PosterLayout, "boxes" | "fan" | "nameSizes" | "sun">;

/**
 * Whose shapes a person is found by: their own, and the box or disc of a
 * partner whose name theirs stands under.
 */
export const hostsOf = (layout: Drawn, personId: string): Set<string> => {
  const hosts = new Set([personId]);
  for (const box of layout.boxes) {
    if (box.partners.includes(personId)) {
      hosts.add(box.personId);
    }
  }
  if (layout.fan?.centre.partnerId === personId) {
    hosts.add(layout.fan.centre.personId);
  }
  for (const fan of layout.sun?.fans ?? []) {
    if (fan.partnerIds.includes(personId)) {
      hosts.add(fan.founderId);
    }
  }
  return hosts;
};

/** How high a person's name is set, in millimetres at scale 1. */
export const nameHeightOf = (layout: Drawn, personId: string): number => {
  const segments = [
    ...(layout.fan?.segments ?? []),
    ...(layout.sun?.fans ?? []).flatMap((fan) => fan.segments),
  ];
  const own = segments
    .filter((segment) => segment.personId === personId)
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
    : { d: rectPath(box), matrix: [1, 0, 0, 1, 0, 0] };
};

/**
 * Every place where one of `hosts` stands, from the top down: shapes that
 * touch (a life's bar and the name on it) are one place. Someone two lines
 * lead to stands in several.
 */
export const placesIn = (
  areas: readonly PickArea[],
  hosts: ReadonlySet<string>
): FoundPlace[] => {
  let clusters: Cluster[] = [];
  for (const area of areas) {
    if (area.pick.kind !== "person" || !hosts.has(area.pick.personId)) {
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
export const areasOnPage = (
  svg: SVGSVGElement,
  hosts: ReadonlySet<string>
): PickArea[] =>
  [...svg.querySelectorAll<SVGGraphicsElement>("[data-pick='person']")].flatMap(
    (el) => {
      const pick = pickFromMarks(el.dataset);
      if (pick?.kind !== "person" || !hosts.has(pick.personId)) {
        return [];
      }
      const { x, y, width, height } = el.getBBox();
      const own = { bottom: y + height, left: x, right: x + width, top: y };
      const at = el.getCTM();
      const matrix: Matrix = at
        ? [at.a, at.b, at.c, at.d, at.e, at.f]
        : [1, 0, 0, 1, 0, 0];
      const d = el.getAttribute("d") ?? rectPath(own);
      return [{ box: boxUnder(matrix, own), d, matrix, pick }];
    }
  );
