import { detectVideoCodec, mediaItems, stageMedia } from "@tilia/core";
import type { MediaImport, StagedMedia, Tx } from "@tilia/core";

import {
  filesSettled,
  isDrafting,
  mutate,
  useApp,
  useOpenProject,
  usePlatform,
  useTreeStore,
} from "../../state/app";
import { createPlaybackCopiesInBackground } from "./playback-copy";

/** An item of the tree on screen, stored or not, that holds these bytes. */
const shownWith = (sha256: string): string | null => {
  for (const item of useApp.getState().snapshot?.media.values() ?? []) {
    if (item.sha256 === sha256) {
      return item.id;
    }
  }
  return null;
};

/**
 * Takes files into the project where a record is on screen. Their bytes
 * are kept at once, but the catalogue rows are written like everything
 * else (`mutate`): on an edit page they join its draft, so Cancel leaves
 * no file behind. `also` writes what belongs to the files, their links, in
 * the same step. Resolves to the item of each file, in the order given;
 * a file the project has already is that item.
 */
export const useTakeIn = (): ((
  files: readonly MediaImport[],
  also?: (tx: Tx, mediaIds: readonly string[]) => void
) => Promise<string[]>) => {
  const platform = usePlatform();
  const project = useOpenProject();
  const store = useTreeStore();
  return async (files, also) => {
    const services = {
      derivatives: platform.derivatives,
      files: project.media,
      store,
    };
    await filesSettled();
    const staged: StagedMedia[] = [];
    for (const file of files) {
      staged.push(await stageMedia(services, file, shownWith));
    }
    const ids = await mutate((tx) => {
      // The same file twice in one go is one item.
      const fresh = new Map<string, string>();
      const mediaIds = staged.map((media) => {
        if (media.deduplicated) {
          return media.mediaId;
        }
        const id = fresh.get(media.sha256) ?? tx.insert(mediaItems, media.row);
        fresh.set(media.sha256, id);
        return id;
      });
      also?.(tx, mediaIds);
      return mediaIds;
    });
    // A copy for playback needs the stored item; an item of a draft gets
    // its copy where the video is shown.
    if (platform.kind === "desktop" && !isDrafting()) {
      const hevcIds = ids.filter((_id, index) => {
        const file = files[index];
        return (
          staged[index]?.deduplicated === false &&
          file !== undefined &&
          detectVideoCodec(file.bytes) === "hevc"
        );
      });
      void createPlaybackCopiesInBackground(services, hevcIds);
    }
    return ids;
  };
};
