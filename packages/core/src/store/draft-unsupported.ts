/** Thrown when a command needs the database itself, which a draft has not. */
export class DraftUnsupportedError extends Error {
  constructor(what: string) {
    super(`${what} is not available while a draft is open`);
    this.name = "DraftUnsupportedError";
  }
}
