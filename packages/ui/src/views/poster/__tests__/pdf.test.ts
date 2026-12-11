import { expect, test } from "bun:test";

import { pdfOfPictures } from "../pdf";

test("a PDF of pictures has its objects where the table says", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const bytes = pdfOfPictures(200, 100, [
    {
      height: 50,
      jpeg,
      pixelHeight: 5,
      pixelWidth: 20,
      width: 200,
      x: 0,
      y: 0,
    },
    {
      height: 50,
      jpeg,
      pixelHeight: 5,
      pixelWidth: 20,
      width: 200,
      x: 0,
      y: 50,
    },
  ]);
  const text = new TextDecoder("latin1").decode(bytes);
  expect(text.startsWith("%PDF-1.4")).toBe(true);
  expect(text.trimEnd().endsWith("%%EOF")).toBe(true);
  const start = Number(/startxref\n(?<at>\d+)/u.exec(text)?.groups?.at);
  expect(text.slice(start, start + 4)).toBe("xref");
  const offsets = [
    ...text.slice(start).matchAll(/^(?<at>\d{10}) 00000 n $/gmu),
  ].map((match) => Number(match.groups?.at));
  expect(offsets).toHaveLength(6);
  for (const [index, offset] of offsets.entries()) {
    expect(text.slice(offset).startsWith(`${index + 1} 0 obj`)).toBe(true);
  }
  // The second strip lies under the first: PDF counts from the bottom.
  expect(text).toContain("q 200 0 0 50 0 50 cm /Im0 Do Q");
  expect(text).toContain("q 200 0 0 50 0 0 cm /Im1 Do Q");
});
