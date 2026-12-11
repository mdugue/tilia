import type { NameForm } from "../../schema";
import {
  isLatinForm,
  languageOfMethod,
  methodOfLanguage,
  PHONETIC_METHODS,
} from "../../snapshot/name-order.ts";

/**
 * Where a form goes in a 5.5.1 file: back where it came from (`ROMN`,
 * `FONE`), else `ROMN` or `FONE` when 5.5.1 has a method word for its
 * language (`pinyin`, `kana`), else the 7.0 `TRAN` (written `_TRAN`).
 */
export const legacyCarrier = (form: NameForm): "ROMN" | "FONE" | "TRAN" => {
  if (form.origin === "romanized") {
    return "ROMN";
  }
  if (form.origin === "phonetic") {
    return "FONE";
  }
  const method = form.language ? methodOfLanguage(form.language) : undefined;
  if (!method) {
    return "TRAN";
  }
  return PHONETIC_METHODS.has(method) ? "FONE" : "ROMN";
};

/**
 * Where a form goes in a 7.0 file: `TRAN` when its language is known. A
 * 5.5.1 form whose method names no language stays `ROMN` / `FONE` (written
 * `_ROMN` / `_FONE`), so its method is not lost.
 */
export const modernCarrier = (form: NameForm): "ROMN" | "FONE" | "TRAN" => {
  const known = form.language || (form.method && languageOfMethod(form.method));
  if (known || !form.origin) {
    return "TRAN";
  }
  return form.origin === "phonetic" ? "FONE" : "ROMN";
};

/** The `LANG` of a form under 7.0 `TRAN`, which must carry one. */
export const languageForTran = (form: NameForm): string => {
  if (form.language) {
    return form.language;
  }
  const method = form.method ? languageOfMethod(form.method) : undefined;
  if (method) {
    return method;
  }
  return isLatinForm(form) ? "und-Latn" : "und";
};
