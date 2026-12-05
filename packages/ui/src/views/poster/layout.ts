import { birthOf, parentsOf } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

/**
 * Lays a family tree out for a poster, in millimetres at scale 1. Three
 * scopes: the ancestors of a person (the person at the bottom, parents
 * above), the descendants of a person (each with their partners in the same
 * box, children below), or everyone: the descendants of every person who
 * has no parents in the tree, side by side. A tidy layout: every leaf takes
 * the next free column and a box stands centred over the boxes it leads to.
 */
export type PosterScope = "ancestors" | "descendants" | "all";

export const BOX_WIDTH = 48;
const BASE_HEIGHT = 17;
const PARTNER_HEIGHT = 8;
const GAP_X = 6;
const GAP_Y = 16;
const MAX_ALL_DEPTH = 40;

export interface PosterBox {
  key: string;
  personId: string;
  /** Partners shown in the same box (descendant trees). */
  partners: readonly string[];
  x: number;
  y: number;
  height: number;
  generation: number;
}

export interface PosterLayout {
  boxes: PosterBox[];
  /** Connector polylines, in mm. */
  lines: [number, number][][];
  width: number;
  height: number;
  /** Persons drawn, partners included, each counted once. */
  shown: number;
}

interface TreeNode {
  personId: string;
  partners: string[];
  children: TreeNode[];
}

const byBirth = (snapshot: TreeSnapshot) => (a: string, b: string) =>
  (birthOf(snapshot, a)?.dateSortMin ?? Number.MAX_SAFE_INTEGER) -
  (birthOf(snapshot, b)?.dateSortMin ?? Number.MAX_SAFE_INTEGER);

const partnersAndChildren = (snapshot: TreeSnapshot, personId: string) => {
  const partners: string[] = [];
  const children: string[] = [];
  for (const familyId of snapshot.familiesByPartner.get(personId) ?? []) {
    for (const partner of snapshot.partnersByFamily.get(familyId) ?? []) {
      if (
        partner.personId !== personId &&
        !partners.includes(partner.personId)
      ) {
        partners.push(partner.personId);
      }
    }
    for (const child of snapshot.childrenByFamily.get(familyId) ?? []) {
      if (!children.includes(child.childId)) {
        children.push(child.childId);
      }
    }
  }
  return { children: children.toSorted(byBirth(snapshot)), partners };
};

const descendantTree = (
  snapshot: TreeSnapshot,
  personId: string,
  depth: number,
  seen: Set<string>
): TreeNode => {
  seen.add(personId);
  const { partners, children } = partnersAndChildren(snapshot, personId);
  for (const partner of partners) {
    seen.add(partner);
  }
  const node: TreeNode = { children: [], partners, personId };
  if (depth <= 1) {
    return node;
  }
  for (const childId of children) {
    // A person met twice (cousins who married) is drawn once.
    if (!seen.has(childId)) {
      node.children.push(descendantTree(snapshot, childId, depth - 1, seen));
    }
  }
  return node;
};

const ancestorTree = (
  snapshot: TreeSnapshot,
  personId: string,
  depth: number,
  seen: Set<string>
): TreeNode => {
  seen.add(personId);
  const node: TreeNode = { children: [], partners: [], personId };
  if (depth <= 1) {
    return node;
  }
  const parents = parentsOf(snapshot, personId)
    .filter(
      (parent) =>
        parent.relation === "biological" || parent.relation === "unknown"
    )
    .toSorted((a, b) => {
      const sexA = snapshot.persons.get(a.parentId)?.sex === "F" ? 1 : 0;
      const sexB = snapshot.persons.get(b.parentId)?.sex === "F" ? 1 : 0;
      return sexA - sexB;
    });
  for (const parent of parents.slice(0, 2)) {
    if (!seen.has(parent.parentId)) {
      node.children.push(
        ancestorTree(snapshot, parent.parentId, depth - 1, seen)
      );
    }
  }
  return node;
};

/**
 * Everyone: the descendants of each person without parents in the tree. A
 * person who married into a line is drawn as a partner there, so roots that
 * are partners of an earlier root are left out.
 */
const everyoneTrees = (snapshot: TreeSnapshot): TreeNode[] => {
  const seen = new Set<string>();
  const roots = [...snapshot.persons.keys()]
    .filter((id) => parentsOf(snapshot, id).length === 0)
    .toSorted(byBirth(snapshot));
  const trees: TreeNode[] = [];
  for (const rootId of roots) {
    if (!seen.has(rootId)) {
      trees.push(descendantTree(snapshot, rootId, MAX_ALL_DEPTH, seen));
    }
  }
  // Whoever is still missing (a loop, a lone person) gets a box of their own.
  for (const id of snapshot.persons.keys()) {
    if (!seen.has(id)) {
      trees.push(descendantTree(snapshot, id, MAX_ALL_DEPTH, seen));
    }
  }
  return trees.filter(
    (tree) => tree.children.length > 0 || tree.partners.length > 0
  );
};

