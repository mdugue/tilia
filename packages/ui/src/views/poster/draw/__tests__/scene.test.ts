import { describe, expect, it } from "bun:test";

import { parseMarkup } from "../markup";
import { sceneOf } from "../scene";
import type { MeasureText } from "../scene";

/** Every letter half as wide as the face is high. */
const measure: MeasureText = (face, text) => text.length * face.size * 0.5;

const scene = (inner: string) =>
  sceneOf(parseMarkup(`<svg viewBox="0 0 100 100">${inner}</svg>`), measure);

describe("sceneOf", () => {
  it("gives a shape the colours and the place of its groups", () => {
    const { ops, picks } = scene(
      '<g fill="#abc" transform="translate(10 20) scale(2)" opacity="0.5"><path d="M0,0L5,0L5,5Z" data-pick="person" data-person="p1" data-group="3" stroke="#000" stroke-width="2"/></g>'
    );
    expect(ops).toHaveLength(1);
    const [shape] = ops;
    expect(shape).toMatchObject({
      kind: "shape",
      matrix: [2, 0, 0, 2, 10, 20],
      paint: { fill: "#abc", fillAlpha: 0.5, lineWidth: 2, stroke: "#000" },
    });
    // Half the line's width around it, in the group's scale.
    expect(shape?.box).toEqual({ bottom: 32, left: 8, right: 22, top: 18 });
    expect(picks).toEqual([
      expect.objectContaining({
        pick: { group: 3, kind: "person", personId: "p1" },
      }),
    ]);
  });

  it("leaves out what has no colour, but keeps where it is pressed", () => {
    const { ops, picks } = scene(
      '<rect data-pick="title" fill="none" pointer-events="all" width="50" height="10"/><path id="a" d="M0,0L1,1" fill="none"/><g pointer-events="none"><circle data-pick="title" r="3"/></g>'
    );
    expect(ops.map((op) => op.kind)).toEqual(["shape"]);
    expect(picks).toHaveLength(1);
    expect(picks[0]?.pick).toEqual({ kind: "title" });
  });

  it("sets lines of a text around their middle, each span in its face", () => {
    const { ops } = scene(
      '<text font-size="4" text-anchor="middle" dominant-baseline="central" fill="#111"><tspan x="50" y="10">Anna</tspan><tspan x="50" y="15" font-size="0.5em" fill-opacity="0.75">1900</tspan></text>'
    );
    const [text] = ops;
    expect(text).toMatchObject({ kind: "text", middle: true, size: 4 });
    const runs = text?.kind === "text" ? text.runs : [];
    // "Anna" is 8 wide, "1900" at half the size 4.
    expect(runs.map((run) => [run.text, run.x, run.y, run.size])).toEqual([
      ["Anna", 46, 10, 4],
      ["1900", 48, 15, 2],
    ]);
    expect(runs[1]?.alpha).toBe(0.75);
  });

  it("keeps spans in one line together and moves them down by dy", () => {
    const { ops } = scene(
      '<text x="20" y="5" font-size="2" text-anchor="end"><tspan fill="#999">∞ </tspan>Otto<tspan dy="3" x="20">1880</tspan></text>'
    );
    const runs = ops[0]?.kind === "text" ? ops[0].runs : [];
    expect(runs.map((run) => [run.text, run.x, run.y])).toEqual([
      ["∞ ", 14, 5],
      ["Otto", 16, 5],
      ["1880", 16, 8],
    ]);
  });

  it("sets a text on a curve letter by letter around the middle", () => {
    const { ops } = scene(
      '<g><path d="M-10,0A10,10 0 0 1 10,0" fill="none" id="r1"/><text font-size="2" text-anchor="middle" dominant-baseline="central"><textPath href="#r1" startOffset="50%">ab</textPath></text></g>'
    );
    const [glyphs] = ops;
    expect(glyphs?.kind).toBe("glyphs");
    const letters = glyphs?.kind === "glyphs" ? glyphs.glyphs : [];
    expect(letters.map((letter) => letter.text)).toEqual(["a", "b"]);
    // Either side of the top of the arc, half a letter away from it.
    expect(letters[0]?.x).toBeCloseTo(-(letters[1]?.x ?? 0), 6);
    expect(letters[0]?.x).toBeLessThan(0);
    expect(letters[0]?.y).toBeCloseTo(letters[1]?.y ?? 0, 6);
    expect(letters[0]?.y).toBeLessThan(-9.9);
  });

  it("names the pictures it shows and how they are cut", () => {
    const { ops, hrefs } = scene(
      '<clipPath id="c"><circle cx="5" cy="5" r="5"/></clipPath><image href="blob:x" x="0" y="0" width="10" height="10" clip-path="url(#c)" preserveAspectRatio="xMidYMid slice"/>'
    );
    expect(hrefs).toEqual(["blob:x"]);
    expect(ops[0]).toMatchObject({ kind: "image", slice: true });
    expect(ops[0]?.kind === "image" && ops[0].clip?.d).toContain("a5,5");
  });

  it("asks for the face with old-style figures where the drawing does", () => {
    const { ops } = scene(
      '<g font-family="&quot;Book&quot;, serif" style="font-variant-numeric:oldstyle-nums proportional-nums"><text font-size="4">1900</text></g><text font-size="4" font-family="Book">1900</text>'
    );
    expect(
      ops.map((op) => (op.kind === "text" ? op.runs[0]?.font : null))
    ).toEqual([
      'normal 400 4px "book Old Figures", "serif Old Figures", "Book", serif',
      "normal 400 4px Book",
    ]);
  });
});
