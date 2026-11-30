import type { Rng } from "../kit/prng";
import type { PersonInfo } from "../model";
import type { PortraitAgeGroup, PortraitAsset } from "../options";

/*
 * Assigns the real portrait pictures of a `PortraitProvider` to persons.
 * Only the descriptions of the pictures are needed here, so the choice is
 * pure and seeded: the same tree and the same list give the same result.
 *
 * Showcase persons get the fitting picture that was used least so far, so
 * that their faces differ as long as the pool lasts. The procedural mass
 * draws from the pool at random, and less often the further back a person
 * lived: a painted portrait was a luxury and early photographs were rare.
 */

export type PortraitChoice =
  | { kind: "photo"; asset: PortraitAsset }
  /** Nothing fits: keep the generated drawing. */
  | { kind: "generated" }
  /** This person has no portrait at all. */
  | { kind: "none" };

export interface PortraitSitting {
  person: PersonInfo;
  /** Age and year at which the portrait shows the person. */
  age: number;
  year: number;
  rng: Rng;
}

export type PortraitPicker = (sitting: PortraitSitting) => PortraitChoice;

const CHILD_UNTIL = 14;
const SENIOR_FROM = 58;

export const portraitAgeGroupOf = (age: number): PortraitAgeGroup => {
  if (age < CHILD_UNTIL) {
    return "child";
  }
  return age < SENIOR_FROM ? "adult" : "senior";
};

/** Share of the planned portraits of the mass that exist, by year. */
const ERA_SHARES: readonly { before: number; share: number }[] = [
  { before: 1840, share: 0.25 },
  { before: 1880, share: 0.6 },
  { before: 1920, share: 0.85 },
];

const eraShareOf = (year: number): number =>
  ERA_SHARES.find((era) => year < era.before)?.share ?? 1;

const fits = (asset: PortraitAsset, sitting: PortraitSitting): boolean =>
  asset.sex === sitting.person.sex &&
  asset.ageGroup === portraitAgeGroupOf(sitting.age) &&
  sitting.year >= asset.fromYear &&
  sitting.year <= asset.toYear;

const leastUsed = (
  candidates: readonly PortraitAsset[],
  uses: ReadonlyMap<string, number>
): PortraitAsset[] => {
  const counts = candidates.map((asset) => uses.get(asset.id) ?? 0);
  const fewest = Math.min(...counts);
  return candidates.filter((_asset, index) => counts[index] === fewest);
};

/**
 * A picker over `list`. It keeps count of the pictures it gave to showcase
 * persons, so one picker serves exactly one tree. With `everyone` all
 * persons are treated like showcase persons (the small demo).
 */
export const createPortraitPicker = (
  list: readonly PortraitAsset[],
  everyone = false
): PortraitPicker => {
  const sorted = list.toSorted((left, right) =>
    left.id < right.id ? -1 : Number(left.id > right.id)
  );
  const uses = new Map<string, number>();
  return (sitting) => {
    const rng = sitting.rng.fork("photo");
    const showcase = everyone || sitting.person.showcase;
    if (!(showcase || rng.chance(eraShareOf(sitting.year)))) {
      return { kind: "none" };
    }
    const candidates = sorted.filter((asset) => fits(asset, sitting));
    if (candidates.length === 0) {
      return { kind: "generated" };
    }
    if (!showcase) {
      return { asset: rng.pick(candidates), kind: "photo" };
    }
    const asset = rng.pick(leastUsed(candidates, uses));
    uses.set(asset.id, (uses.get(asset.id) ?? 0) + 1);
    return { asset, kind: "photo" };
  };
};
