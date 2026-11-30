import ELK from "elkjs/lib/elk.bundled.js";

import type { LayoutRequest, LayoutResponse } from "./worker-protocol";

/** The part of the dedicated worker scope this file uses. */
interface LayoutWorkerScope {
  onmessage: ((event: MessageEvent<LayoutRequest>) => void) | null;
  postMessage: (message: LayoutResponse) => void;
}

// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the DOM lib types `self` as Window; in a worker it is the worker scope
const scope = globalThis as unknown as LayoutWorkerScope;

// Inside this worker ELK runs on its in-thread engine: no nested worker.
const elk = new ELK();

const reply = (response: LayoutResponse): void => {
  // oxlint-disable-next-line unicorn/require-post-message-target-origin -- a worker scope's postMessage has no target origin
  scope.postMessage(response);
};

const layout = async ({ id, graph }: LayoutRequest): Promise<void> => {
  const startedAt = performance.now();
  try {
    const result = await elk.layout(graph);
    reply({
      elapsedMs: performance.now() - startedAt,
      graph: result,
      id,
      ok: true,
    });
  } catch (error) {
    reply({
      id,
      message: error instanceof Error ? error.message : String(error),
      ok: false,
    });
  }
};

// Loading elkjs in a worker scope installs its own `onmessage` (ELK's wire
// protocol). It must be replaced, not joined, so this is an assignment.
// oxlint-disable-next-line unicorn/prefer-add-event-listener -- replaces the handler elkjs installed on import
scope.onmessage = (event) => {
  void layout(event.data);
};
