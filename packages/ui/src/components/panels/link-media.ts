import {
  detectVideoCodec,
  importMedia,
  linkMedia,
  targetKey,
} from "@tilia/core";
import type { PickedFile } from "@tilia/core";
import { useState } from "react";

import { run } from "../../lib/run";
import {
  mutate,
  refresh,
  useOpenProject,
  usePlatform,
  useSnapshot,
  useTreeStore,
} from "../../state/app";
import { pickMediaFiles } from "../../views/media/pick";
import { createPlaybackCopiesInBackground } from "../../views/media/playback-copy";
import type { Target } from "./target-label";

/**
 * Lets the user pick files, takes them into the project and links them to
 * one record. `add` resolves to the ids that were newly linked.
 */
export const useLinkMedia = (
  target: Target
): { busy: boolean; add: () => Promise<string[]> } => {
  const snapshot = useSnapshot();
  const platform = usePlatform();
  const project = useOpenProject();
  const store = useTreeStore();
  const [busy, setBusy] = useState(false);
  const links =
    snapshot.mediaLinksByTarget.get(targetKey(target.kind, target.id)) ?? [];

  const importFiles = async (files: readonly PickedFile[]) => {
    const services = {
      derivatives: platform.derivatives,
      files: project.media,
      store,
    };
    const linked = new Set(links.map((link) => link.mediaId));
    const added: string[] = [];
    const hevcIds: string[] = [];
    for (const file of files) {
      const { deduplicated, mediaId } = await importMedia(services, file);
      if (!deduplicated && detectVideoCodec(file.bytes) === "hevc") {
        hevcIds.push(mediaId);
      }
      if (!linked.has(mediaId)) {
        linked.add(mediaId);
        added.push(mediaId);
      }
    }
    // The files are stored at once, past the draft of an edit page: the
    // tree has to know them before the draft can link them.
    await refresh();
    await mutate((tx) => {
      for (const [index, mediaId] of added.entries()) {
        linkMedia(
          tx,
          mediaId,
          { id: target.id, kind: target.kind },
          { sortOrder: links.length + index }
        );
      }
    });
    if (platform.kind === "desktop") {
      void createPlaybackCopiesInBackground(services, hevcIds);
    }
    return added;
  };

  const add = async (): Promise<string[]> => {
    setBusy(true);
    const added = await run(async () => {
      const files = await pickMediaFiles(platform.files);
      return files.length > 0 ? await importFiles(files) : [];
    });
    setBusy(false);
    return added ?? [];
  };

  return { add, busy };
};
