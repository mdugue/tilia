import { linkMedia, removeMediaLink, targetKey } from "@urahn/core";
import type { MediaLink, PickedFile } from "@urahn/core";
import { useState } from "react";

import { change, run } from "../../lib/run";
import {
  letGoOfFile,
  usePlatform,
  useSnapshot,
  whileFilesArrive,
} from "../../state/app";
import { readDroppedFiles } from "../../views/media/import";
import { notifyUnsupported, pickMediaFiles } from "../../views/media/pick";
import { useTakeIn } from "../../views/media/take-in";
import type { Target } from "./target-label";

/**
 * Takes a file off a record. A file the page itself took in while it is
 * edited goes with its last link, so Save stores no file nothing shows.
 */
export const unlinkMedia = async (link: MediaLink): Promise<void> => {
  await change((tx) => {
    removeMediaLink(tx, link);
  });
  letGoOfFile(link.mediaId);
};

/**
 * Lets the user pick files, takes them into the project and links them to
 * one record. `add` (picked) and `drop` (dropped or pasted) resolve to the
 * ids that were newly linked.
 */
export const useLinkMedia = (
  target: Target
): {
  busy: boolean;
  add: () => Promise<string[]>;
  drop: (files: File[]) => Promise<string[]>;
} => {
  const snapshot = useSnapshot();
  const platform = usePlatform();
  const takeIn = useTakeIn();
  const [busy, setBusy] = useState(false);
  const links =
    snapshot.mediaLinksByTarget.get(targetKey(target.kind, target.id)) ?? [];

  const importFiles = async (files: readonly PickedFile[]) => {
    const linked = new Set(links.map((link) => link.mediaId));
    const added: string[] = [];
    // The files and their links are one step: stored together, or part of
    // the draft of an edit page together.
    await takeIn(files, (tx, mediaIds) => {
      for (const mediaId of mediaIds) {
        if (!linked.has(mediaId)) {
          linked.add(mediaId);
          linkMedia(
            tx,
            mediaId,
            { id: target.id, kind: target.kind },
            { sortOrder: links.length + added.length }
          );
          added.push(mediaId);
        }
      }
    });
    return added;
  };

  const takeInFrom = async (
    choose: () => Promise<readonly PickedFile[]>
  ): Promise<string[]> => {
    setBusy(true);
    // Save waits for the whole of it, reading the files included.
    const added = await whileFilesArrive(
      run(async () => {
        const files = await choose();
        return files.length > 0 ? await importFiles(files) : [];
      })
    );
    setBusy(false);
    return added ?? [];
  };

  const add = async (): Promise<string[]> =>
    await takeInFrom(async () => await pickMediaFiles(platform.files));

  const drop = async (dropped: File[]): Promise<string[]> =>
    await takeInFrom(async () => {
      const read = await readDroppedFiles(dropped);
      notifyUnsupported(read.unsupported);
      return read.files;
    });

  return { add, busy, drop };
};
