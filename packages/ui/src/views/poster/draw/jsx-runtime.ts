import type { Mark, MarkProps, MarkTag } from "./marks";

/*
 * The drawings of a poster are written in JSX, but they are no React: a file
 * that begins with `@jsxImportSource ./draw` gets these functions, which
 * make marks (`marks.ts`). A component is a plain function, called on
 * the spot: it has no hooks, no context and no keys, so a drawing is the
 * same wherever it is made, on the page or in the worker.
 */

type Child =
  | Mark
  | string
  | number
  | boolean
  | null
  | undefined
  | readonly Child[];

type Drawn = Mark | null;

// oxlint-disable-next-line typescript/no-namespace -- TypeScript looks the elements up in a namespace of this name
export declare namespace JSX {
  type Element = Drawn;
  type IntrinsicElements = {
    [Tag in MarkTag]: MarkProps[Tag] & { children?: Child };
  };
  interface ElementChildrenAttribute {
    children: unknown;
  }
}

const childrenInto = (child: Child, into: (Mark | string)[]): void => {
  if (typeof child === "string" || typeof child === "number") {
    // Words beside each other are one text, as they are on a page.
    const last = into.at(-1);
    if (typeof last === "string") {
      into[into.length - 1] = `${last}${child}`;
    } else if (child !== "") {
      into.push(String(child));
    }
  } else if (Array.isArray(child)) {
    for (const each of child as readonly Child[]) {
      childrenInto(each, into);
    }
  } else if (child && typeof child === "object") {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- what is neither text nor a list is a mark; `isArray` does not tell for a read-only list
    into.push(child as Mark);
  }
};

type Props = Record<string, unknown> & { children?: Child };

export const jsx = (
  type: MarkTag | ((props: Props) => Drawn),
  { children, ...props }: Props
): Drawn => {
  if (typeof type === "function") {
    return type({ ...props, children });
  }
  const inside: (Mark | string)[] = [];
  childrenInto(children, inside);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- TypeScript has held the props against `IntrinsicElements`
  return { children: inside, props, tag: type } as unknown as Mark;
};

export const jsxs = jsx;

/** Marks side by side are a group that says nothing. */
export const Fragment = ({ children }: Props): Drawn => jsx("g", { children });
