/*
 * Seeded pseudo-random numbers for the demo generators. Nothing here may
 * use `Math.random()`: the same seed has to give the same tree.
 */

const UINT32 = 4_294_967_296;
const MULBERRY_INCREMENT = 0x6d_2b_79_f5;
const FNV_OFFSET = 0x81_1c_9d_c5;
const FNV_PRIME = 0x01_00_01_93;

export interface Rng {
  /** Uniform in [0, 1). */
  next: () => number;
  /** Uniform integer in [min, max], both inclusive. */
  int: (min: number, max: number) => number;
  /** True with the given probability. */
  chance: (probability: number) => boolean;
  pick: <T>(items: readonly T[]) => T;
  /** An independent stream derived from this seed and a label. */
  fork: (label: string) => Rng;
}

/** FNV-1a over the UTF-16 code units; stable across platforms. */
export const hashText = (text: string, seed = FNV_OFFSET): number => {
  let hash = seed >>> 0;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.codePointAt(index) ?? 0;
    hash = Math.imul(hash, FNV_PRIME) >>> 0;
  }
  return hash;
};

export const createRng = (seed: number): Rng => {
  let state = seed >>> 0;
  const draw = (): number => {
    state = (state + MULBERRY_INCREMENT) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / UINT32;
  };
  const int = (min: number, max: number): number =>
    min + Math.floor(draw() * (max - min + 1));
  const pick = <T>(items: readonly T[]): T => {
    const item = items[Math.floor(draw() * items.length)];
    if (item === undefined) {
      throw new Error("Cannot pick from an empty list");
    }
    return item;
  };
  return {
    chance: (probability) => draw() < probability,
    fork: (label) => createRng(hashText(label, seed >>> 0)),
    int,
    next: draw,
    pick,
  };
};
