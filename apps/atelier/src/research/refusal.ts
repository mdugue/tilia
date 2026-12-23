/** Why the model's provider turned a search away: the key, or its credit. */
export type ResearchRefusal = "key" | "credit";

/** A search that failed for a reason the owner of the key can mend. */
export class ResearchRefusedError extends Error {
  override name = "ResearchRefusedError";
  readonly refusal: ResearchRefusal;

  constructor(refusal: ResearchRefusal) {
    super(`The model's provider refused the search: ${refusal}.`);
    this.refusal = refusal;
  }
}
