import type { TreeSnapshot } from "@urahn/core";

import type { PosterLayout } from "./layout";
import type { PosterWordsData } from "./words";
import type { PosterReply, PosterRequest } from "./worker-protocol";

/*
 * Lays out a large poster in a worker, so the page stays responsive and can
 * show how far it has come. Only the latest request counts: a new one while
 * the worker is busy stops it and starts afresh, since a layout cannot be
 * interrupted from outside.
 */
let worker: Worker | null = null;
/** The tree and the words the worker holds. */
let sent: { snapshot: TreeSnapshot; words: PosterWordsData } | null = null;
let nextId = 1;
let current: {
  id: number;
  onProgress: (share: number) => void;
  resolve: (layout: PosterLayout | null) => void;
  reject: (error: Error) => void;
} | null = null;

/** Ends the worker, and with it the tree it holds. */
const stop = (): void => {
  worker?.terminate();
  worker = null;
  sent = null;
};

const settle = ({ data }: MessageEvent<PosterReply>): void => {
  if (!current || data.id !== current.id) {
    return;
  }
  if (data.kind === "progress") {
    current.onProgress(data.share);
    return;
  }
  const { resolve, reject } = current;
  current = null;
  if (data.kind === "done") {
    resolve(data.layout);
  } else {
    reject(new Error(data.message));
  }
};

const start = (): Worker => {
  const created = new Worker(new URL("poster.worker.ts", import.meta.url), {
    type: "module",
  });
  created.addEventListener("message", settle);
  created.addEventListener("error", (event) => {
    const failed = current;
    current = null;
    stop();
    failed?.reject(new Error(event.message || "The poster worker failed"));
  });
  return created;
};

/** Drops the running layout, if any; its promise settles with `null`. */
export const cancelLayout = (): void => {
  if (!current) {
    return;
  }
  current.resolve(null);
  current = null;
  stop();
};

/** Lets go of the worker and the tree it holds (the poster was left). */
export const releaseLayoutWorker = (): void => {
  cancelLayout();
  stop();
};

/** The layout, or `null` when a newer request took its place. */
export const layoutInWorker = async (
  {
    snapshot,
    words,
    options,
  }: Omit<PosterRequest, "id" | "snapshot" | "words"> & {
    snapshot: TreeSnapshot;
    words: PosterWordsData;
  },
  onProgress: (share: number) => void
): Promise<PosterLayout | null> => {
  cancelLayout();
  worker ??= start();
  const id = nextId;
  nextId += 1;
  // oxlint-disable-next-line promise/avoid-new -- bridges the worker's message protocol to a promise
  const done = new Promise<PosterLayout | null>((resolve, reject) => {
    current = { id, onProgress, reject, resolve };
  });
  const message: PosterRequest = {
    id,
    options,
    snapshot: snapshot === sent?.snapshot ? undefined : snapshot,
    words: words === sent?.words ? undefined : words,
  };
  // oxlint-disable-next-line unicorn/require-post-message-target-origin -- Worker.postMessage has no target origin
  worker.postMessage(message);
  sent = { snapshot, words };
  return await done;
};