const heightOf = (node: TreeNode): number =>
  BASE_HEIGHT + PARTNER_HEIGHT * node.partners.length;

interface Placed {
  node: TreeNode;
  column: number;
  depth: number;
  children: Placed[];
}

const place = (
  node: TreeNode,
  depth: number,
  next: { column: number }
): Placed => {
  const children = node.children.map((child) => place(child, depth + 1, next));
  const [first] = children;
  const last = children.at(-1);
  if (!(first && last)) {
    const { column } = next;
    next.column += 1;
    return { children, column, depth, node };
  }
  return { children, column: (first.column + last.column) / 2, depth, node };
};

const walk = (placed: Placed, visit: (item: Placed) => void): void => {
  visit(placed);
  for (const child of placed.children) {
    walk(child, visit);
  }
};

/** Lays out the trees; `upward` puts deeper generations above (ancestors). */
const arrange = (trees: TreeNode[], upward: boolean): PosterLayout => {
  const next = { column: 0 };
  const placed: Placed[] = [];
  for (const tree of trees) {
    placed.push(place(tree, 0, next));
    // A little room between separate trees.
    next.column += 0.5;
  }
  const rowHeights: number[] = [];
  for (const root of placed) {
    walk(root, ({ node, depth }) => {
      rowHeights[depth] = Math.max(rowHeights[depth] ?? 0, heightOf(node));
    });
  }
  const depths = rowHeights.map((_, depth) => depth);
  const top: number[] = [];
  let cursor = 0;
  for (const depth of upward ? depths.toReversed() : depths) {
    top[depth] = cursor;
    cursor += (rowHeights[depth] ?? 0) + GAP_Y;
  }
  const height = cursor - GAP_Y;
  const step = BOX_WIDTH + GAP_X;
  const boxes: PosterBox[] = [];
  const lines: [number, number][][] = [];
  const shown = new Set<string>();
  const boxOf = (item: Placed): PosterBox => {
    const boxHeight = heightOf(item.node);
    const rowTop = top[item.depth] ?? 0;
    // Ancestors stand on a common line, descendants hang from one.
    const y = upward
      ? rowTop + (rowHeights[item.depth] ?? 0) - boxHeight
      : rowTop;
    return {
      generation: item.depth,
      height: boxHeight,
      key: `${item.node.personId}:${item.depth}:${item.column}`,
      partners: item.node.partners,
      personId: item.node.personId,
      x: item.column * step,
      y,
    };
  };
  for (const root of placed) {
    walk(root, (item) => {
      const box = boxOf(item);
      boxes.push(box);
      shown.add(box.personId);
      for (const partner of box.partners) {
        shown.add(partner);
      }
      if (item.children.length === 0) {
        return;
      }
      const kids = item.children.map(boxOf);
      const centre = box.x + BOX_WIDTH / 2;
      if (upward) {
        const mid = (top[item.depth] ?? box.y) - GAP_Y / 2;
        lines.push([
          [centre, box.y],
          [centre, mid],
        ]);
        const xs = kids.map((kid) => kid.x + BOX_WIDTH / 2);
        lines.push([
          [Math.min(...xs, centre), mid],
          [Math.max(...xs, centre), mid],
        ]);
        for (const kid of kids) {
          lines.push([
            [kid.x + BOX_WIDTH / 2, mid],
            [kid.x + BOX_WIDTH / 2, kid.y + kid.height],
          ]);
        }
        return;
      }
      const bottom = box.y + box.height;
      const mid = (top[item.depth + 1] ?? bottom + GAP_Y) - GAP_Y / 2;
      lines.push([
        [centre, bottom],
        [centre, mid],
      ]);
      const xs = kids.map((kid) => kid.x + BOX_WIDTH / 2);
      lines.push([
        [Math.min(...xs, centre), mid],
        [Math.max(...xs, centre), mid],
      ]);
      for (const kid of kids) {
        lines.push([
          [kid.x + BOX_WIDTH / 2, mid],
          [kid.x + BOX_WIDTH / 2, kid.y],
        ]);
      }
    });
  }
  const width = Math.max(0, ...boxes.map((box) => box.x + BOX_WIDTH));
  return {
    boxes,
    height: Math.max(height, 0),
    lines,
    shown: shown.size,
    width,
  };
};

export const layoutPoster = (
  snapshot: TreeSnapshot,
  scope: PosterScope,
  rootId: string,
  generations: number
): PosterLayout => {
  if (scope === "all") {
    return arrange(everyoneTrees(snapshot), false);
  }
  if (scope === "ancestors") {
    return arrange(
      [ancestorTree(snapshot, rootId, generations, new Set())],
      true
    );
  }
  return arrange(
    [descendantTree(snapshot, rootId, generations, new Set())],
    false
  );
};
