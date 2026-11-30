/* Small helpers for hand-written SVG markup. */

const ESCAPES: Record<string, string> = {
  '"': "&quot;",
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
};

const SPECIAL = /[&<>"]/gu;

export const escapeXml = (text: string): string =>
  text.replaceAll(SPECIAL, (char) => ESCAPES[char] ?? char);

/** A complete SVG document; the title makes every file's content unique. */
export const svgDocument = (
  width: number,
  height: number,
  title: string,
  body: string
): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"><title>${escapeXml(title)}</title>${body}</svg>`;

const SLUG_STRIP = /[^a-z0-9]+/gu;
const DIACRITICS = /\p{M}/gu;
const MAX_SLUG = 48;

/** ASCII file-name part: "Johann Müller" → "johann-muller". */
export const slugOf = (text: string): string =>
  text
    .normalize("NFD")
    .replaceAll(DIACRITICS, "")
    .toLowerCase()
    .replaceAll("ß", "ss")
    .replaceAll(SLUG_STRIP, "-")
    .replaceAll(/^-|-$/gu, "")
    .slice(0, MAX_SLUG);

/** Breaks text into lines of at most `width` characters at word bounds. */
export const wrapText = (text: string, width: number): string[] => {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/u)) {
    if (line !== "" && line.length + word.length + 1 > width) {
      lines.push(line);
      line = word;
    } else {
      line = line === "" ? word : `${line} ${word}`;
    }
  }
  if (line !== "") {
    lines.push(line);
  }
  return lines;
};
