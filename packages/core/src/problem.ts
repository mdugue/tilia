/**
 * Failures whose cause is known, so the app can say in the user's language
 * what is the matter and what to do. Everything else is an unknown failure
 * and is shown without its technical text.
 *
 * - `other-tab`: the app is open in another tab or window of this browser.
 * - `not-allowed`: the user has not (or no longer) allowed writing to `name`.
 * - `folder-missing`: the project folder `folder` is gone.
 * - `not-project`: `folder` holds no project.
 * - `cannot-create`: no project folder can be made at `folder`.
 * - `library-denied`: the system keeps the app out of the folder new
 *   projects are made in.
 * - `open-elsewhere`: another program has the project open.
 * - `storage-full`: no room is left to store a change.
 * - `unreadable-file`: the file `name` is of a kind the app reads, but damaged.
 * - `not-family-file`: the file `name` is of no kind the app reads.
 * - `project-unavailable`: the project `name` did not open at the start, so
 *   another one did.
 */
export type ProblemCode =
  | "other-tab"
  | "not-allowed"
  | "folder-missing"
  | "not-project"
  | "cannot-create"
  | "library-denied"
  | "open-elsewhere"
  | "storage-full"
  | "unreadable-file"
  | "not-family-file"
  | "project-unavailable";

export interface ProblemOptions {
  /** Names the texts mention (`name`, `folder`). */
  params?: Record<string, string>;
  cause?: unknown;
  /** Resolves once the cause is gone and the app can start again. */
  until?: () => Promise<void>;
}

export class KnownProblemError extends Error {
  override name = "KnownProblemError";
  readonly code: ProblemCode;
  readonly params: Record<string, string>;
  readonly until: (() => Promise<void>) | undefined;

  constructor(code: ProblemCode, options: ProblemOptions = {}) {
    super(code, { cause: options.cause });
    this.code = code;
    this.params = options.params ?? {};
    this.until = options.until;
  }
}
