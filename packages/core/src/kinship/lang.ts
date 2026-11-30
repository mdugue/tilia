/** Grammatical form of a term, driven by B's sex (X / U => neutral). */
export type Form = "m" | "f" | "n";

/** Modifier woven into a lineage term. */
export type TermExtra = "half" | "step" | "adopted" | "foster" | "in-law";

/** Non-biological parent relations that qualify a relationship. */
export type Qualifier = "adopted" | "foster" | "step" | "guardian";

/** `[male, female, neutral]`; `null` = no neutral word, use "male/female". */
export type Stem = readonly [string, string, string | null];

export const pickForm = (
  stem: Stem,
  form: Form,
  decorate: (word: string) => string
): string => {
  const [male, female, neutral] = stem;
  if (form === "m") {
    return decorate(male);
  }
  if (form === "f") {
    return decorate(female);
  }
  return neutral === null
    ? `${decorate(male)}/${decorate(female)}`
    : decorate(neutral);
};

export interface Lang {
  self: string;
  guardian: string;
  ward: string;
  partner: (form: Form, married: boolean) => string;
  /** What B is to A for `up` generations up and `down` generations down. */
  lineage: (
    up: number,
    down: number,
    form: Form,
    extra: TermExtra | null
  ) => string;
  /** Partner's sibling's partner. */
  coInLaw: (form: Form) => string;
  byMarriage: (term: string) => string;
  qualifier: Record<Qualifier, string>;
}
