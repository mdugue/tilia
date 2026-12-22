/**
 * Failures whose cause is known, so the app can say in the user's language
 * what is the matter and what to do. Everything else is an unknown failure
 * and is shown without its technical text.
 *
 * - `not-allowed`: the user has not (or no longer) allowed writing to `name`.
 * - `folder-missing`: the project folder `folder` is gone.
 * - `not-project`: `folder` holds no project.
 * - `cannot-create`: no project folder can be made at `folder`.
 * - `library-denied`: the system keeps the app out of the folder new
 *   projects are made in.
 * - `open-elsewhere`: another program has the project open.
 * - `open-in-tab`: another tab has the project open, so it cannot go.
 * - `own-file`: the file chosen for another project is the one `project` is
 *   kept in.
 * - `tab-closed`: the tab that held the database closed while a change of
 *   this one was on its way; whether it was stored is unknown.
 * - `tab-unresponsive`: the tab that holds the database does not answer
 *   (stopped by the browser, or still running an older version).
 * - `storage-full`: no room is left to store a change.
 * - `unreadable-file`: the file `name` is of a kind the app reads, but damaged.
 * - `not-family-file`: the file `name` is of no kind the app reads.
 * - `project-unavailable`: the project `name` did not open at the start, so
 *   another one did.
 * - `project-not-here`: the address names a project this device does not have.
 * - `media-missing`: the original file of a media item is not in the project.
 * - `newer-version`: a project or `.urahn` file was saved by a newer version
 *   of Urahn, which this one cannot read without losing what it adds.
 * - `poster-changed`: the poster was changed or left while its file was made.
 */
export type ProblemCode =
  | "not-allowed"
  | "folder-missing"
  | "not-project"
  | "cannot-create"
  | "library-denied"
  | "open-elsewhere"
  | "open-in-tab"
  | "own-file"
  | "tab-closed"
  | "tab-unresponsive"
  | "storage-full"
  | "unreadable-file"
  | "not-family-file"
  | "project-unavailable"
  | "project-not-here"
  | "media-missing"
  | "newer-version"
  | "poster-changed";

export interface ProblemOptions {
  /** Names the texts mention (`name`, `folder`). */
  params?: Record<string, string>;
  cause?: unknown;
}

export class KnownProblemError extends Error {
  override name = "KnownProblemError";
  readonly code: ProblemCode;
  readonly params: Record<string, string>;

  constructor(code: ProblemCode, options: ProblemOptions = {}) {
    super(code, { cause: options.cause });
    this.code = code;
    this.params = options.params ?? {};
  }
}
