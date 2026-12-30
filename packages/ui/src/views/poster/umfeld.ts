import type { TreeSnapshot } from "@urahn/core";

import { circleLayout } from "../circle/layout";
import type { CircleMember } from "../circle/layout";
import type { FanPoster } from "./fan";
import type { Measure } from "./metrics";

export interface UmfeldWords {
  /** The name of a person as printed. */
  name: (personId: string) => string;
  /** What someone on the ring is to the person in the middle. */
  role: (member: CircleMember, middle: string) => string;
  width: Measure;
}

/**
 * The circle of the person in the middle of a fan, on a ring of paper
 * around it: godparents, witnesses, friends and neighbours, each at an even
 * step round the ring, joined by a dotted spoke to the person in the
 * middle. Who the fan already draws is left out.
 */
export interface UmfeldEntry {
  key: string;
  /** Null for a name an entry gives without a person. */
  personId: string | null;
  name: string;
  /** What they were to the person in the middle, under the name. */
  role: string;
  /** Where the spoke meets the ring. */
  x: number;
  y: number;
  /** Where the words start, and which way they run. */
  labelX: number;
  labelY: number;
  anchor: "start" | "middle" | "end";
}

export interface UmfeldRing {
  cx: number;
  cy: number;
  /** The ring itself. */
  radius: number;
  /** Where the spokes start: the edge of the person in the middle. */
  from: number;
  entries: UmfeldEntry[];
  /** How far the fan moves to make room for the ring and its words. */
  shift: { x: number; y: number };
  width: number;
  height: number;
}

export const UMFELD_NAME = 3.4;
export const UMFELD_ROLE = 2.6;
const GAP = 10;
const LABEL_GAP = 3;
const MARGIN = 10;
/** Words above and below a point on the ring: name and role. */
const LABEL_HEIGHT = UMFELD_NAME + UMFELD_ROLE + 2;
/** Near the top and the bottom the words stand centred over the point. */
const UPRIGHT = 0.2;

export const umfeldRing = (
  snapshot: TreeSnapshot,
  rootId: string,
  fan: FanPoster,
  words: UmfeldWords,
  /** Whom the user left out of the poster. */
  gone: ReadonlySet<string>
): UmfeldRing | null => {
  // Whoever the fan draws already stands there; an uncle who was godfather
  // does not, and comes onto the ring.
  const absent = new Set([
    rootId,
    ...fan.centre.partners.map((partner) => partner.personId),
    ...fan.segments.map((segment) => segment.personId),
    ...gone,
  ]);
  const members = circleLayout(snapshot, rootId).members.filter(
    (member) =>
      member.orbit !== "family" &&
      (member.personId === null || !absent.has(member.personId))
  );
  if (members.length === 0) {
    return null;
  }
  const { x: cx, y: cy, radius: from } = fan.centre;
  // As far as the last field, whichever way it lies: a fan held tight may
  // reach further aslant than its box is wide.
  const outer = Math.max(
    cx - MARGIN,
    fan.width - cx - MARGIN,
    cy - MARGIN,
    fan.height - cy - MARGIN,
    ...fan.segments.map(({ sector }) => sector.outer)
  );
  const radius = outer + GAP;
  const step = (2 * Math.PI) / members.length;
  const placed = members.map((member, index) => {
    // From the top, clockwise, half a step in so no one sits on the seam.
    const angle = -Math.PI / 2 + step * (index + 0.5);
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    let anchor: UmfeldEntry["anchor"] = "middle";
    if (dx > UPRIGHT) {
      anchor = "start";
    } else if (dx < -UPRIGHT) {
      anchor = "end";
    }
    const reach = radius + LABEL_GAP;
    return {
      anchor,
      key: member.key,
      labelX: cx + reach * dx,
      // Centred words sit above the top point and below the bottom one.
      labelY:
        cy +
        reach * dy +
        (anchor === "middle" ? Math.sign(dy) * LABEL_HEIGHT * 0.5 : 0),
      name: member.personId
        ? words.name(member.personId)
        : (member.phrase ?? ""),
      personId: member.personId,
      role: words.role(member, rootId),
      x: cx + radius * dx,
      y: cy + radius * dy,
    };
  });
  const box = {
    bottom: cy + radius,
    left: cx - radius,
    right: cx + radius,
    top: cy - radius,
  };
  for (const entry of placed) {
    const long = Math.max(
      words.width(entry.name) * UMFELD_NAME,
      words.width(entry.role) * UMFELD_ROLE
    );
    const left = {
      end: entry.labelX - long,
      middle: entry.labelX - long / 2,
      start: entry.labelX,
    }[entry.anchor];
    box.left = Math.min(box.left, left);
    box.right = Math.max(box.right, left + long);
    box.top = Math.min(box.top, entry.labelY - LABEL_HEIGHT);
    box.bottom = Math.max(box.bottom, entry.labelY + LABEL_HEIGHT);
  }
  const shift = {
    x: Math.max(0, MARGIN - box.left),
    y: Math.max(0, MARGIN - box.top),
  };
  return {
    cx,
    cy,
    entries: placed,
    from,
    height: Math.max(fan.height, box.bottom + MARGIN) + shift.y,
    radius,
    shift,
    width: Math.max(fan.width, box.right + MARGIN) + shift.x,
  };
};
