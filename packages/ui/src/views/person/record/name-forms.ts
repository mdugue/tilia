import { joinSurnameFirst, methodLabel } from "@urahn/core";
import type { NameForm } from "@urahn/core";

const joinParts = (parts: readonly (string | null | undefined)[]): string =>
  parts
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(" ");

/** A form of a name as one text, in its own order: "Kǒng Déyōng". */
export const formText = (form: NameForm): string => {
  const surname = joinParts([form.surnamePrefix, form.surname]);
  const core = form.surnameFirst
    ? joinSurnameFirst(surname, form.given?.trim())
    : joinParts([form.given, surname]);
  return (
    joinParts([form.prefix, core, form.suffix]) || joinParts([form.nickname])
  );
};

/** How the script of a form is typed and shown: "Pinyin", else its tag. */
export const formScriptText = (form: NameForm): string =>
  methodLabel(form.language) ?? form.language ?? "";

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
    const names = new Intl.DisplayNames([locale], { type: "language" });
    return names.of(form.language) ?? form.language;
  } catch {
    return form.language;
  }
};
