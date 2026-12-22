import { expect, test } from "bun:test";

import { fillOf } from "../ring-art";
import type { PaperColours } from "../ring-art";

/** Black on white: the fill's grey says how much of the paper it takes in. */
const COLOURS: Omit<PaperColours, "tone"> = {
  background: "#ffffff",
  box: "#ffffff",
  hues: ["#000000", "#000000"],
  ink: "#000000",
  muted: "#000000",
};

const paleness = (depth: number, married: boolean, tone: string | null) => {
  const fill = fillOf(
    { depth, hue: 0, married, strong: false },
    { ...COLOURS, tone }
  );
  return Number.parseInt(fill.slice(1, 3), 16) / 255;
};

test("who married in is clearly paler than the siblings of their ring", () => {
  for (const tone of [null, "#000000"]) {
    for (let depth = 1; depth <= 12; depth += 1) {
      const apart = paleness(depth, true, tone) - paleness(depth, false, tone);
      expect(apart).toBeGreaterThan(0.1);
    }
  }
});
