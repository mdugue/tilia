import type { Kin, KinBox, KinUnion } from "./kin";
import { withoutLoops } from "./ranks";
import type { Link } from "./ranks";
import type { Pair } from "./standing";

/*
 * Boxes that stand side by side: partners who each have a family of their
 * own in the tree.
 */

export interface Group {
  /** Boxes from left to right; none for the parents no one knows of siblings. */
  boxes: string[];
  /** Who of them are partners. */
  pairs: Pair[];
}

/** One child of one union, as a line between two groups. */
export interface ChildLink {
  link: Link;
  union: number;
  childId: string;
  loose: boolean;
}

export interface Groups {
  groups: Group[];
  boxes: Map<string, KinBox>;
  unions: KinUnion[];
  links: ChildLink[];
}

/** Whether `to` is found below `from`, following children's groups. */
const leadsTo = (
  from: string,
  to: string,
  groupOf: (id: string) => string,
  childrenOf: ReadonlyMap<string, readonly string[]>
): boolean => {
  const goal = groupOf(to);
  const seen = new Set([groupOf(from)]);
  for (const at of seen) {
    for (const child of childrenOf.get(at) ?? []) {
      const next = groupOf(child);
      if (next === goal) {
        return true;
      }
      seen.add(next);
    }
  }
  return false;
};

/** Partners in a row: from one end of a chain of marriages to the other, who married often in the middle. */
const lined = (
  boxes: readonly string[],
  partners: ReadonlyMap<string, readonly string[]>
): string[] => {
  const ties = (id: string) => partners.get(id)?.length ?? 0;
  const [start] = boxes.toSorted((a, b) => ties(a) - ties(b));
  const row: string[] = [];
  const seen = new Set<string>();
  const stack = start ? [start] : [];
  for (let id = stack.pop(); id; id = stack.pop()) {
    if (!seen.has(id)) {
      seen.add(id);
      row.push(id);
      // The partner with the longest chain behind them comes last.
      stack.push(
        ...(partners.get(id) ?? []).toSorted((a, b) => ties(b) - ties(a))
      );
    }
  }
  return row;
};

const childrenByParent = (
  unions: readonly KinUnion[]
): Map<string, string[]> => {
  const childrenOf = new Map<string, string[]>();
  for (const { parents, children } of unions) {
    for (const parent of parents) {
      const list = childrenOf.get(parent) ?? [];
      list.push(...children.map(({ id }) => id));
      childrenOf.set(parent, list);
    }
  }
  return childrenOf;
};

/**
 * The unions as lines between groups. Each joins the pair it belongs to in
 * `groups`, and siblings without parents get an empty group above them.
 */
const linksOf = (unions: readonly KinUnion[], groups: Group[]): ChildLink[] => {
  const numberOf = new Map(
    groups.flatMap((group, index) => group.boxes.map((id) => [id, index]))
  );
  const links: ChildLink[] = [];
  for (const [index, { parents, children }] of unions.entries()) {
    const [parent, other] = parents;
    let upper = parent === undefined ? undefined : numberOf.get(parent);
    if (upper === undefined) {
      upper = groups.length;
      groups.push({ boxes: [], pairs: [] });
    }
    if (parent !== undefined && other !== undefined) {
      groups[upper]?.pairs.push({ first: parent, second: other, union: index });
    }
    for (const { id, loose } of children) {
      const lower = numberOf.get(id);
      if (lower !== undefined) {
        links.push({ childId: id, link: [upper, lower], loose, union: index });
      }
    }
  }
  return links;
};

/**
 * Puts partners with a family each side by side. Where that cannot be (one
 * is the other's descendant, or a chain of marriages leads from parent to
 * child), the younger one's box names the partner, who keeps their place.
 */
export const groupsOf = (kin: Kin): Groups => {
  const boxes = new Map(
    [...kin.boxes].map(([id, box]) => [
      id,
      { ...box, partners: [...box.partners] },
    ])
  );
  const unions = kin.unions.map((union) => ({ ...union }));
  const leader = new Map<string, string>();
  const groupOf = (id: string): string => {
    let at = id;
    for (let next = leader.get(at); next; next = leader.get(at)) {
      at = next;
    }
    return at;
  };
  const childrenOf = childrenByParent(unions);
  const partners = new Map<string, string[]>();
  for (const union of unions) {
    const [first, second] = union.parents;
    if (!(first && second)) {
      continue;
    }
    const a = groupOf(first);
    const b = groupOf(second);
    const below = leadsTo(first, second, groupOf, childrenOf);
    if (below || leadsTo(second, first, groupOf, childrenOf)) {
      const [older, younger] = below ? [first, second] : [second, first];
      boxes.get(younger)?.partners.push(older);
      union.parents = [younger];
      continue;
    }
    partners.set(first, [...(partners.get(first) ?? []), second]);
    partners.set(second, [...(partners.get(second) ?? []), first]);
    if (a !== b) {
      leader.set(b, a);
      childrenOf.set(a, [
        ...(childrenOf.get(a) ?? []),
        ...(childrenOf.get(b) ?? []),
      ]);
    }
  }
  const members = new Map<string, string[]>();
  for (const id of boxes.keys()) {
    const group = groupOf(id);
    members.set(group, [...(members.get(group) ?? []), id]);
  }
  const groups: Group[] = [...members.values()].map((ids) => ({
    boxes: lined(ids, partners),
    pairs: [],
  }));
  const links = linksOf(unions, groups);
  return { boxes, groups, links: withoutLoops(groups.length, links), unions };
};
