import type { PosterLayout } from "./layout";
import { ERAS } from "./timeline";
import type { EraId } from "./timeline";
import type { UmfeldEntry } from "./umfeld";

/** Where the words of a drawing come from: the page's language and tree. */
export interface ArtWords {
  /** Over the stems without a year. */
  undated: string;
  era: (id: EraId) => string;
  /** What someone on the Umfeld ring is to the person in the middle. */
  role: (entry: UmfeldEntry, middle: string) => string;
}

/**
 * The words a drawing looks up itself, as data, so that it can be made
 * where the page's language and tree are not at hand (the worker that draws
 * a poster). Names and years are not among them: a layout carries those of
 * everyone on it, as printed.
 */
export interface ArtWordsData {
  undated: string;
  eras: Readonly<Record<EraId, string>>;
  /** By the key of the ring's entry. */
  roles: ReadonlyMap<string, string>;
}

/** The words the drawing of `layout` will ask for. */
export const artWordsData = (
  words: ArtWords,
  layout: PosterLayout
): ArtWordsData => {
  const roles = new Map<string, string>();
  const middle = layout.fan?.centre.personId;
  if (middle) {
    for (const entry of layout.umfeld?.entries ?? []) {
      roles.set(entry.key, words.role(entry, middle));
    }
  }
  const eras: Record<string, string> = {};
  for (const { id } of ERAS) {
    eras[id] = words.era(id);
  }
  return {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- filled for every era just above
    eras: eras as Record<EraId, string>,
    roles,
    undated: words.undated,
  };
};
