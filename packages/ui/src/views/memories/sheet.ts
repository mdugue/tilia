import { isLocale } from "@urahn/core";
import type { Locale } from "@urahn/core";

/**
 * "Erinnerungen einsammeln": a question sheet travels to a relative as a
 * link, the answers come back as a file. No server keeps either: the sheet
 * sits compressed in the link's fragment (after `#`), which browsers never
 * send, and the answers are a file the relative hands over themselves.
 */
export const QUESTION_IDS = [
  "childhood",
  "family",
  "work",
  "partner",
  "places",
  "character",
  "story",
  "names",
  "traditions",
  "memory",
  "dates",
  "photos",
] as const;

export type QuestionId = (typeof QUESTION_IDS)[number];

export interface SheetQuestion {
  id: string;
  /** The question as the sender wrote or chose it, in their language. */
  text: string;
}

export interface QuestionSheet {
  v: 1;
  /** Who is asked ("Tante Hilde"). */
  to: string;
  /** Who asks. */
  from: string;
  /** Whom the questions are about, by name, and their id in the sender's tree. */
  about: string;
  aboutId: string | null;
  lang: Locale;
  questions: SheetQuestion[];
}

export interface AnswerPhoto {
  name: string;
  type: string;
  /** The picture, resized, as base64. */
  data: string;
}

export interface AnswerFile {
  v: 1;
  kind: "urahn-answers";
  sheet: QuestionSheet;
  answeredBy: string;
  /** ISO day the answers were written. */
  answeredOn: string;
  answers: { id: string; text: string }[];
  photos: AnswerPhoto[];
}

const FORMAT = "deflate-raw";
const PLUS = /\+/gu;
const SLASH = /\//gu;
const PAD = /[=]+$/u;
const DASH = /-/gu;
const UNDERSCORE = /_/gu;

const toBase64Url = (bytes: Uint8Array): string =>
  btoa(String.fromCodePoint(...bytes))
    .replaceAll(PLUS, "-")
    .replaceAll(SLASH, "_")
    .replace(PAD, "");

const fromBase64Url = (text: string): Uint8Array<ArrayBuffer> => {
  const plain = atob(text.replaceAll(DASH, "+").replaceAll(UNDERSCORE, "/"));
  return Uint8Array.from(plain, (char) => char.codePointAt(0) ?? 0);
};

const pipe = async (
  bytes: Uint8Array<ArrayBuffer>,
  stream: CompressionStream | DecompressionStream
) =>
  new Uint8Array(
    await new Response(
      new Blob([bytes]).stream().pipeThrough(stream)
    ).arrayBuffer()
  );

export const encodeSheet = async (sheet: QuestionSheet): Promise<string> =>
  toBase64Url(
    await pipe(
      new TextEncoder().encode(JSON.stringify(sheet)),
      new CompressionStream(FORMAT)
    )
  );

const isSheet = (value: unknown): value is QuestionSheet => {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const sheet = value as Partial<QuestionSheet>;
  return (
    sheet.v === 1 &&
    typeof sheet.to === "string" &&
    typeof sheet.about === "string" &&
    isLocale(sheet.lang ?? "") &&
    Array.isArray(sheet.questions) &&
    sheet.questions.every((question) => typeof question?.text === "string")
  );
};

/** The sheet in a link's fragment, or null when it cannot be read. */
export const decodeSheet = async (
  fragment: string
): Promise<QuestionSheet | null> => {
  try {
    const bytes = await pipe(
      fromBase64Url(fragment),
      new DecompressionStream(FORMAT)
    );
    const value: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return isSheet(value) ? value : null;
  } catch {
    return null;
  }
};

/** Where the answer page lives: this app's own address, or the public one. */
export const answerPageUrl = (fragment: string): string => {
  const { location } = globalThis;
  const origin = location?.protocol.startsWith("http")
    ? location.origin
    : "https://app.urahn.app";
  return `${origin}/answer.html#${fragment}`;
};

/** An answers file, or null when the bytes are something else. */
export const readAnswerFile = (bytes: Uint8Array): AnswerFile | null => {
  try {
    const value: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (typeof value !== "object" || value === null) {
      return null;
    }
    const file = value as Partial<AnswerFile>;
    if (
      file.kind !== "urahn-answers" ||
      !isSheet(file.sheet) ||
      !Array.isArray(file.answers)
    ) {
      return null;
    }
    return {
      answeredBy:
        typeof file.answeredBy === "string" ? file.answeredBy : file.sheet.to,
      answeredOn: typeof file.answeredOn === "string" ? file.answeredOn : "",
      answers: file.answers,
      kind: "urahn-answers",
      photos: Array.isArray(file.photos) ? file.photos : [],
      sheet: file.sheet,
      v: 1,
    };
  } catch {
    return null;
  }
};

export const photoBytes = (photo: AnswerPhoto): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(atob(photo.data), (char) => char.codePointAt(0) ?? 0);
