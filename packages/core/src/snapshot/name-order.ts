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
const isLatinText = (text: string): boolean =>
  HAS_LETTER.test(text) && LATIN_ONLY.test(text);

/** The typed parts of a name or of one of its forms. */
export type NameText = Pick<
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
/** A name as `formatName` and `shownForm` read it: a row, a form, a draft. */
export type NameLike = NameText & {
  callName?: string | null;
  forms?: readonly NameForm[] | null;
  surnameFirst?: boolean;
};

export const shownForm = <T extends NameLike>(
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
interface Method {
  /** The word 5.5.1 writes in `TYPE`, with other spellings files use. */
  words: readonly string[];
  /** The language tag GEDCOM 7 asks for, with other tags files use. */
  languages: readonly string[];
  /** As people know it. */
  label: string;
  /** Writes how a name sounds in another non-Latin script (`FONE`). */
  phonetic?: true;
}

const METHODS: readonly Method[] = [
  {
    label: "Pinyin",
    languages: ["zh-Latn-pinyin", "zh-pinyin"],
    words: ["pinyin"],
  },
  {
    label: "Wade-Giles",
    languages: ["zh-Latn-wadegile"],
    words: ["wadegiles", "wade-giles"],
  },
  { label: "Rōmaji", languages: ["ja-Latn"], words: ["romaji", "romanji"] },
  { label: "Hepburn", languages: ["ja-Latn-hepburn"], words: ["hepburn"] },
  {
    label: "Kana",
    languages: ["ja-Kana", "ja-Hrkt"],
    phonetic: true,
    words: ["kana"],
  },
  {
    label: "Hangul",
    languages: ["ko-Hang"],
    phonetic: true,
    words: ["hangul"],
  },
];

const BY_WORD: ReadonlyMap<string, Method> = new Map(
  METHODS.flatMap((method) =>
    method.words.map((word): [string, Method] => [word, method])
  )
);

const BY_LANGUAGE: ReadonlyMap<string, Method> = new Map(
  METHODS.flatMap((method) =>
    method.languages.map((tag): [string, Method] => [tag.toLowerCase(), method])
  )
);

/** Methods that write how a name sounds in another non-Latin script. */
export const PHONETIC_METHODS: ReadonlySet<string> = new Set(
  METHODS.flatMap((method) => (method.phonetic ? method.words : []))
);

export const languageOfMethod = (method: string): string | undefined =>
  BY_WORD.get(method.toLowerCase())?.languages[0];

/** The 5.5.1 method word for a language tag, if 5.5.1 has one. */
export const methodOfLanguage = (language: string): string | undefined =>
  BY_LANGUAGE.get(language.toLowerCase())?.words[0];

/**
 * What someone types as the script of a form, as a language tag: "Pinyin"
 * is `zh-Latn-pinyin`; a tag stays as it is.
 */
export const normalizeFormLanguage = (typed: string): string =>
  languageOfMethod(typed.trim()) ?? typed.trim();

/**
 * The name of a transcription method for a form's language, as people
 * know it ("Pinyin"); none for a plain language.
 */
export const methodLabel = (language: string | null): string | undefined =>
  language ? BY_LANGUAGE.get(language.toLowerCase())?.label : undefined;
