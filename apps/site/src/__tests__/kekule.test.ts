import { describe, expect, test } from "bun:test";

import { de } from "../content/de";
import { en } from "../content/en";
import {
  KEKULE_MAX,
  kekuleAnswer,
  kekuleGeneration,
  kekuleNumber,
  kekuleSteps,
} from "../kekule";

describe("the Kekulé calculator", () => {
  test("walks from number 1 to an ancestor", () => {
    expect(kekuleSteps(1)).toEqual([]);
    expect(kekuleSteps(2)).toEqual(["father"]);
    expect(kekuleSteps(3)).toEqual(["mother"]);
    // 27 is the mother of 13, the mother of 6, the father of 3, the mother of 1.
    expect(kekuleSteps(27)).toEqual(["mother", "father", "mother", "mother"]);
    expect(kekuleGeneration(1)).toBe(1);
    expect(kekuleGeneration(27)).toBe(5);
  });

  test("takes whole numbers from 1 up only", () => {
    expect(kekuleNumber(" 27 ")).toBe(27);
    expect(kekuleNumber("0")).toBeNull();
    expect(kekuleNumber("2.5")).toBeNull();
    expect(kekuleNumber("-4")).toBeNull();
    expect(kekuleNumber("")).toBeNull();
    expect(kekuleNumber(String(KEKULE_MAX + 1))).toBeNull();
  });

  test("says the way in the order of each language", () => {
    expect(kekuleAnswer(27, de.glossary.calculators.kekule, "de")).toEqual([
      "Nummer 27 ist die Mutter der Mutter des Vaters der Mutter der Person mit der 1.",
      "Generation 5. Das Kind hat die 13, die Eltern haben die 54 und die 55.",
    ]);
    expect(kekuleAnswer(27, en.glossary.calculators.kekule, "en")[0]).toBe(
      "Number 27 is number 1's mother's father's mother's mother."
    );
    expect(kekuleAnswer(1, de.glossary.calculators.kekule, "de")).toEqual([
      de.glossary.calculators.kekule.one,
    ]);
  });
});
