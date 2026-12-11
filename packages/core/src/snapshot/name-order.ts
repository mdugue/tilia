import type { NameForm } from "../schema";

/**
 * Scripts whose names are written without a space between family name and
 * given name: "孔德庸", "山田太郎", "김민준".
 */
const WRITTEN_TOGETHER =
  /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]+$/u;

/** Both parts are in such a script, so no space goes between them. */
export const isWrittenTogether = (surname: string, given: string): boolean =>
  WRITTEN_TOGETHER.test(surname) && WRITTEN_TOGETHER.test(given);

/**
 * Family name and given names in that order: "孔德庸", "Nagy Imre". Either
 * part may be missing; both may already hold several words.
 */
export const joinSurnameFirst = (
  surname: string | null | undefined,
  given: string | null | undefined
): string => {
  if (!(surname && given)) {
    return surname || given || "";
  }
  return isWrittenTogether(surname, given)
    ? `${surname}${given}`
    : `${surname} ${given}`;
};

const LATIN_ONLY = /^[\p{Script=Latin}\p{M}\p{Zs}\p{P}\d]*$/u;
const HAS_LETTER = /\p{L}/u;

/** Written in Latin letters: what "Namen in lateinischer Schrift" shows. */
export const isLatinText = (text: string): boolean =>
  HAS_LETTER.test(text) && LATIN_ONLY.test(text);

type NameText = Pick<
  NameForm,
  "prefix" | "given" | "nickname" | "surnamePrefix" | "surname" | "suffix"
>;

const nameText = (name: NameText): string =>
  [
    name.prefix,
    name.given,
    name.nickname,
    name.surnamePrefix,
    name.surname,
    name.suffix,
  ]
    .filter(Boolean)
    .join(" ");

/** A name or form whose letters are all Latin; false when it has none. */
export const isLatinForm = (name: NameText): boolean =>
  isLatinText(nameText(name));

/** How names are shown: as entered, or in Latin letters where there is a form. */
export type NameScript = "as-entered" | "latin";

/**
 * The parts to show for a name: its Latin form when that is asked for and
 * the name itself is in another script.
 */
export const shownForm = <
  T extends NameText & {
    forms?: readonly NameForm[] | null;
    surnameFirst?: boolean;
  },
>(
  name: T,
  script: NameScript
): T => {
  if (script !== "latin" || isLatinForm(name) || !nameText(name)) {
    return name;
  }
  const latin = name.forms?.find(isLatinForm);
  if (!latin) {
    return name;
  }
  return {
    ...name,
    given: latin.given ?? null,
    nickname: latin.nickname ?? null,
    prefix: latin.prefix ?? null,
    suffix: latin.suffix ?? null,
    surname: latin.surname ?? null,
    surnameFirst: latin.surnameFirst ?? false,
    surnamePrefix: latin.surnamePrefix ?? null,
  };
};

/**
 * The methods GEDCOM 5.5.1 names under `ROMN` and `FONE` (`TYPE pinyin`),
 * as the language tag GEDCOM 7 asks for under `TRAN`.
 */
const LANGUAGE_BY_METHOD: ReadonlyMap<string, string> = new Map([
  ["pinyin", "zh-Latn-pinyin"],
  ["wadegiles", "zh-Latn-wadegile"],
  ["wade-giles", "zh-Latn-wadegile"],
  ["romaji", "ja-Latn"],
  ["romanji", "ja-Latn"],
  ["hepburn", "ja-Latn-hepburn"],
  ["kana", "ja-Kana"],
  ["hangul", "ko-Hang"],
]);

const METHOD_BY_LANGUAGE: ReadonlyMap<string, string> = new Map([
  ["zh-latn-pinyin", "pinyin"],
  ["zh-pinyin", "pinyin"],
  ["zh-latn-wadegile", "wadegiles"],
  ["ja-latn", "romaji"],
  ["ja-latn-hepburn", "hepburn"],
  ["ja-kana", "kana"],
  ["ja-hrkt", "kana"],
  ["ko-hang", "hangul"],
]);

/** Methods that write how a name sounds in another non-Latin script. */
export const PHONETIC_METHODS: ReadonlySet<string> = new Set([
  "kana",
  "hangul",
]);

export const languageOfMethod = (method: string): string | undefined =>
  LANGUAGE_BY_METHOD.get(method.toLowerCase());

/** The 5.5.1 method word for a language tag, if 5.5.1 has one. */
export const methodOfLanguage = (language: string): string | undefined =>
  METHOD_BY_LANGUAGE.get(language.toLowerCase());

/**
 * What someone types as the script of a form, as a language tag: "Pinyin"
 * is `zh-Latn-pinyin`; a tag stays as it is.
 */
export const normalizeFormLanguage = (typed: string): string =>
  languageOfMethod(typed.trim()) ?? typed.trim();

const METHOD_LABELS: ReadonlyMap<string, string> = new Map([
  ["pinyin", "Pinyin"],
  ["wadegiles", "Wade-Giles"],
  ["romaji", "Rōmaji"],
  ["hepburn", "Hepburn"],
  ["kana", "Kana"],
  ["hangul", "Hangul"],
]);

/**
 * The name of a transcription method for a form's language, as people
 * know it ("Pinyin"); none for a plain language.
 */
export const methodLabel = (language: string | null): string | undefined => {
  const method = language ? methodOfLanguage(language) : undefined;
  return method ? METHOD_LABELS.get(method) : undefined;
};
