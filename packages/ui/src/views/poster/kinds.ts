/** What a poster can be, and the part of the family it shows. */
export type PosterKind = "tree" | "fan" | "stems" | "timeline";
export type PosterPart = "ancestors" | "descendants" | "both" | "everyone";

export const POSTER_KINDS: readonly PosterKind[] = [
  "tree",
  "fan",
  "stems",
  "timeline",
];

/** The parts each kind can show, the first one where it starts. */
export const POSTER_PARTS: Record<PosterKind, readonly PosterPart[]> = {
  fan: ["ancestors", "descendants", "both"],
  stems: ["everyone"],
  timeline: ["ancestors", "descendants", "everyone"],
  tree: ["ancestors", "descendants", "both", "everyone"],
};
