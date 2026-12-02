import { childSlot } from "./implex";

export type SlotMove = "parent" | "child" | "previous" | "next";

const HALF = 2;
/** The slot of the person a chart is built around. */
export const ROOT_SOSA = 1;

/** The generation of a slot: 0 for the root, 1 for the parents. */
export const slotGeneration = (sosa: number): number =>
  Math.floor(Math.log2(sosa));

const sideways = (
  sosa: number,
  step: 1 | -1,
  exists: (sosa: number) => boolean
): number => {
  const first = HALF ** slotGeneration(sosa);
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
    return [sosa * HALF, sosa * HALF + 1].find(exists) ?? sosa;
  }
  if (move === "child") {
    return sosa > 1 ? childSlot(sosa) : sosa;
  }
  return sideways(sosa, move === "next" ? 1 : -1, exists);
};
