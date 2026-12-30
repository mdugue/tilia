import { loadTexts, testTexts } from "@urahn/ui/i18n/text-rules";

import { texts } from "../texts";

testTexts(
  await loadTexts(async (locale) => ({
    [texts.namespace]: await texts.load[locale](),
  }))
);
