import type { NameStyle } from "@urahn/core";

import type { PosterLayout } from "./layout";
import { ERAS } from "./timeline";
import type { EraId } from "./timeline";
import type { UmfeldEntry } from "./umfeld";

/**
 * The words a drawing looks up itself: handed to it, so the same drawing
 * can be made where the page's language and tree are not at hand (the
 * worker that draws a poster).
 */
export interface ArtWords {
  /** Over the stems without a year. */
  undated: string;
  era: (id: EraId) => string;
  name: (personId: string, style: NameStyle) => string;
  /** "1878–1941". */
  years: (personId: string) => string;
  /** What someone on the Umfeld ring is to the person in the middle. */
  role: (entry: UmfeldEntry, middle: string) => string;
}

/** `ArtWords` as plain data: what the drawing of `layout` will ask for. */
export interface ArtWordsData {
  undated: string;
  eras: Readonly<Record<EraId, string>>;
  nameStyle: NameStyle;
  names: ReadonlyMap<string, string>;
  shortNames: ReadonlyMap<string, string>;
  years: ReadonlyMap<string, string>;
  /** By the key of the ring's entry. */
  roles: ReadonlyMap<string, string>;
}

/** Only a tree's boxes look names up; the other kinds carry theirs. */
export const artWordsData = (
  words: ArtWords,
  layout: PosterLayout,
  nameStyle: NameStyle
): ArtWordsData => {
  const names = new Map<string, string>();
  const shortNames = new Map<string, string>();
  const years = new Map<string, string>();
  for (const box of layout.boxes) {
    names.set(box.personId, words.name(box.personId, nameStyle));
    years.set(box.personId, words.years(box.personId));
    for (const partnerId of box.partners) {
      shortNames.set(partnerId, words.name(partnerId, "short"));
      years.set(partnerId, words.years(partnerId));
    }
  }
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
    nameStyle,
    names,
    roles,
    shortNames,
    undated: words.undated,
    years,
  };
};

export const artWordsFrom = (data: ArtWordsData): ArtWords => ({
  era: (id) => data.eras[id],
  // A partner stands only among the short names, also when every name is
  // short: both lists are asked, the one of the style first.
  name: (personId, style) => {
    const [first, second] =
      style === data.nameStyle
        ? [data.names, data.shortNames]
        : [data.shortNames, data.names];
    return first.get(personId) ?? second.get(personId) ?? "";
  },
  role: (entry) => data.roles.get(entry.key) ?? "",
  undated: data.undated,
  years: (personId) => data.years.get(personId) ?? "",
});
