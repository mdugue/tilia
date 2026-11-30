/** A layout request was replaced by a newer one before it finished. */
export class LayoutCancelledError extends Error {
  constructor() {
    super("Layout request was superseded");
    this.name = "LayoutCancelledError";
  }
}
