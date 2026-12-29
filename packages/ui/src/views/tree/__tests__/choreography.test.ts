import { describe, expect, it } from "bun:test";

import { courseOf } from "../choreography";
import { besideOf, heldTo, keyOfWord } from "../shapes";
import type { Box } from "../shapes";

const at = (left: number, top: number, size = 20): Box => ({
  height: size,
  left,
  top,
  width: size,
});
const WINDOW = 800;

describe("courseOf", () => {
  it("begins with the chosen person and ends with whoever is furthest", () => {
    const [far, lead, near] = [at(0, 0), at(300, 400), at(340, 400)];
    const { wave } = courseOf([far, lead, near], lead, WINDOW);
    expect(wave(lead)).toBe(0);
    expect(wave(near)).toBeGreaterThan(0);
    expect(wave(far)).toBeGreaterThan(wave(near));
  });

  it("runs from the top down where nobody is chosen", () => {
    const rows = [at(0, 100), at(0, 400), at(0, 700)];
    const waits = rows.map(courseOf(rows, null, WINDOW).wave);
    expect(waits[0]).toBe(0);
    expect(waits).toEqual(waits.toSorted((a, b) => a - b));
  });

  it("fills a crowd at one place from its middle", () => {
    const crowd = [at(300, 300), at(320, 320), at(340, 340)];
    const { wave } = courseOf(crowd, null, WINDOW);
    expect(wave(at(320, 320))).toBe(0);
    expect(wave(at(300, 300))).toBe(wave(at(340, 340)));
  });

  it("lets nobody out of sight wait longer than the last in sight", () => {
    const rows = [at(0, 100), at(0, 700)];
    const { wave } = courseOf(rows, null, WINDOW);
    expect(wave(at(0, 5000))).toBe(wave(at(0, 700)));
  });

  it("sends everybody at once where there is nobody to go by", () => {
    expect(courseOf([], null, WINDOW).wave(at(0, 500))).toBe(0);
  });
});

describe("what is held to a face on its way", () => {
  const face = at(100, 100, 40);
  const small = at(300, 50, 20);

  it("keeps its distance in the size of the face", () => {
    const name = { height: 20, left: 150, top: 110, width: 80 };
    expect(heldTo(name, face, small)).toEqual({
      height: 10,
      left: 325,
      top: 55,
      width: 40,
    });
  });

  it("keeps its size beside a dot", () => {
    const name = { height: 20, left: 150, top: 110, width: 80 };
    expect(besideOf(name, face, small)).toEqual({
      height: 20,
      left: 340,
      top: 50,
      width: 80,
    });
  });
});

describe("keyOfWord", () => {
  it("knows a word again behind its comma", () => {
    expect(keyOfWord("Wolf,")).toBe(keyOfWord("Wolf"));
    expect(keyOfWord("Müller-Lüdenscheidt")).toBe("müller-lüdenscheidt");
  });
});
