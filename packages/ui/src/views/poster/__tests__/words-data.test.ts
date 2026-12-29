import { expect, test } from "bun:test";

import { GUESSED_METRICS } from "../metrics";
import { SLOT, wordsFromData } from "../words";

test("a name with a dollar sign stands in a sentence as it is written", () => {
  const words = wordsFromData({
    apart: "",
    around: "",
    branch: `Nachkommen von ${SLOT}`,
    century: "",
    generations: { down: [], up: [] },
    locale: "de",
    metrics: GUESSED_METRICS,
    nameStyle: "full",
    names: new Map(),
    shortNames: new Map(),
    side: "",
    stem: "",
    unknown: "",
    unnamed: "",
    years: new Map(),
  });
  expect(words.branch("Anna $& $$ Berg")).toBe(
    "Nachkommen von Anna $& $$ Berg"
  );
});
