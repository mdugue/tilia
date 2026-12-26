import type { CanvasRect } from "@ui-sdk/core";
import type { ReactNode } from "react";

import { closestZoom, OPENING } from "../family/person-size";
import { isBeside } from "../graph/layout/route";
import { partnerEdgeId } from "../graph/model/build";
import type { ChildEdge, GraphUnion } from "../graph/model/types";
import { UnionNode } from "../graph/view/union-node";
import { personKey, rectOf } from "../tree/picture/types";
import type {
  OtherPart,
  Part,
  PersonPart,
  PictureView,
  TreeLine,
  TreePicture,
} from "../tree/picture/types";
import { BentPlace } from "./bent-card";
import { LETTERS } from "./layout/fan";
import { childSlot } from "./layout/implex";
import { moveSlot, ROOT_SOSA } from "./layout/nav";
import type { SlotMove } from "./layout/nav";
import type {
  AhnentafelSlots,
  Bounds,
  PedigreeLayout,
  PedigreeLink,
  PedigreeUnion,
} from "./layout/types";
import type { ChartMode } from "./reach";
import type { ChartLabels, FanScene, SlotLabel } from "./scene/types";

/*
 * The ancestors as a picture (ADR 021): in couples with the older ones above,
 * like the relatives, or bent round the person in the middle.
 */

/** The root and the parents' slots: where a chart too large to read starts. */
const HOME_SLOTS = 3;
const MIN_ZOOM = 0.05;
/** A fan has smaller letters than a box: it can be looked at more closely. */
const CLOSE_FAN = 2;
/** The smallest slots grow until their letters are this high. */
const COMFORTABLE = 10;

/** The fan is walked by generation, not to the nearest slot on screen. */
const FAN_MOVES: Record<string, SlotMove> = {
  ArrowDown: "child",
  ArrowLeft: "previous",
  ArrowRight: "next",
  ArrowUp: "parent",
};

/** The parents of a slot as a family: their union, and the line down. */
export interface ChartFamily {
  union: Pick<GraphUnion, "familyId" | "id" | "marriageYear" | "type">;
  line: ChildEdge;
}

/** The parts and lines of a chart, before the page's words are added. */
export interface ChartDrawing {
  mode: ChartMode;
  bounds: CanvasRect;
  parts: Part[];
  lines: TreeLine[];
  under?: ReactNode;
  /** The key of each slot that is drawn, by its number. */
  keys: ReadonlyMap<number, string>;
  /** The lines each slot is reached by from its child. */
  ways: ReadonlyMap<number, readonly string[]>;
}

/** Tells those apart who are there more than once, from the second on. */
const markOf = (time: number): string => (time === 1 ? "" : `#${time}`);

/**
 * The key of each slot: that of its person, so that they are the same one in
 * every tree. Somebody who is an ancestor more than once has further ones,
 * and an empty place goes by whose parent is missing.
 */
export const slotKeys = (
  slots: AhnentafelSlots,
  drawn: readonly number[]
): Map<number, string> => {
  const times = new Map<string, number>();
  const keys = new Map<number, string>();
  for (const sosa of drawn.toSorted((a, b) => a - b)) {
    const personId = slots[sosa] ?? null;
    if (personId === null) {
      const child = keys.get(childSlot(sosa)) ?? "";
      keys.set(sosa, `s:${sosa % 2 === 0 ? "father" : "mother"}:${child}`);
    } else {
      const time = (times.get(personId) ?? 0) + 1;
      times.set(personId, time);
      const key = personKey(personId);
      keys.set(sosa, key + markOf(time));
    }
  }
  return keys;
};

const boundsAround = ({ height, minX, minY, width }: Bounds): CanvasRect => ({
  bottom: minY + height,
  left: minX,
  right: minX + width,
  top: minY,
});

const personOf = (
  sosa: number,
  personId: string,
  label: SlotLabel
): Pick<
  PersonPart,
  "circle" | "facts" | "isRoot" | "kind" | "label" | "name" | "personId" | "sex"
> => ({
  circle: label.circle ?? undefined,
  facts: label.years,
  isRoot: sosa === ROOT_SOSA,
  kind: "person",
  label: label.aria,
  name: label.name,
  personId,
  sex: label.sex,
});

const NO_WAYS: ReadonlyMap<number, readonly string[]> = new Map();

/**
 * What tells a family that is there twice from itself: cousins who married
 * have the same grandparents, in two places.
 */
const familyMarks = (
  families: ReadonlyMap<number, ChartFamily>
): ReadonlyMap<number, string> => {
  const times = new Map<string, number>();
  const marks = new Map<number, string>();
  for (const [sosa, { union }] of families) {
    const time = (times.get(union.id) ?? 0) + 1;
    times.set(union.id, time);
    marks.set(sosa, markOf(time));
  }
  return marks;
};

type PlaceOf = (key: string, childId: string, label: string) => ReactNode;

