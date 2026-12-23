import { createRng, hashText } from "../demo/kit/prng";

/** A figure that may be shown, and how much it deserves the place. */
export interface Candidate {
  key: string;
  /** Above 0; a figure twice as remarkable is drawn about twice as often. */
  weight: number;
}

const draw = (
  candidates: readonly Candidate[],
  count: number,
  seed: string
): string[] => {
  const random = createRng(hashText(seed)).next;
  const left = [...candidates];
  const drawn: string[] = [];
  while (drawn.length < count && left.length > 0) {
    const total = left.reduce((sum, candidate) => sum + candidate.weight, 0);
    let point = random() * total;
    let index = 0;
    while (index < left.length - 1) {
      point -= left[index]?.weight ?? 0;
      if (point <= 0) {
        break;
      }
      index += 1;
    }
    const [chosen] = left.splice(index, 1);
    if (chosen) {
      drawn.push(chosen.key);
    }
  }
  return drawn;
};

/** Tries for a choice that differs from yesterday's before giving up. */
const REDRAWS = 8;

const sameSet = (left: readonly string[], right: readonly string[]): boolean =>
  left.length === right.length && left.every((key) => right.includes(key));

export interface PickOptions {
  /** How many to draw. */
  count: number;
  /** What makes the draw differ between projects, e.g. the project id. */
  seed: string;
  /** The day as a whole number (a Julian Day Number). */
  day: number;
  /** Keys that come first, whatever the draw says (figures that changed). */
  first?: readonly string[];
}

/**
 * The figures of a day: drawn by weight, but from a seed made of the day
 * and the project, so every device and every reload shows the same ones
 * until the next day, without anything stored or any server. Where there
 * is more to choose from, a day draws again rather than show the same set
 * as the day before.
 */
export const pickOfDay = (
  candidates: readonly Candidate[],
  { count, day, first = [], seed }: PickOptions
): string[] => {
  const known = new Set(candidates.map((candidate) => candidate.key));
  const leading = first.filter((key) => known.has(key)).slice(0, count);
  const rest = candidates.filter(
    (candidate) => !leading.includes(candidate.key)
  );
  const wanted = count - leading.length;
  const yesterday = draw(rest, wanted, `${seed}:${day - 1}`);
  let today = draw(rest, wanted, `${seed}:${day}`);
  for (
    let again = 1;
    again <= REDRAWS && rest.length > wanted && sameSet(today, yesterday);
    again += 1
  ) {
    today = draw(rest, wanted, `${seed}:${day}:${again}`);
  }
  return [...leading, ...today];
};

export interface ShuffleOptions {
  /** How many to draw. */
  count: number;
  /** What makes the draw differ between projects, e.g. the project id. */
  seed: string;
  /** How often the figures were shuffled; each turn gives another draw. */
  turn: number;
  /** The keys shown now, which give way to the others where they can. */
  shown: readonly string[];
}

/**
 * Other figures when asked for them: first from those not shown now, by
 * weight, and only where too few are left from the ones just shown. The
 * same turn always gives the same draw.
 */
export const pickAgain = (
  candidates: readonly Candidate[],
  { count, seed, shown, turn }: ShuffleOptions
): string[] => {
  const fresh = candidates.filter(
    (candidate) => !shown.includes(candidate.key)
  );
  const drawn = draw(fresh, count, `${seed}:turn:${turn}`);
  if (drawn.length === count) {
    return drawn;
  }
  const back = candidates.filter((candidate) => shown.includes(candidate.key));
  return [
    ...drawn,
    ...draw(back, count - drawn.length, `${seed}:back:${turn}`),
  ];
};
