import { detectVideoCodec, mediaItems, stageMedia } from "@tilia/core";
import type { MediaImport, MediaServices, StagedMedia, Tx } from "@tilia/core";

import {
  draftSession,
  dropFilesTakenIn,
  filesSettled,
  isDrafting,
  mutate,
  useApp,
  useOpenProject,
  usePlatform,
  useTreeStore,
  whileFilesArrive,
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

type Also = (tx: Tx, mediaIds: readonly string[]) => void;

interface TakeInOptions {
  also?: Also;
  /** Whether a video the app cannot play gets a copy it can (desktop). */
  playbackCopies: boolean;
}

const takeIn = async (
  services: MediaServices,
  files: readonly MediaImport[],
  { also, playbackCopies }: TakeInOptions
): Promise<string[]> => {
  const session = draftSession();
  await filesSettled();
  const staged: StagedMedia[] = [];
  // Only a page that was being edited can be gone: without one the files
  // are stored as they come.
  const pageGone = (): boolean =>
    session !== null && draftSession() !== session;
  for (const file of files) {
    if (pageGone()) {
      break;
    }
    staged.push(await stageMedia(services, file, shownWith));
  }
  if (pageGone()) {
    // Whatever is open now did not ask for these files. Bytes that
    // something on screen shows by now are its own.
    dropFilesTakenIn(
      staged.flatMap((media) =>
        media.deduplicated || shownWith(media.sha256) !== null
          ? []
          : [{ extension: media.row.fileExtension, sha256: media.sha256 }]
      )
    );
    return [];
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
  if (playbackCopies && !isDrafting()) {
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

/**
 * `takeIn` as one piece of work Save waits for. On its own for the tests;
 * a view takes `useTakeIn`.
 */
export const takeInFiles = async (
  services: MediaServices,
  files: readonly MediaImport[],
  options: TakeInOptions
): Promise<string[]> =>
  await whileFilesArrive(takeIn(services, files, options));

/**
 * Takes files into the project where a record is on screen. Their bytes
 * are kept at once, but the catalogue rows are written like everything
 * else (`mutate`): on an edit page they join its draft, so Cancel leaves
 * no file behind. `also` writes what belongs to the files, their links, in
 * the same step. Resolves to the item of each file, in the order given;
 * a file the project has already is that item.
 *
 * Reading a large file in takes a while. Save waits for it
 * (`filesArrived`); when the page is gone by then (Cancel), the file has
 * no draft to join and is let go: nothing is written, and the result is
 * empty.
 */
export const useTakeIn = (): ((
  files: readonly MediaImport[],
  also?: Also
) => Promise<string[]>) => {
  const platform = usePlatform();
  const project = useOpenProject();
  const store = useTreeStore();
  return async (files, also) =>
    await takeInFiles(
      { derivatives: platform.derivatives, files: project.media, store },
      files,
      { also, playbackCopies: platform.kind === "desktop" }
    );
};
