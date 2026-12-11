import { expect, test } from "bun:test";

import settings from "../../i18n/locales/de/settings";
import { PREVIEW_FEATURES } from "../preview-features";

test("every preview feature has its name and sentence, and no text is left over", () => {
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
