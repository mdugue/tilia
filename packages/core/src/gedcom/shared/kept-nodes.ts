import type { GedcomExtensionNode } from "../../schema";

/**
 * Kept structures (`extensions`) that Urahn neither reads nor shows: the
 * import summary counts them and "Prüfung" can remove them. A node marked
 * `read` is shown in Urahn and kept only to be written back as it was; a
 * `shell` stands for a structure read into fields and only its children
 * may be unshown.
 */

/** Adds each unshown structure once by its tag, without what is under it. */
export const countKept = (
  nodes: readonly GedcomExtensionNode[],
  counts: Record<string, number>
): void => {
  for (const node of nodes) {
    if (node.shell) {
      countKept(node.children ?? [], counts);
    } else if (!node.read) {
      counts[node.tag] = (counts[node.tag] ?? 0) + 1;
    }
  }
};

/** Whether any of the nodes holds an unshown structure. */
export const holdsKept = (nodes: readonly GedcomExtensionNode[]): boolean =>
  nodes.some((node) =>
    node.shell ? holdsKept(node.children ?? []) : !node.read
  );

/** The nodes without what is unshown; null when nothing is left. */
export const withoutKept = (
  nodes: readonly GedcomExtensionNode[]
): GedcomExtensionNode[] | null => {
  const left: GedcomExtensionNode[] = [];
  for (const node of nodes) {
    if (node.shell) {
      const children = withoutKept(node.children ?? []);
      if (children) {
        left.push({ ...node, children });
      }
    } else if (node.read) {
      left.push(node);
    }
  }
  return left.length === 0 ? null : left;
};
