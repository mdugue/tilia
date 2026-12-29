import type { DirectoryPlace, Found } from "./directory";
import type { GazetteerTask } from "./gazetteer.worker";

/*
 * Asks the place directory. The file comes with the app, from where the app
 * itself comes from, and is fetched when it is first needed: no name of a
 * place goes anywhere, the search runs here in a worker.
 */

/** What was looked for already, with what was found. */
const known = new Map<string, readonly DirectoryPlace[]>();

const inWorker = async (task: GazetteerTask): Promise<Found> => {
  const worker = new Worker(new URL("gazetteer.worker.ts", import.meta.url), {
    type: "module",
  });
  try {
    // oxlint-disable-next-line promise/avoid-new -- bridges the worker's message to a promise
    return await new Promise<Found>((resolve, reject) => {
      worker.addEventListener("message", (event: MessageEvent<Found>) => {
        resolve(event.data);
      });
      worker.addEventListener("error", (event) => {
        reject(new Error(event.message || "The place directory failed"));
      });
      // oxlint-disable-next-line unicorn/require-post-message-target-origin -- Worker.postMessage has no target origin
      worker.postMessage(task, [task.packed]);
    });
  } finally {
    worker.terminate();
  }
};

const search = async (names: ReadonlySet<string>): Promise<void> => {
  const response = await fetch(new URL("gazetteer.bin", import.meta.url));
  if (!response.ok) {
    throw new Error(`The place directory answered ${response.status}`);
  }
  const packed = await response.arrayBuffer();
  for (const [name, places] of await inWorker({ names, packed })) {
    known.set(name, places);
  }
};

/** One search after the other: the next may find its names known by then. */
let last: Promise<void> = Promise.resolve();

const searchMissing = async (names: readonly string[]): Promise<void> => {
  const missing = new Set(names.filter((name) => !known.has(name)));
  if (missing.size > 0) {
    await search(missing);
  }
};

/** Everything of the directory called one of `names` (`plainName`). */
export const lookUpNames = async (
  names: readonly string[]
): Promise<ReadonlyMap<string, readonly DirectoryPlace[]>> => {
  const before = last;
  const run = async () => {
    try {
      await before;
    } catch {
      // Whoever asked for that has been told.
    }
    await searchMissing(names);
  };
  last = run();
  await last;
  return known;
};
