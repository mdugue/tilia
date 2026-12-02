import { childSlot } from "./implex";

export type SlotMove = "parent" | "child" | "previous" | "next";

const HALF = 2;

const generationOf = (sosa: number): number => Math.floor(Math.log2(sosa));

const sideways = (
  sosa: number,
  step: 1 | -1,
  exists: (sosa: number) => boolean
): number => {
  const first = HALF ** generationOf(sosa);
  const last = first * HALF - 1;
  for (
    let candidate = sosa + step;
    candidate >= first && candidate <= last;
    candidate += step
  ) {
    if (exists(candidate)) {
      return candidate;
    }
  }
  return sosa;
};

const firstExisting = (
  candidates: number[],
  fallback: number,
  exists: (sosa: number) => boolean
): number => candidates.find(exists) ?? fallback;

/**
 * Keyboard movement between ancestor slots. `parent` prefers the father
 * slot (2n), `previous` / `next` walk the same generation and skip slots
 * that are not drawn. Returns `sosa` itself when there is nowhere to go.
 */
export const moveSlot = (
  sosa: number,
  move: SlotMove,
  exists: (sosa: number) => boolean
): number => {
  if (move === "parent") {
    return firstExisting([sosa * HALF, sosa * HALF + 1], sosa, exists);
  }
  if (move === "child") {
    return sosa > 1 ? childSlot(sosa) : sosa;
  }
  return sideways(sosa, move === "next" ? 1 : -1, exists);
};

export const slotGeneration = generationOf;
