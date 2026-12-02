/**
 * Pages are built as strings. `html` escapes everything that is put into a
 * template, except markup that came out of `html` itself.
 */

export interface Markup {
  readonly markup: string;
}

export type Child =
  | Markup
  | string
  | number
  | null
  | undefined
  | false
  | readonly Child[];

const ESCAPES: Readonly<Record<string, string>> = {
  '"': "&quot;",
  "&": "&amp;",
  "'": "&#39;",
  "<": "&lt;",
  ">": "&gt;",
};
const UNSAFE = /[&<>"']/gu;

export const escapeHtml = (text: string): string =>
  text.replaceAll(UNSAFE, (character) => ESCAPES[character] ?? character);

const isMarkup = (child: Child): child is Markup =>
  typeof child === "object" && child !== null && "markup" in child;

const render = (child: Child): string => {
  if (child === null || child === undefined || child === false) {
    return "";
  }
  if (typeof child === "string") {
    return escapeHtml(child);
  }
  if (typeof child === "number") {
    return String(child);
  }
  if (isMarkup(child)) {
    return child.markup;
  }
  return child.map((item) => render(item)).join("");
};

export const html = (
  strings: TemplateStringsArray,
  ...children: readonly Child[]
): Markup => {
  let markup = "";
  for (const [index, part] of strings.entries()) {
    markup += part + render(children[index]);
  }
  return { markup };
};

/** Markup written by hand in this repository, never text from outside. */
export const trusted = (markup: string): Markup => ({ markup });
