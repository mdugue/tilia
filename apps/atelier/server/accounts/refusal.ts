/**
 * Why a tree was not read or changed. `not-found`: it does not exist or
 * belongs to somebody else, which is the same answer. `changed-elsewhere`:
 * somebody stored a change since the browser last read it. `not-allowed`:
 * the statement has no business in a tree.
 */
export type TreeRefusal = "changed-elsewhere" | "not-allowed" | "not-found";

export class TreeRefusedError extends Error {
  override name = "TreeRefusedError";
  readonly refusal: TreeRefusal;

  constructor(refusal: TreeRefusal) {
    super(refusal);
    this.refusal = refusal;
  }
}