/** Everybody of a chart, and the places of missing parents. */
const boxParts = (
  { boxes }: PedigreeLayout,
  labels: ChartLabels,
  keys: ReadonlyMap<number, string>,
  placeOf: PlaceOf | null
): Part[] =>
  boxes.flatMap((box): Part[] => {
    const { childId, implex, personId, scale, sosa } = box;
    const label = labels.slots.get(sosa);
    const key = keys.get(sosa) ?? "";
    const placed = {
      height: box.height / scale,
      key,
      scale,
      width: box.width / scale,
      x: box.x + box.width / 2,
      y: box.y + box.height / 2,
    };
    if (personId !== null && label) {
      const repeated = implex
        ? {
            badge: implex.primary ? `${implex.occurrences}×` : null,
            group: implex.group,
          }
        : undefined;
      return [
        {
          ...placed,
          ...personOf(sosa, personId, label),
          number: sosa,
          repeated,
        },
      ];
    }
    if (childId === null) {
      return [];
    }
    const view = placeOf?.(key, childId, labels.addParent(childId));
    return [{ ...placed, kind: "other", view }];
  });

/** The ancestors upright, in couples. */
export const pedigreeDrawing = (
  layout: PedigreeLayout,
  slots: AhnentafelSlots,
  labels: ChartLabels,
  families: ReadonlyMap<number, ChartFamily>,
  /** What stands in the place of a missing parent; `null` to leave it out. */
  placeOf: PlaceOf | null
): ChartDrawing => {
  const keys = slotKeys(
    slots,
    layout.boxes.map(({ sosa }) => sosa)
  );
  const keyOf = (sosa: number): string => keys.get(sosa) ?? "";
  const marks = familyMarks(families);
  const markAt = (child: number): string => marks.get(child) ?? "";
  const unionKey = (child: number): string | undefined => {
    const family = families.get(child);
    return family && family.union.id + markAt(child);
  };

  const unionPart = (at: PedigreeUnion): Part[] => {
    const { childSosa, height, scale, width, x, y } = at;
    const family = families.get(childSosa);
    if (!family) {
      return [];
    }
    const key = family.union.id + markAt(childSosa);
    const partners = [childSosa * 2, childSosa * 2 + 1].filter(
      (parent) => slots[parent]
    );
    const names = partners.map((sosa) => labels.slots.get(sosa)?.name ?? "");
    return [
      {
        height: height / scale,
        key,
        kind: "other",
        rides: partners.map(keyOf),
        scale,
        view: (
          <UnionNode
            partners={names.join(" & ")}
            union={{ ...family.union, id: key }}
          />
        ),
        width: width / scale,
        x: x + width / 2,
        y: y + height / 2,
      },
    ];
  };

  /** From a parent to the union with the other one. */
  const partnerLine = ({ points, scale, sosa }: PedigreeLink): TreeLine[] => {
    const child = childSlot(sosa);
    const family = families.get(child);
    if (!family) {
      return [];
    }
    const from = keyOf(sosa);
    const personId = slots[sosa] ?? null;
    const pending = personId === null;
    const id = pending
      ? `e:${from}`
      : partnerEdgeId(family.union.familyId, personId) + markAt(child);
    const to = family.union.id + markAt(child);
    const beside = !pending && isBeside(points);
    return [{ beside, from, id, pending, points, scale, to }];
  };

  /** From the union of both parents down to their child. */
  const childLine = ({ points, scale, sosa }: PedigreeLink): TreeLine => {
    const union = unionKey(sosa);
    // Nobody is known yet: the line comes from the two empty places.
    const from = union ?? keyOf(sosa * 2);
    const relation = families.get(sosa)?.line;
    return {
      from,
      id: relation ? relation.id + markAt(sosa) : `e:${from}`,
      pending: union === undefined,
      points,
      relation: relation?.relation === "biological" ? null : relation,
      scale,
      to: keyOf(sosa),
    };
  };

  const ways = new Map<number, string[]>();
  const lines = layout.links.flatMap((link) => {
    if (link.kind === "child") {
      return [childLine(link)];
    }
    const drawn = partnerLine(link);
    const child = childSlot(link.sosa);
    const down = families.get(child)?.line.id;
    if (down !== undefined) {
      ways.set(link.sosa, [...drawn.map(({ id }) => id), down + markAt(child)]);
    }
    return drawn;
  });
  return {
    bounds: boundsAround(layout.bounds),
    keys,
    lines,
    mode: "pedigree",
    parts: [
      ...boxParts(layout, labels, keys, placeOf),
      ...layout.unions.flatMap(unionPart),
    ],
    ways,
  };
};

