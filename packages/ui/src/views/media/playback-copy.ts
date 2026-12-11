import { toast } from "@ui-sdk/react/toast";
import { createPlaybackCopy } from "@urahn/core";
import type { MediaServices } from "@urahn/core";

import { i18n } from "../../i18n";
import { reportError } from "../../lib/error-reports";
import { startLongWork } from "../../lib/long-work";
import { knownProblemOf, problemText } from "../../lib/problem";
import { refresh } from "../../state/app";

const PERCENT = 100;

/**
 * The words for a cause the app knows; anything else is not shown in its
 * technical text but goes into an error report.
 */
const problemOf = (error: unknown): string | undefined => {
  const known = knownProblemOf(error);
  if (known) {
    return problemText(known).text;
  }
  console.error(error);
  reportError(error, "action");
  return undefined;
};

const percentOf = (fraction: number): number =>
  Math.round(Math.min(Math.max(fraction, 0), 1) * PERCENT);

/**
 * Creates playback copies for freshly imported HEVC videos without blocking
 * the UI: one loading toast with the progress, then the outcome. Used by
 * the desktop app, where a converter comes with the system.
 */
export const createPlaybackCopiesInBackground = async (
  services: MediaServices,
  mediaIds: readonly string[]
): Promise<void> => {
  if (mediaIds.length === 0 || !services.derivatives?.derive) {
    return;
  }
  const title = i18n.t("media:playback.background", {
    count: mediaIds.length,
  });
  const id = toast.loading(title);
  const longWork = startLongWork();
  let created = 0;
  try {
    for (const [index, mediaId] of mediaIds.entries()) {
      const result = await createPlaybackCopy(services, mediaId, {
        onProgress: (fraction) => {
          const done = (index + fraction) / mediaIds.length;
          toast.update(id, { title: `${title} ${percentOf(done)} %` });
          longWork.report(done);
        },
      });
      if (result.status === "unavailable") {
        // No converter on this machine: nothing to announce, the preview
        // explains it when the video cannot be played.
        break;
      }
      created += result.status === "created" ? 1 : 0;
    }
  } catch (error) {
    longWork.end();
    toast.update(id, {
      description: problemOf(error),
      title: i18n.t("media:playback.failed"),
      type: "error",
    });
    return;
  }
  if (created === 0) {
    longWork.end();
    toast.dismiss(id);
    return;
  }
  await refresh();
  const done = i18n.t("media:playback.done", { count: created });
  longWork.end({ title: done });
  toast.update(id, { title: done, type: "success" });
};
