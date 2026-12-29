import { findNamed } from "./directory";
import type { Found } from "./directory";

export interface GazetteerTask {
  /** The packed directory. */
  packed: ArrayBuffer;
  /** What to look for, as `plainName` writes it. */
  names: ReadonlySet<string>;
}

/** The part of the dedicated worker scope this file uses. */
interface GazetteerScope {
  onmessage: ((event: MessageEvent<GazetteerTask>) => void) | null;
  postMessage: (message: Found) => void;
}

// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the DOM lib types `self` as Window; in a worker it is the worker scope
const scope = globalThis as unknown as GazetteerScope;

const answer = async ({ packed, names }: GazetteerTask): Promise<void> => {
  const text = await new Response(
    new Blob([packed]).stream().pipeThrough(new DecompressionStream("gzip"))
  ).text();
  // oxlint-disable-next-line unicorn/require-post-message-target-origin -- a worker scope's postMessage has no target origin
  scope.postMessage(findNamed(text, names));
};

// oxlint-disable-next-line unicorn/prefer-add-event-listener -- the one handler of this worker
scope.onmessage = ({ data }) => {
  const run = async () => {
    try {
      await answer(data);
    } catch (error) {
      // An error in a promise never reaches the worker's `error` event.
      queueMicrotask(() => {
        throw error;
      });
    }
  };
  void run();
};
