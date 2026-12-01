// Tests name buttons, fields and headings by their i18n key, not by the
// German wording, so polishing a text does not break a test.
import { initI18n } from "@tilia/ui/i18n";

const i18n = await initI18n("de");

export type Translate = (
  key: string,
  values?: Record<string, string | number>
) => string;

/** The German text of a key (`namespace:path.to.text`). Throws on a typo. */
export const t: Translate = (key, values) => {
  if (!i18n.exists(key, values)) {
    throw new Error(`Unknown i18n key "${key}".`);
  }
  return i18n.t(key, values ?? {});
};
