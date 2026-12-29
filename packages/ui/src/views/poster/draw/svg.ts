import type { Mark, MarkOf } from "./marks";

/*
 * A drawing as SVG: its marks as elements, for the text of a file and for a
 * page the browser draws or prints (`mark-art.tsx`). What a mark says on
 * itself and SVG says elsewhere (the outline it is cut to, the path a text is
 * set on) becomes an element of its own here, with an id.
 */

type Value = string | number;

export interface SvgNode {
  tag: string;
  /** By the names React has for them. */
  attrs: Readonly<Record<string, Value>>;
  /** What SVG takes only as a style. */
  style: Readonly<Record<string, Value>>;
  children: readonly (SvgNode | string)[];
}

const STYLES: ReadonlySet<string> = new Set([
  "fontFeatureSettings",
  "fontVariantCaps",
  "fontVariantNumeric",
]);

/** For the painter only: the page asks its list what a press lands on. */
const isForPainter = (name: string): boolean =>
  name === "pointerEvents" || name === "along";

const node = (
  tag: string,
  props: object,
  children: SvgNode["children"] = []
): SvgNode => {
  const attrs: Record<string, Value> = {};
  const style: Record<string, Value> = {};
  for (const [name, value] of Object.entries<unknown>({ ...props })) {
    // What is neither a word nor a number is another mark (`clip`) or `pick`.
    const said = typeof value === "string" || typeof value === "number";
    if (said && !isForPainter(name)) {
      (STYLES.has(name) ? style : attrs)[name] = value;
    }
  }
  return { attrs, children, style, tag };
};

/** `mark` as SVG. `prefix` keeps its ids apart from others on a page. */
export const svgOf = (mark: Mark, prefix: string): SvgNode => {
  /** The outlines marks are cut to, each written once. */
  const cuts = new Map<Mark, string>();
  let count = 0;
  const nextId = (): string => {
    count += 1;
    return `${prefix}${count}`;
  };
  const elementOf = (each: Mark): SvgNode =>
    node(each.tag, each.props, each.children.map(written));
  const setAlong = (text: MarkOf<"text">, along: string): SvgNode => {
    const id = nextId();
    const { attrs, children, style, tag } = elementOf(text);
    const path = { href: `#${id}`, startOffset: "50%" };
    return node("g", {}, [
      node("path", { d: along, fill: "none", id }),
      { attrs, children: [node("textPath", path, children)], style, tag },
    ]);
  };
  const cutTo = (each: Mark, clip: Mark): SvgNode => {
    const known = cuts.get(clip);
    const id = known ?? nextId();
    cuts.set(clip, id);
    const element = elementOf(each);
    const cut = {
      ...element,
      attrs: { ...element.attrs, clipPath: `url(#${id})` },
    };
    return known === undefined
      ? node("g", {}, [node("clipPath", { id }, [elementOf(clip)]), cut])
      : cut;
  };
  const written = (each: Mark | string): SvgNode | string => {
    if (typeof each === "string") {
      return each;
    }
    if (each.tag === "text" && each.props.along !== undefined) {
      return setAlong(each, each.props.along);
    }
    return "clip" in each.props && each.props.clip
      ? cutTo(each, each.props.clip)
      : elementOf(each);
  };
  return node("g", {}, [written(mark)]);
};

const ESCAPES: Readonly<Record<string, string>> = {
  '"': "&quot;",
  "&": "&amp;",
  "'": "&apos;",
  "<": "&lt;",
  ">": "&gt;",
};
const SPECIAL = /["&'<>]/gu;

/** Signs no XML file may hold, not even escaped; pasted from a PDF, a name can bring one along. */
const FORBIDDEN =
  // oxlint-disable-next-line no-control-regex -- these characters are the point
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/gu;

export const escaped = (text: string): string =>
  text
    .replaceAll(FORBIDDEN, "")
    .replaceAll(SPECIAL, (sign) => ESCAPES[sign] ?? sign);

/** The attributes SVG writes with a capital, as React does. */
const CAPITALS: ReadonlySet<string> = new Set([
  "preserveAspectRatio",
  "startOffset",
]);
const CAPITAL = /[A-Z]/gu;
const dashed = (name: string): string =>
  CAPITALS.has(name)
    ? name
    : name.replaceAll(CAPITAL, (letter) => `-${letter.toLowerCase()}`);

const textInto = (each: SvgNode | string, into: string[]): void => {
  if (typeof each === "string") {
    into.push(escaped(each));
    return;
  }
  into.push(`<${each.tag}`);
  for (const [name, value] of Object.entries(each.attrs)) {
    into.push(` ${dashed(name)}="${escaped(String(value))}"`);
  }
  const style = Object.entries(each.style)
    .map(([name, value]) => `${dashed(name)}:${value}`)
    .join(";");
  if (style) {
    into.push(` style="${escaped(style)}"`);
  }
  if (each.children.length === 0) {
    into.push("/>");
    return;
  }
  into.push(">");
  for (const child of each.children) {
    textInto(child, into);
  }
  into.push(`</${each.tag}>`);
};

/** A drawing as the text of an SVG file, without the `svg` element around it. */
export const svgText = (mark: Mark): string => {
  const parts: string[] = [];
  textInto(svgOf(mark, "u"), parts);
  return parts.join("");
};
