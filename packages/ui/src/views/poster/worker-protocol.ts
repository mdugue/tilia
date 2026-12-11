import type { TreeSnapshot } from "@urahn/core";

import type { PosterLayout, PosterOptions } from "./layout";
import type { PosterWordsData } from "./words";

/**
 * What the poster asks its worker: a layout, of this tree, in these words.
 * Tree and words are sent only when they changed; the worker keeps the
 * last of each.
 */
export interface PosterRequest {
  id: number;
  snapshot?: TreeSnapshot;
  options: Omit<PosterOptions, "words">;
  words?: PosterWordsData;
}

/** How far it has come, the layout, or why there is none. */
export type PosterReply =
  | { id: number; kind: "progress"; share: number }
  | { id: number; kind: "done"; layout: PosterLayout }
  | { id: number; kind: "failed"; message: string };
