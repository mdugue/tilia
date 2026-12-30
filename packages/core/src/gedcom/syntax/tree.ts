import type { GedcomNode } from "./types.ts";

type ChildInput = GedcomNode | undefined | null | false;

const keepNodes = (children: readonly ChildInput[]): GedcomNode[] => {
  const kept: GedcomNode[] = [];
  for (const child of children) {
    if (child) {
      kept.push(child);
    }
  }
  return kept;
};

export const findChild = (
  parent: GedcomNode,
  tag: string
): GedcomNode | undefined => parent.children.find((child) => child.tag === tag);

export const findChildren = (parent: GedcomNode, tag: string): GedcomNode[] =>
  parent.children.filter((child) => child.tag === tag);

/** Value of the first child with that tag. */
export const childValue = (
  parent: GedcomNode,
  tag: string
): string | undefined => findChild(parent, tag)?.value;

/** Nested lookup, e.g. `pathValue(head, "GEDC", "VERS")`. */
export const pathValue = (
  root: GedcomNode,
  ...tags: string[]
): string | undefined => {
  let current: GedcomNode | undefined = root;
  for (const tag of tags) {
    if (!current) {
      return undefined;
    }
    current = findChild(current, tag);
  }
  return current?.value;
};

/** Builder for a value node; drops falsy children and an empty value. */
export const node = (
  tag: string,
  value?: string,
  children: readonly ChildInput[] = []
): GedcomNode => {
  const built: GedcomNode = { children: keepNodes(children), tag };
  if (value !== undefined && value !== "") {
    built.value = value;
  }
  return built;
};

/** GEDCOM 7: a pointer to nothing, as for a person known only by name. */
export const VOID_POINTER = "@VOID@";

/** Builder for a pointer node; drops falsy children. */
export const pointerNode = (
  tag: string,
  pointer: string,
  children: readonly ChildInput[] = []
): GedcomNode => ({ children: keepNodes(children), pointer, tag });
