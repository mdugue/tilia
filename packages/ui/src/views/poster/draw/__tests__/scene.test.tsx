/** @jsxImportSource .. */
import { describe, expect, it } from "bun:test";

import type { Look, Mark } from "../marks";
import { sceneOf } from "../scene";
import type { MeasureText } from "../scene";

/** Every letter half as wide as the face is high. */
const measure: MeasureText = (face, text) => text.length * face.size * 0.5;

const scene = (art: Mark | null) =>
  sceneOf({ children: art ? [art] : [], props: {}, tag: "g" }, measure);

/** A shape to press, a shape and a text, all in a group that looks like `look`. */
const inGroup = (look: Look) =>
  scene(
    <g {...look}>
      <g pick={{ kind: "title" }}>
        <path d="M0,0L5,0L5,5Z" stroke="#000" />
      </g>
      <path d="M0,0L5,0L5,5Z" />
      <text x={10} y={10}>
        Anna
      </text>
    </g>
  );

describe("sceneOf", () => {
  it("gives a shape the colours and the place of its groups", () => {
    const pick = { group: 3, kind: "person", personId: "p1" } as const;
    const { ops, picks } = scene(
      <g fill="#abc" opacity={0.5} transform="translate(10 20) scale(2)">
        <path d="M0,0L5,0L5,5Z" pick={pick} stroke="#000" strokeWidth={2} />
      </g>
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
    expect(picks).toEqual([expect.objectContaining({ pick })]);
  });

  it("leaves out what has no colour, but keeps where it is pressed", () => {
    const { ops, picks } = scene(
      <>
        <rect
          fill="none"
          height={10}
          pick={{ kind: "title" }}
          pointerEvents="all"
          width={50}
        />
        <path d="M0,0L1,1" fill="none" />
        <g pointerEvents="none">
          <circle cx={0} cy={0} pick={{ kind: "title" }} r={3} />
        </g>
      </>
    );
    expect(ops.map((op) => op.kind)).toEqual(["shape"]);
    expect(picks.map(({ pick }) => pick)).toEqual([{ kind: "title" }]);
  });

  it("sets lines of a text around their middle, each span in its face", () => {
    const { ops } = scene(
      <text
        dominantBaseline="central"
        fill="#111"
        fontSize={4}
        textAnchor="middle"
      >
        <tspan x={50} y={10}>
          Anna
        </tspan>
        <tspan fillOpacity={0.75} fontSize="0.5em" x={50} y={15}>
          1900
        </tspan>
      </text>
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
      <text fontSize={2} textAnchor="end" x={20} y={5}>
        <tspan fill="#999">{"∞ "}</tspan>
        Otto
        <tspan dy={3} x={20}>
          1880
        </tspan>
      </text>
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
      <text
        along="M-10,0A10,10 0 0 1 10,0"
        dominantBaseline="central"
        fontSize={2}
        textAnchor="middle"
      >
        ab
      </text>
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

  it("keeps a letter and its accent together along a path", () => {
    const { ops } = scene(
      <text along="M0,0L20,0" fontSize={2} textAnchor="middle">
        {"Rene\u0301"}
      </text>
    );
    const [glyphs] = ops;
    const letters = glyphs?.kind === "glyphs" ? glyphs.glyphs : [];
    expect(letters.map((letter) => letter.text)).toEqual([
      "R",
      "e",
      "n",
      "e\u0301",
    ]);
  });

  it("names the pictures it shows and how they are cut", () => {
    const { ops, hrefs } = scene(
      <image
        clip={<circle cx={5} cy={5} r={5} />}
        height={10}
        href="blob:x"
        preserveAspectRatio="xMidYMid slice"
        width={10}
        x={0}
        y={0}
      />
    );
    expect(hrefs).toEqual(["blob:x"]);
    expect(ops[0]).toMatchObject({ kind: "image", slice: true });
    expect(ops[0]?.kind === "image" && ops[0].clip?.d).toContain("a5,5");
  });

  it("asks for the face with old-style figures where the drawing does", () => {
    const { ops } = scene(
      <>
        <g
          fontFamily='"Book", serif'
          fontVariantNumeric="oldstyle-nums proportional-nums"
        >
          <text fontSize={4}>1900</text>
        </g>
        <text fontFamily="Book" fontSize={4}>
          1900
        </text>
      </>
    );
    expect(
      ops.map((op) => (op.kind === "text" ? op.runs[0]?.font : null))
    ).toEqual([
      'normal 400 4px "book Old Figures", "serif Old Figures", "Book", serif',
      "normal 400 4px Book",
    ]);
  });

  it("paints every look a mark can have", () => {
    // Named one by one: a new look has to be entered here, and is then seen
    // to be missing in the painter's list.
    const looks: Required<Look> = {
      dominantBaseline: "central",
      fill: "#123456",
      fillOpacity: 0.5,
      fontFamily: "Book",
      fontFeatureSettings: "normal",
      fontSize: 3,
      fontStyle: "italic",
      fontVariantCaps: "all-small-caps",
      fontVariantNumeric: "oldstyle-nums proportional-nums",
      fontWeight: 600,
      letterSpacing: 0.2,
      opacity: 0.5,
      paintOrder: "stroke",
      pick: { kind: "title" },
      pointerEvents: "none",
      stroke: "#654321",
      strokeDasharray: "1 2",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      strokeOpacity: 0.5,
      strokeWidth: 3,
      textAnchor: "middle",
      transform: "translate(1 2)",
    };
    const plain = inGroup({});
    const unseen = Object.entries(looks).flatMap(([name, value]) =>
      Bun.deepEquals(inGroup({ [name]: value }), plain) ? [name] : []
    );
    // A canvas sets no letter alternates by itself.
    expect(unseen).toEqual(["fontFeatureSettings"]);
  });
});
