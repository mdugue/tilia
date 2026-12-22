// Two habits every control keeps, checked in the source because a browser
// would only show a break on the one page it is on:
// - the cursor comes from one rule in styles.css, never from a class;
// - an icon alone is an `IconButton`, which names itself in a tooltip.
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.join(import.meta.dir, "../..");

const sources = readdirSync(ROOT, { encoding: "utf-8", recursive: true })
  .filter((file) => file.endsWith(".tsx") && !file.includes("__tests__"))
  .map((file) => ({
    file,
    text: readFileSync(path.join(ROOT, file), "utf-8"),
  }));

/** The end of an opening tag that starts before `from`: its own `>`. */
const tagEnd = (text: string, from: number): number => {
  let depth = 0;
  for (let at = from; at < text.length; at += 1) {
    const char = text[at];
    if (char === "{") {
      depth += 1;
    } else if (char === "}") {
      depth -= 1;
    } else if (char === ">" && depth === 0) {
      return at;
    }
  }
  return text.length;
};

const BUTTON = /<(?<tag>Button|CommandButton)\b/gu;
const ICON = /<\w*Icon\b[^>]*\/>/gu;
const COMMENT = /\{\/\*.*?\*\/\}/gsu;

interface LabelledButton {
  at: string;
  /** What stands in it, each icon as `§`. */
  content: string;
}

/** Every ui-sdk button with an `aria-label` and what it holds. */
const labelledButtons: LabelledButton[] = sources.flatMap(({ file, text }) =>
  [...text.matchAll(BUTTON)].flatMap((match) => {
    const tag = match.groups?.tag ?? "";
    const open = tagEnd(text, match.index + match[0].length);
    const attributes = text.slice(match.index, open);
    if (attributes.endsWith("/") || !attributes.includes("aria-label")) {
      return [];
    }
    const content = text
      .slice(open + 1, text.indexOf(`</${tag}>`, open))
      .replaceAll(COMMENT, "")
      .replaceAll(ICON, "§")
      .trim();
    const line = text.slice(0, match.index).split("\n").length;
    return [{ at: `${file}:${line}`, content }];
  })
);

describe("controls", () => {
  test("no component sets the cursor of what is pressed", () => {
    const own = sources
      .filter(({ text }) => /\bcursor-(?:pointer|default)\b/u.test(text))
      .map(({ file }) => file);
    expect(own).toEqual([]);
  });

  test("a button that is only an icon is an IconButton", () => {
    const bare = labelledButtons
      .filter(({ content }) => content === "§")
      .map(({ at }) => at);
    expect(bare).toEqual([]);
  });

  // ui-sdk makes a named button whose only element is an icon a square, and
  // bare text is no element: the words would run out of it.
  test("words beside an icon in a named button stand in an element", () => {
    const squeezed = labelledButtons
      .filter(({ content }) => content.includes("§") && content !== "§")
      .filter(({ content }) => !content.includes("<"))
      .map(({ at }) => at);
    expect(squeezed).toEqual([]);
  });
});
