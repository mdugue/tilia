/*
 * A minimal, valid single-page PDF with a few lines of text: catalogue,
 * page tree, page, Helvetica font and one content stream, followed by the
 * cross-reference table. Written by hand so that the demo can cover
 * non-image media without a PDF library.
 */

const LATIN1_MAX = 0xff;
const PAGE = { height: 842, width: 595 } as const;
const MARGIN = 56;
const TITLE_SIZE = 14;
const BODY_SIZE = 11;
const LEADING = 16;
const OFFSET_WIDTH = 10;

const encodeLatin1 = (text: string): Uint8Array => {
  const bytes = new Uint8Array(text.length);
  for (let index = 0; index < text.length; index += 1) {
    const code = text.codePointAt(index) ?? 0;
    bytes[index] = code > LATIN1_MAX ? ("?".codePointAt(0) ?? 0) : code;
  }
  return bytes;
};

const PDF_SPECIAL = /[\\()]/gu;

/** Characters outside Latin-1 cannot be shown by the standard font. */
const toLatin1 = (text: string): string => {
  let out = "";
  for (const char of text.replaceAll("–", "-")) {
    out += (char.codePointAt(0) ?? 0) > LATIN1_MAX ? "?" : char;
  }
  return out;
};

/** A PDF string literal in WinAnsi encoding. */
const literal = (text: string): string =>
  `(${toLatin1(text).replaceAll(PDF_SPECIAL, String.raw`\$&`)})`;

const contentOf = (title: string, lines: readonly string[]): string => {
  const top = PAGE.height - MARGIN;
  const body = lines.map((line) => `${literal(line)} Tj T*`).join("\n");
  return [
    "BT",
    `/F1 ${TITLE_SIZE} Tf`,
    `${MARGIN} ${top} Td`,
    `${literal(title)} Tj`,
    `/F1 ${BODY_SIZE} Tf`,
    `${LEADING} TL`,
    `0 -${LEADING * 2} Td`,
    body,
    "ET",
  ].join("\n");
};

/** One A4 page with a title and text lines (Latin-1 characters only). */
export const createPdf = (
  title: string,
  lines: readonly string[]
): Uint8Array => {
  const content = contentOf(title, lines);
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE.width} ${PAGE.height}] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let text = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (const [index, object] of objects.entries()) {
    offsets.push(text.length);
    text += `${index + 1} 0 obj\n${object}\nendobj\n`;
  }
  const xref = text.length;
  const entries = offsets
    .map((offset) => `${String(offset).padStart(OFFSET_WIDTH, "0")} 00000 n \n`)
    .join("");
  text += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${entries}`;
  text += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return encodeLatin1(text);
};
