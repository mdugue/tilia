/*
 * Reads the SVG text React writes for a drawing back into a tree of plain
 * nodes: the worker that draws a large poster has no document to parse it.
 * It reads what the poster's drawings write (elements, attributes, text),
 * not every XML there is.
 */

export interface MarkupNode {
  tag: string;
  attrs: Readonly<Record<string, string>>;
  children: readonly (MarkupNode | string)[];
}

const ENTITIES: Readonly<Record<string, string>> = {
  amp: "&",
  apos: "'",
  gt: ">",
  lt: "<",
  quot: '"',
};
const ENTITY = /&(?:#x(?<hex>[\da-f]+)|#(?<dec>\d+)|(?<name>[a-z]+));/giu;
const HEX = 16;

/** `&amp;` and its like as the letters they stand for. */
export const unescaped = (text: string): string =>
  text.includes("&")
    ? text.replaceAll(ENTITY, (whole, hex, dec, name) => {
        if (typeof hex === "string") {
          return String.fromCodePoint(Number.parseInt(hex, HEX));
        }
        if (typeof dec === "string") {
          return String.fromCodePoint(Number(dec));
        }
        return typeof name === "string"
          ? (ENTITIES[name.toLowerCase()] ?? whole)
          : whole;
      })
    : text;

const ATTRIBUTE = /\s*(?<name>[^\s=/>]+)(?:="(?<value>[^"]*)")?/uy;
const COMMENT_END = "-->";

interface Open {
  tag: string;
  attrs: Record<string, string>;
  children: (MarkupNode | string)[];
}

/** The attributes of a tag that starts at `from`, and where the tag ends. */
const readAttributes = (
  source: string,
  from: number
): { attrs: Record<string, string>; end: number; closed: boolean } => {
  const attrs: Record<string, string> = {};
  let at = from;
  for (;;) {
    ATTRIBUTE.lastIndex = at;
    const found = ATTRIBUTE.exec(source);
    const name = found?.groups?.name;
    if (!(found && name)) {
      break;
    }
    attrs[name] = unescaped(found.groups?.value ?? "");
    at = ATTRIBUTE.lastIndex;
  }
  const end = source.indexOf(">", at);
  if (end === -1) {
    throw new Error("The drawing's text ends inside a tag.");
  }
  return { attrs, closed: source[end - 1] === "/", end: end + 1 };
};

const NAME_END = /[\s/>]/u;

/** The root element of `source`. */
export const parseMarkup = (source: string): MarkupNode => {
  const root: Open = { attrs: {}, children: [], tag: "" };
  const stack: Open[] = [root];
  let at = 0;
  while (at < source.length) {
    const parent = stack.at(-1) ?? root;
    const open = source.indexOf("<", at);
    const text = source.slice(at, open === -1 ? source.length : open);
    if (text) {
      parent.children.push(unescaped(text));
    }
    if (open === -1) {
      break;
    }
    if (source.startsWith("<!--", open)) {
      const end = source.indexOf(COMMENT_END, open);
      at = end === -1 ? source.length : end + COMMENT_END.length;
    } else if (source[open + 1] === "/") {
      stack.pop();
      at = source.indexOf(">", open) + 1;
    } else {
      const rest = source.slice(open + 1, open + 64);
      const nameEnd = rest.search(NAME_END);
      const tag = nameEnd === -1 ? rest : rest.slice(0, nameEnd);
      const { attrs, closed, end } = readAttributes(
        source,
        open + 1 + tag.length
      );
      const node: Open = { attrs, children: [], tag };
      parent.children.push(node);
      if (!closed) {
        stack.push(node);
      }
      at = end;
    }
  }
  const [first] = root.children;
  if (typeof first !== "object") {
    throw new TypeError("The drawing's text holds no element.");
  }
  return first;
};
