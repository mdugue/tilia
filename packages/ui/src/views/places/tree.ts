import { normalizeName } from "@urahn/core";
import type { LifeEvent, Place, PlaceType, TreeSnapshot } from "@urahn/core";

import { searchWords } from "../../lib/search";

export interface PlaceNode {
  id: string;
  name: string;
  type: PlaceType;
  /** Events recorded at exactly this place. */
  ownEvents: number;
  /** Own events plus those of all places below. */
  totalEvents: number;
  children: PlaceNode[];
}

export interface PlaceTree {
  roots: PlaceNode[];
  byId: ReadonlyMap<string, PlaceNode>;
}

const byName = (collator: Intl.Collator) => (a: PlaceNode, b: PlaceNode) =>
  collator.compare(a.name, b.name);

/** The ids of a place tree, depth first: the order the register shows. */
export const placeOrder = (
  nodes: readonly PlaceNode[],
  out: string[] = []
): string[] => {
  for (const node of nodes) {
    out.push(node.id);
    placeOrder(node.children, out);
  }
  return out;
};

/**
 * Nests all places under their parents with event counts rolled up. A place
 * whose parent is missing becomes a root; cycles are cut at the first repeat.
 */
export const buildPlaceTree = (
  snapshot: TreeSnapshot,
  locale = "de"
): PlaceTree => {
  const collator = new Intl.Collator(locale, {
    numeric: true,
    sensitivity: "base",
  });
  const byId = new Map<string, PlaceNode>();
  const build = (place: Place): PlaceNode => {
    const node: PlaceNode = {
      children: [],
      id: place.id,
      name: place.name,
      ownEvents: snapshot.eventsByPlace.get(place.id)?.length ?? 0,
      totalEvents: 0,
      type: place.type,
    };
    byId.set(place.id, node);
    for (const child of snapshot.placeChildren.get(place.id) ?? []) {
      if (!byId.has(child.id)) {
        node.children.push(build(child));
      }
    }
    node.children.sort(byName(collator));
    node.totalEvents = node.children.reduce(
      (sum, child) => sum + child.totalEvents,
      node.ownEvents
    );
    return node;
  };

  const roots: PlaceNode[] = [];
  for (const place of snapshot.places.values()) {
    const isRoot = !(place.parentId && snapshot.places.has(place.parentId));
    if (isRoot && !byId.has(place.id)) {
      roots.push(build(place));
    }
  }
  // Whatever is left sits in a parent cycle: surface it instead of hiding it.
  for (const place of snapshot.places.values()) {
    if (!byId.has(place.id)) {
      roots.push(build(place));
    }
  }
  return { byId, roots: roots.toSorted(byName(collator)) };
};

/** The place itself and everything below it. Cycle-safe. */
export const placeWithDescendants = (
  snapshot: TreeSnapshot,
  placeId: string
): Set<string> => {
  const result = new Set<string>();
  const queue = [placeId];
  for (let next = queue.pop(); next !== undefined; next = queue.pop()) {
    if (!result.has(next)) {
      result.add(next);
      for (const child of snapshot.placeChildren.get(next) ?? []) {
        queue.push(child.id);
      }
    }
  }
  return result;
};

/** Ids of all ancestors, nearest first. Cycle-safe. */
export const placeAncestors = (
  snapshot: TreeSnapshot,
  placeId: string
): string[] => {
  const result: string[] = [];
  const seen = new Set([placeId]);
  let parentId = snapshot.places.get(placeId)?.parentId ?? null;
  while (parentId && !seen.has(parentId) && snapshot.places.has(parentId)) {
    result.push(parentId);
    seen.add(parentId);
    parentId = snapshot.places.get(parentId)?.parentId ?? null;
  }
  return result;
};

const searchTextOf = (snapshot: TreeSnapshot, node: PlaceNode): string =>
  normalizeName(
    [
      node.name,
      ...(snapshot.placeNamesByPlace.get(node.id) ?? []).map(
        (entry) => entry.name
      ),
    ].join(" ")
  );

export interface PlaceSearchResult {
  roots: PlaceNode[];
  /** Branches to open so that every match is visible. */
  expanded: string[];
  matchCount: number;
}

/**
 * Prunes the tree to places whose current or historical name contains every
 * word of the query. Ancestors of a match stay, and a match keeps its whole
 * subtree (collapsed unless something below matches too).
 */
export const searchPlaceTree = (
  snapshot: TreeSnapshot,
  roots: readonly PlaceNode[],
  query: string
): PlaceSearchResult => {
  const tokens = searchWords(query);
  if (tokens.length === 0) {
    return { expanded: [], matchCount: 0, roots: [...roots] };
  }
  const expanded: string[] = [];
  let matchCount = 0;
  const prune = (node: PlaceNode): PlaceNode | null => {
    const text = searchTextOf(snapshot, node);
    const isMatch = tokens.every((token) => text.includes(token));
    if (isMatch) {
      matchCount += 1;
    }
    const children: PlaceNode[] = [];
    for (const child of node.children) {
      const kept = prune(child);
      if (kept) {
        children.push(kept);
      }
    }
    if (children.length > 0) {
      expanded.push(node.id);
    }
    if (isMatch) {
      return node;
    }
    return children.length > 0 ? { ...node, children } : null;
  };
  const kept: PlaceNode[] = [];
  for (const root of roots) {
    const pruned = prune(root);
    if (pruned) {
      kept.push(pruned);
    }
  }
  return { expanded, matchCount, roots: kept };
};

export interface PlaceEvent {
  event: LifeEvent;
  /** `true` when the event happened at a place below the selected one. */
  atSubPlace: boolean;
}

/** Events at a place and its sub-places, oldest first, undated last. */
export const eventsAtPlace = (
  snapshot: TreeSnapshot,
  placeId: string
): PlaceEvent[] => {
  const result: PlaceEvent[] = [];
  for (const id of placeWithDescendants(snapshot, placeId)) {
    for (const event of snapshot.eventsByPlace.get(id) ?? []) {
      result.push({ atSubPlace: id !== placeId, event });
    }
  }
  return result.toSorted(
    (a, b) =>
      (a.event.dateSortMin ?? Number.MAX_SAFE_INTEGER) -
      (b.event.dateSortMin ?? Number.MAX_SAFE_INTEGER)
  );
};

const COORDINATE_LIMIT = { lat: 90, lng: 180 } as const;
const DECIMAL = /^[+-]?\d+(?:[.,]\d+)?$/u;

export type CoordinateResult =
  | { ok: true; value: number | null }
  | { ok: false };

/** Reads "51,03" or "-13.58"; empty means "not recorded". */
export const parseCoordinate = (
  text: string,
  axis: "lat" | "lng"
): CoordinateResult => {
  const trimmed = text.trim();
  if (trimmed === "") {
    return { ok: true, value: null };
  }
  if (!DECIMAL.test(trimmed)) {
    return { ok: false };
  }
  const value = Number(trimmed.replace(",", "."));
  return Math.abs(value) <= COORDINATE_LIMIT[axis]
    ? { ok: true, value }
    : { ok: false };
};

const OSM_ZOOM = 12;

export const openStreetMapUrl = (lat: number, lng: number): string =>
  `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=${OSM_ZOOM}/${lat}/${lng}`;

export const govUrl = (govId: string): string =>
  `https://gov.genealogy.net/item/show/${encodeURIComponent(govId.trim())}`;
