import type { Locale } from "@urahn/core";

import { ERAS } from "./timeline";
import type { EraId } from "./timeline";

/** Where the words of a drawing come from: the page's language and tree. */
export interface ArtWords {
  /** Over the stems without a year. */
  undated: string;
  era: (id: EraId) => string;
  /** The language the years on an axis are written in. */
  locale: Locale;
}

/**
 * The words a drawing looks up itself, as data, so that it can be made
 * where the page's language and tree are not at hand (the worker that draws
 * a poster). Names, years and roles are not among them: a layout carries
 * those of everyone on it, as printed.
 */
export interface ArtWordsData {
  undated: string;
  eras: Readonly<Record<EraId, string>>;
  locale: Locale;
}

/** The words any drawing asks for. */
export const artWordsData = (words: ArtWords): ArtWordsData => {
  const eras: Record<string, string> = {};
  for (const { id } of ERAS) {
    eras[id] = words.era(id);
  }
  return {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- filled for every era just above
    eras: eras as Record<EraId, string>,
    locale: words.locale,
    undated: words.undated,
  };
};
