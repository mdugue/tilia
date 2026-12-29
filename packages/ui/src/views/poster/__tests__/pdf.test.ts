import { expect, test } from "bun:test";

import { pdfOfPages } from "../pdf";

test("a PDF of pictures has its objects where the table says", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const bytes = pdfOfPages([
    {
      height: 100,
      pictures: [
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
      ],
      width: 200,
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

test("a PDF of sheets has a page for each, every object where the table says", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const sheet = {
    height: 842,
    pictures: [
      {
        height: 842,
        jpeg,
        pixelHeight: 4,
        pixelWidth: 3,
        width: 595,
        x: 0,
        y: 0,
      },
    ],
    width: 595,
  };
  const text = new TextDecoder("latin1").decode(
    pdfOfPages([sheet, sheet, sheet])
  );
  expect(text).toContain("/Count 3");
  expect(text.match(/\/Type \/Page /gu)).toHaveLength(3);
  const start = Number(/startxref\n(?<at>\d+)/u.exec(text)?.groups?.at);
  const offsets = [
    ...text.slice(start).matchAll(/^(?<at>\d{10}) 00000 n $/gmu),
  ].map((match) => Number(match.groups?.at));
  // Catalog, page tree, per sheet its page and content, and the one picture.
  expect(offsets).toHaveLength(2 + 3 * 2 + 1);
  for (const [index, offset] of offsets.entries()) {
    expect(text.slice(offset).startsWith(`${index + 1} 0 obj`)).toBe(true);
  }
});

test("a PDF of several pages names them all", () => {
  const page = { height: 100, pictures: [], width: 200 };
  const text = new TextDecoder("latin1").decode(pdfOfPages([page, page]));
  expect(text).toContain("/Count 2");
});

test("a picture that comes on several pages is written once", () => {
  const picture = {
    height: 100,
    jpeg: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]),
    pixelHeight: 5,
    pixelWidth: 20,
    width: 200,
    x: 0,
    y: 0,
  };
  const front = { height: 100, pictures: [picture], width: 200 };
  const text = new TextDecoder("latin1").decode(
    pdfOfPages([
      front,
      { height: 100, pictures: [{ ...picture }], width: 200 },
      front,
      { height: 100, pictures: [{ ...picture }], width: 200 },
    ])
  );
  expect(text).toContain("/Count 4");
  expect(text.split("/Subtype /Image")).toHaveLength(4);
  expect(text.split("/Im0 5 0 R")).toHaveLength(3);
});

test("a page longer than a PDF counts in points counts in larger units", () => {
  const picture = {
    height: 1000,
    jpeg: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]),
    pixelHeight: 5,
    pixelWidth: 20,
    width: 15_000,
    x: 15_000,
    y: 0,
  };
  const text = new TextDecoder("latin1").decode(
    pdfOfPages([
      { height: 2000, pictures: [picture], width: 30_000 },
      { height: 2000, pictures: [], width: 14_400 },
    ])
  );
  expect(text.startsWith("%PDF-1.6")).toBe(true);
  expect(text).toContain("/MediaBox [0 0 10000 666.667] /UserUnit 3 ");
  expect(text).toContain("q 5000 0 0 333.333 5000 333.333 cm /Im0 Do Q");
  expect(text).toContain("/MediaBox [0 0 14400 2000] /Resources");
});
