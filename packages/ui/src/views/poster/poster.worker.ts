import type { TreeSnapshot } from "@urahn/core";

import { layoutPoster } from "./layout";
import type { PosterWords } from "./layout";
import { wordsFromData } from "./words";
import type { PosterReply, PosterRequest } from "./worker-protocol";

/** The part of the dedicated worker scope this file uses. */
interface PosterWorkerScope {
  addEventListener: (
    type: "message",
    listener: (event: MessageEvent<PosterRequest>) => void
  ) => void;
  postMessage: (message: PosterReply) => void;
}

// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the DOM lib types `self` as Window; in a worker it is the worker scope
const scope = globalThis as unknown as PosterWorkerScope;

/** Progress is told in steps of this share, not on every fan. */
const STEP = 0.02;

const reply = (message: PosterReply): void => {
  // oxlint-disable-next-line unicorn/require-post-message-target-origin -- a worker scope's postMessage has no target origin
  scope.postMessage(message);
};

let tree: TreeSnapshot | null = null;
let words: PosterWords | null = null;

scope.addEventListener("message", ({ data }) => {
  const { id, options } = data;
  tree = data.snapshot ?? tree;
  words = data.words ? wordsFromData(data.words) : words;
  let told = 0;
  try {
    if (!(tree && words)) {
      throw new Error("The poster worker has no tree or words");
    }
    const layout = layoutPoster(tree, { ...options, words }, (share) => {
      if (share - told >= STEP) {
        told = share;
        reply({ id, kind: "progress", share });
      }
    });
    reply({ id, kind: "done", layout });
  } catch (error) {
    reply({
      id,
      kind: "failed",
      message: error instanceof Error ? error.message : String(error),
    });
  }
});
