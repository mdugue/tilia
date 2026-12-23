import { describe, expect, it } from "bun:test";

import { paintScene } from "../paint";
import { sceneOf } from "../scene";

const nothing = () => null;

/** A canvas that knows neither small capitals nor spacing, every letter 10 wide. */
const plainCanvas = () => {
  const said: { font: string; text: string; x: number }[] = [];
  const context = {
    fillText(text: string, x: number) {
      said.push({ font: this.font, text, x });
    },
    font: "",
    measureText: (text: string) => ({ width: text.length * 10 }),
    restore: nothing,
    save: nothing,
    setTransform: nothing,
  };
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the few parts of a canvas a text needs
  return { context: context as unknown as CanvasRenderingContext2D, said };
};

describe("paintScene", () => {
  it("makes small capitals and spacing where a canvas knows neither", () => {
    const { context, said } = plainCanvas();
    const scene = sceneOf(
      {
        children: ["Ab"],
        props: {
          fontFamily: "Book",
          fontSize: 10,
          fontVariantCaps: "all-small-caps",
          letterSpacing: 2,
          x: 5,
          y: 20,
        },
        tag: "text",
      },
      (face, text) => text.length * face.size
    );
    paintScene(
      context,
      scene,
      { left: 0, scale: 1, top: 0 },
      { height: 100, width: 100 },
      new Map()
    );
    expect(said).toEqual([
      { font: "normal 400 7px Book", text: "A", x: 5 },
      { font: "normal 400 7px Book", text: "B", x: 17 },
    ]);
  });
});
