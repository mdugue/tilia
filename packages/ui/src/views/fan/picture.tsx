import type { CanvasRect } from "@ui-sdk/core";
import type { ReactNode } from "react";

import { closestZoom, OPENING } from "../family/person-size";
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
import type { AhnentafelSlots, Bounds, PedigreeLayout } from "./layout/types";
import type { ChartMode } from "./reach";
import type { ChartLabels, FanScene, SlotLabel } from "./scene/types";

/*
 * The ancestors as a picture (ADR 021): their boxes in columns with the lines
 * between them, or bent round the person in the middle.
 */

/** The root and the parents' slots: where a chart too large to read starts. */
const HOME_SLOTS = 3;
const MIN_ZOOM = 0.05;
/** A fan has smaller letters than a box: it can be looked at more closely. */
const CLOSE_FAN = 2;
/** The smallest slots grow until their letters are this high. */
const COMFORTABLE = 10;

const KEY_MOVES: Record<ChartMode, Record<string, SlotMove>> = {
  fan: {
    ArrowDown: "child",
    ArrowLeft: "previous",
    ArrowRight: "next",
    ArrowUp: "parent",
  },
  pedigree: {
    ArrowDown: "next",
    ArrowLeft: "child",
    ArrowRight: "parent",
    ArrowUp: "previous",
  },
};

/** The parts and lines of a chart, before the page's words are added. */
export interface ChartDrawing {
  mode: ChartMode;
  bounds: CanvasRect;
  parts: Part[];
  lines: TreeLine[];
  under?: ReactNode;
  /** The key of each slot that is drawn, by its number. */
  keys: ReadonlyMap<number, string>;
}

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
      keys.set(sosa, time === 1 ? key : `${key}#${time}`);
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

/** The ancestors in columns. */
export const pedigreeDrawing = (
  layout: PedigreeLayout,
  slots: AhnentafelSlots,
  labels: ChartLabels,
  /** What stands in the place of a missing parent; `null` to leave it out. */
  placeOf: ((key: string, childId: string, label: string) => ReactNode) | null
): ChartDrawing => {
  const boxes = layout.boxes.filter(
    (box) => box.personId !== null || placeOf !== null
  );
  const keys = slotKeys(
    slots,
    boxes.map(({ sosa }) => sosa)
  );
  const scales = new Map<number, number>();
  const parts: Part[] = [];
  for (const box of boxes) {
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
    scales.set(sosa, scale);
    if (personId !== null && label) {
      parts.push({
        ...placed,
        ...personOf(sosa, personId, label),
        number: sosa,
        repeated: implex
          ? {
              badge: implex.primary ? `${implex.occurrences}×` : null,
              group: implex.group,
            }
          : undefined,
      });
    } else if (childId !== null) {
      parts.push({
        ...placed,
        kind: "other",
        view: placeOf?.(key, childId, labels.addParent(childId)),
      });
    }
  }
  const lines = layout.links.flatMap(({ points, toSosa }): TreeLine[] => {
    const from = keys.get(childSlot(toSosa));
    const to = keys.get(toSosa);
    return from && to
      ? [
          {
            from,
            id: `${from}>${to}`,
            pending: (slots[toSosa] ?? null) === null,
            points,
            scale: scales.get(toSosa),
            to,
          },
        ]
      : [];
  });
  return {
    bounds: boundsAround(layout.bounds),
    keys,
    lines,
    mode: "pedigree",
    parts,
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
  };
};

/**
 * The root person and their parents: a chart too large to be read whole (a
 * phone, many generations) starts there.
 */
const homeOf = ({
  keys,
  mode,
  parts,
}: ChartDrawing): CanvasRect | undefined => {
  const near = new Set<string>();
  for (let sosa = ROOT_SOSA; sosa <= HOME_SLOTS; sosa += 1) {
    near.add(keys.get(sosa) ?? "");
  }
  const boxes = parts.filter(({ key }) => near.has(key)).map(rectOf);
  if (boxes.length === 0) {
    return undefined;
  }
  const home = {
    bottom: Math.max(...boxes.map(({ bottom }) => bottom)),
    left: Math.min(...boxes.map(({ left }) => left)),
    right: Math.max(...boxes.map(({ right }) => right)),
    top: Math.min(...boxes.map(({ top }) => top)),
  };
  if (mode === "pedigree") {
    return home;
  }
  // The whole ring of the parents, so that the root is in its middle.
  const reach = Math.max(-home.left, -home.top, home.right, home.bottom);
  return { bottom: reach, left: -reach, right: reach, top: -reach };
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
  const { bounds, keys, lines, mode, parts, under } = drawing;
  const smallest = Math.min(1, ...parts.map(({ scale }) => scale));
  const exists = (sosa: number): boolean => keys.has(sosa);
  // The arrow keys go by generation, not to the nearest slot on screen.
  const itemMove: PictureView["itemMove"] = (event, from) => {
    const move = KEY_MOVES[mode][event.key];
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
        const child = childSlot(sosa);
        trail.add(`${keys.get(child)}>${keys.get(sosa)}`);
        sosa = child;
      }
      return trail;
    },
    under,
    view: {
      bounds,
      description,
      fitMaxZoom: 1,
      home: homeOf(drawing),
      homeLabel,
      itemMove,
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
