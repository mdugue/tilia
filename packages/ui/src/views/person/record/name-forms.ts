import { formatName, methodLabel } from "@urahn/core";
import type { NameForm } from "@urahn/core";

/** A form of a name as one text, in its own order: "Kǒng Déyōng". */
export const formText = (form: NameForm): string => formatName(form);

/** How the script of a form is typed and shown: "Pinyin", else its tag. */
export const formScriptText = (form: NameForm): string =>
  methodLabel(form.language) ?? form.language ?? "";

const LANGUAGE_NAMES = new Map<string, Intl.DisplayNames>();

/** Language names in the reader's words, made once per locale. */
const languageNames = (locale: string): Intl.DisplayNames => {
  let names = LANGUAGE_NAMES.get(locale);
  if (!names) {
    names = new Intl.DisplayNames([locale], { type: "language" });
    LANGUAGE_NAMES.set(locale, names);
  }
  return names;
};

/**
 * What a form is called beside it: the method ("Pinyin"), else the
 * language in the reader's words ("Chinesisch"), else `fallback`.
 */
export const formLabel = (
  form: NameForm,
  locale: string,
  fallback: string
): string => {
  const method = methodLabel(form.language);
  if (method) {
    return method;
  }
  if (!form.language || form.language.startsWith("und")) {
    return fallback;
  }
  try {
    return languageNames(locale).of(form.language) ?? form.language;
  } catch {
    return form.language;
  }
};
