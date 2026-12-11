import { Button } from "@ui-sdk/react/button";
import {
  Progress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
  ProgressValue,
} from "@ui-sdk/react/progress";
import { createPlaybackCopy } from "@urahn/core";
import type { MediaItem } from "@urahn/core";
import { useEffect, useRef, useState } from "react";

import { useTranslation } from "../../i18n";
import { reportError } from "../../lib/error-reports";
import { startLongWork } from "../../lib/long-work";
import { knownProblemOf, problemText } from "../../lib/problem";
import { storesNow } from "../../lib/run";
import {
  refresh,
  useOpenProject,
  usePlatform,
  useTreeStore,
} from "../../state/app";

const PERCENT = 100;

type CopyState =
  | { status: "idle" }
  /** `progress` is a fraction 0..1, `null` while it is unknown. */
  | { status: "running"; progress: number | null }
  | { status: "unavailable" }
  /** `problem` says a cause the app knows; anything else is reported. */
  | { status: "failed"; problem: string | null };

/** The words for a known cause; an unknown one goes into an error report. */
const problemOf = (error: unknown): string | null => {
  const known = knownProblemOf(error);
  if (known) {
    return problemText(known).text;
  }
  console.error(error);
  reportError(error, "action");
  return null;
};

/** Runs `createPlaybackCopy` for one item, with progress and cancel. */
const usePlaybackCopy = (item: MediaItem) => {
  const store = useTreeStore();
  const project = useOpenProject();
  const platform = usePlatform();
  const [state, setState] = useState<CopyState>({ status: "idle" });
  const controller = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      controller.current?.abort();
    },
    []
  );

  const start = async () => {
    // The copy is stored with its item at once, which an edit page cannot do.
    if (!storesNow()) {
      return;
    }
    const running = new AbortController();
    controller.current = running;
    const longWork = startLongWork();
    setState({ progress: null, status: "running" });
    try {
      const result = await createPlaybackCopy(
        { derivatives: platform.derivatives, files: project.media, store },
        item.id,
        {
          onProgress: (progress) => {
            if (!running.signal.aborted) {
              setState({ progress, status: "running" });
              longWork.report(progress);
            }
          },
          signal: running.signal,
        }
      );
      if (running.signal.aborted) {
        longWork.end();
        return;
      }
      if (result.status === "created" || result.status === "existing") {
        // The preview switches to the copy with the new snapshot.
        await refresh();
      }
      setState(
        result.status === "unavailable"
          ? { status: "unavailable" }
          : { status: "idle" }
      );
    } catch (error) {
      if (!running.signal.aborted) {
        setState({ problem: problemOf(error), status: "failed" });
      }
    }
    longWork.end();
  };

  const cancel = () => {
    controller.current?.abort();
    setState({ status: "idle" });
  };

  return { cancel, start, state };
};

/**
 * "Create playback copy" for a video this engine cannot play: the button,
 * then progress with cancel, or a plain statement when no converter exists.
 */
export const PlaybackCopyOffer = ({ item }: { item: MediaItem }) => {
  const { t } = useTranslation("media");
  const { kind } = usePlatform();
  const { cancel, start, state } = usePlaybackCopy(item);

  if (state.status === "running") {
    return (
      <div className="flex w-full max-w-sm flex-col items-center gap-2">
        <Progress
          className="w-full"
          value={state.progress === null ? null : state.progress * PERCENT}
        >
          <ProgressLabel>{t("playback.creating")}</ProgressLabel>
          <ProgressValue />
          <ProgressTrack>
            <ProgressIndicator />
          </ProgressTrack>
        </Progress>
        <Button data-variant="ghost" onClick={cancel}>
          {t("common:actions.cancel")}
        </Button>
      </div>
    );
  }
  if (state.status === "unavailable") {
    return (
      <output className="text-foreground block">
        {t(`playback.unavailable.${kind}`)}
      </output>
    );
  }
  return (
    <div className="flex flex-col items-center gap-2">
      {state.status === "failed" ? (
        <output className="text-muted-foreground block">
          {t("playback.failed")}
          {state.problem ? ` ${state.problem}` : null}
        </output>
      ) : null}
      <Button
        data-variant="solid"
        onClick={() => {
          void start();
        }}
      >
        {t("playback.create")}
      </Button>
    </div>
  );
};
