/**
 * Hands `task` to a worker made for it, resolves to its one answer and ends
 * it. The caller makes the worker, because Vite bundles only a
 * `new Worker(new URL(…))` that is written out.
 */
export const askWorker = async <Answer>(
  worker: Worker,
  task: unknown,
  failure: string,
  transfer: Transferable[] = []
): Promise<Answer> => {
  try {
    // oxlint-disable-next-line promise/avoid-new -- bridges the worker's message to a promise
    return await new Promise<Answer>((resolve, reject) => {
      worker.addEventListener("message", (event: MessageEvent<Answer>) => {
        resolve(event.data);
      });
      worker.addEventListener("error", (event) => {
        reject(new Error(event.message || failure));
      });
      // oxlint-disable-next-line unicorn/require-post-message-target-origin -- Worker.postMessage has no target origin
      worker.postMessage(task, transfer);
    });
  } finally {
    worker.terminate();
  }
};
