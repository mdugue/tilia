import { displayName, originalMedia, placeLabel } from "@urahn/core";
import type { MediaLink, TreeSnapshot } from "@urahn/core";

import { partnerSlots } from "../../components/editors/family-label";
import { fact, searchEntry } from "../../lib/search";
import type { SearchEntry } from "../../lib/search";
import { remarkReader } from "../../lib/search-texts";
import { mediaTitleOf } from "./thumb";

/**
 * The name of the record a file is linked to, for the kinds that have one
 * of their own: a person, the partners of a family, a place, a source.
 */
const linkedName = (
  snapshot: TreeSnapshot,
  { targetKind, targetId }: MediaLink
): string => {
  if (targetKind === "person") {
    return snapshot.persons.has(targetId)
      ? displayName(snapshot, targetId)
      : "";
  }
  if (targetKind === "family") {
    return partnerSlots(snapshot, targetId)
      .filter((personId) => personId !== null)
      .map((personId) => displayName(snapshot, personId))
      .join(" ∞ ");
  }
  if (targetKind === "place") {
    return placeLabel(snapshot, targetId, 2);
  }
  return targetKind === "source"
    ? (snapshot.sources.get(targetId)?.title ?? "")
    : "";
};

/**
 * What the media register is searched by: title and file name, the
 * description, the transcription, the records a file is linked to, and the
 * notes and findings on it.
 */
export const buildMediaSearchIndex = (
  snapshot: TreeSnapshot
): SearchEntry[] => {
  const remarksOf = remarkReader(snapshot);
  // Playback copies belong to their original, not to the register.
  return originalMedia(snapshot.media.values()).map((item) =>
    searchEntry({
      id: item.id,
      names: [...fact("name", item.title), ...fact("file", item.originalName)],
      shownName: mediaTitleOf(item),
      texts: [
        ...fact("description", item.description),
        ...fact("transcription", item.transcription),
        ...(snapshot.mediaLinksByMedia.get(item.id) ?? []).flatMap((link) =>
          fact("linked", linkedName(snapshot, link))
        ),
        ...remarksOf("media", item.id),
      ],
    })
  );
};
