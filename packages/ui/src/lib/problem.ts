import { KnownProblemError } from "@tilia/core";

import { i18n } from "../i18n";

/** What is the matter, and what it means or what to do, in the user's language. */
export interface ProblemText {
  title: string;
  text: string;
}

/** How SQLite and the browser say that no room is left. */
const FULL = /SQLITE_FULL|database or disk is full|QuotaExceeded/u;

/** The technical text of a failure, for the details and the console. */
export const technicalText = (error: unknown): string => {
  if (!(error instanceof Error)) {
    return String(error);
  }
  const own = error instanceof KnownProblemError ? error.code : error.message;
  return error.cause === undefined
    ? own
    : `${own}: ${technicalText(error.cause)}`;
};

/**
 * The cause of a failure where it is one the app can put into words;
 * `null` for everything else.
 */
export const knownProblemOf = (error: unknown): KnownProblemError | null => {
  if (error instanceof KnownProblemError) {
    return error;
  }
  const text =
    error instanceof Error ? `${error.name} ${error.message}` : String(error);
  return FULL.test(text)
    ? new KnownProblemError("storage-full", { cause: error })
    : null;
};

export const problemText = ({
  code,
  params,
}: KnownProblemError): ProblemText => ({
  text: i18n.t(`problems.${code}.text`, params),
  title: i18n.t(`problems.${code}.title`, params),
});
