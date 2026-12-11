import { describe, expect, test } from "bun:test";

import settings from "../../i18n/locales/de/settings";
import {
  PREVIEW_FEATURES,
  switchedOnIn,
  withSwitch,
} from "../preview-features";

const KNOWN = ["shapes", "atlas", "cards"] as const;

describe("preview features", () => {
  test("reads the switched-on features in the order of the list", () => {
    expect(switchedOnIn('["cards","shapes"]', KNOWN)).toEqual([
      "shapes",
      "cards",
    ]);
  });

  test("ignores a feature that is no longer in the list", () => {
    expect(switchedOnIn('["gone","atlas"]', KNOWN)).toEqual(["atlas"]);
  });

  test("starts with nothing switched on, also from a broken value", () => {
    expect(switchedOnIn(null, KNOWN)).toEqual([]);
    expect(switchedOnIn("{", KNOWN)).toEqual([]);
    expect(switchedOnIn('{"shapes":true}', KNOWN)).toEqual([]);
  });

  test("switches one feature and keeps the others", () => {
    expect(withSwitch(["shapes"], KNOWN, "cards", true)).toEqual([
      "shapes",
      "cards",
    ]);
    expect(withSwitch(["shapes", "cards"], KNOWN, "shapes", false)).toEqual([
      "cards",
    ]);
    expect(withSwitch(["atlas"], KNOWN, "atlas", true)).toEqual(["atlas"]);
  });

  test("every feature has its name and sentence, and no text is left over", () => {
    const texts: Record<string, Record<string, string>> = settings.preview
      .features;
    const features: readonly string[] = PREVIEW_FEATURES;
    expect(Object.keys(texts).toSorted()).toEqual([...features].toSorted());
    for (const feature of features) {
      expect(Object.keys(texts[feature] ?? {}).toSorted()).toEqual([
        "hint",
        "label",
      ]);
    }
  });
});