/** The ancestors round the person in the middle. */
export const fanDrawing = (
  scene: FanScene,
  slots: AhnentafelSlots,
  labels: ChartLabels
): ChartDrawing => {
  const keys = slotKeys(
    slots,
    scene.nodes.map(({ sosa }) => sosa)
  );
  const parts = scene.nodes.map(
    ({ box, childId, label: words, personId, slot, sosa }): Part => {
      const { scale } = slot.shape;
      const placed = {
        height: box.height / scale,
        key: keys.get(sosa) ?? "",
        scale,
        width: box.width / scale,
        x: box.minX + box.width / 2,
        y: box.minY + box.height / 2,
      };
      const label = labels.slots.get(sosa);
      if (personId !== null && label) {
        return { ...placed, ...personOf(sosa, personId, label), bent: slot };
      }
      const place: OtherPart = {
        ...placed,
        isBent: true,
        kind: "other",
        view: (
          <BentPlace
            at={placed}
            childId={childId ?? ""}
            label={words}
            slot={slot}
          />
        ),
      };
      return place;
    }
  );
  return {
    bounds: boundsAround(scene.bounds),
    keys,
    lines: [],
    mode: "fan",
    // Empty places first, so the outlines of persons stay on top.
    parts: parts.toSorted(
      (a, b) => Number(a.kind === "person") - Number(b.kind === "person")
    ),
    under: (
      <svg
        aria-hidden="true"
        className="urahn-lines urahn-guides pointer-events-none absolute top-0 left-0 size-px overflow-visible"
        data-enter=""
      >
        {scene.guides.map(({ d, id }) => (
          <path d={d} key={id} />
        ))}
      </svg>
    ),
    ways: NO_WAYS,
  };
};

/** The root person, and as far as their parents. */
const reachOf = (
  { keys, parts }: ChartDrawing,
  last: number
): CanvasRect | undefined => {
  const near = new Set<string>();
  for (let sosa = ROOT_SOSA; sosa <= last; sosa += 1) {
    near.add(keys.get(sosa) ?? "");
  }
  const boxes = parts.filter(({ key }) => near.has(key)).map(rectOf);
  return boxes.length === 0
    ? undefined
    : {
        bottom: Math.max(...boxes.map(({ bottom }) => bottom)),
        left: Math.min(...boxes.map(({ left }) => left)),
        right: Math.max(...boxes.map(({ right }) => right)),
        top: Math.min(...boxes.map(({ top }) => top)),
      };
};

/** Where a chart too large to be read whole starts (a phone, many of them). */
const startOf = (drawing: ChartDrawing): Pick<PictureView, "home" | "near"> => {
  const near = reachOf(drawing, HOME_SLOTS);
  if (drawing.mode === "pedigree" || !near) {
    return { home: reachOf(drawing, ROOT_SOSA), near };
  }
  // The whole ring of the parents, so that the root is in its middle.
  const reach = Math.max(-near.left, -near.top, near.right, near.bottom);
  return { home: { bottom: reach, left: -reach, right: reach, top: -reach } };
};

const sosaOf = (
  keys: ReadonlyMap<number, string>,
  key: string
): number | null => {
  for (const [sosa, other] of keys) {
    if (other === key) {
      return sosa;
    }
  }
  return null;
};

export const chartPicture = (
  drawing: ChartDrawing,
  rootId: string,
  editing: boolean,
  { description, title }: Pick<ChartLabels, "description" | "title">,
  /** What a slot says beyond its person. */
  noteOf: (sosa: number) => string | null,
  homeLabel: string,
  options: ReactNode
): TreePicture => {
  const { bounds, keys, lines, mode, parts, under, ways } = drawing;
  const smallest = Math.min(1, ...parts.map(({ scale }) => scale));
  const exists = (sosa: number): boolean => keys.has(sosa);
  const itemMove: PictureView["itemMove"] = (event, from) => {
    const move = FAN_MOVES[event.key];
    const sosa = sosaOf(keys, from);
    return event.ctrlKey || event.metaKey || !move || sosa === null
      ? undefined
      : keys.get(moveSlot(sosa, move, exists));
  };
  return {
    editing,
    kind: mode,
    lines,
    noteOf: (key) => {
      const sosa = sosaOf(keys, key);
      return sosa === null ? null : noteOf(sosa);
    },
    options,
    parts,
    rootId,
    // From whoever is pointed at down to the person of the tree.
    trail: (key) => {
      const trail = new Set<string>();
      let sosa = sosaOf(keys, key) ?? ROOT_SOSA;
      while (sosa > ROOT_SOSA) {
        for (const id of ways.get(sosa) ?? []) {
          trail.add(id);
        }
        sosa = childSlot(sosa);
      }
      return trail;
    },
    under,
    view: {
      bounds,
      description,
      fitMaxZoom: 1,
      ...startOf(drawing),
      homeLabel,
      itemMove: mode === "fan" ? itemMove : undefined,
      label: title,
      maxZoom:
        mode === "fan"
          ? Math.max(CLOSE_FAN, COMFORTABLE / (LETTERS * smallest))
          : closestZoom(smallest),
      minZoom: MIN_ZOOM,
      opening: OPENING,
    },
  };
};
