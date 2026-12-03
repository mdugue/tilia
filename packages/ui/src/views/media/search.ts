import { originalMedia } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import { searchKey } from "../../lib/search";
import type { SearchEntry } from "../../lib/search";
import { fact, ORIGIN, recordName, remarkReader } from "../../lib/search-texts";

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
  return originalMedia(snapshot.media.values()).map((item): SearchEntry => {
    const names = [
      ...fact(ORIGIN.name, item.title),
      ...fact(ORIGIN.file, item.originalName),
    ];
    const links = snapshot.mediaLinksByMedia.get(item.id) ?? [];
    return {
      id: item.id,
      nameKey: searchKey(names.map((name) => name.text).join(" ")),
      names,
      shownKey: "",
      // A tile without a title shows the file name.
      shownNameKey: searchKey(item.title || item.originalName || ""),
      texts: [
        ...fact(ORIGIN.description, item.description),
        ...fact(ORIGIN.transcription, item.transcription),
        ...links.flatMap((link) =>
          fact(
            ORIGIN.linked,
            recordName(snapshot, link.targetKind, link.targetId)
          )
        ),
        ...remarksOf("media", item.id),
      ],
    };
  });
};
