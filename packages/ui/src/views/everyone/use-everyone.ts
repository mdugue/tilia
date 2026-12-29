import type { TreeSnapshot } from "@urahn/core";
import { useEffect, useState } from "react";

import { useIsMobile } from "../../lib/use-media-query";
import { useSnapshot } from "../../state/app";
import type { EveryoneTask } from "./everyone.worker";
import { groupsOfTree, layoutGroups, PHONE_SHAPE, WIDE_SHAPE } from "./layout";
import type { Everyone } from "./layout";

/** Up to so many persons are laid out before the picture is drawn. */
const AT_ONCE = 600;

/** What was laid out already, for a window and for a phone. */
const known = {
  phone: new WeakMap<TreeSnapshot, Everyone>(),
  wide: new WeakMap<TreeSnapshot, Everyone>(),
};
type Frame = keyof typeof known;
/** What is being laid out: whoever asks meanwhile waits for the same. */
const running = {
  phone: new WeakMap<TreeSnapshot, Promise<Everyone>>(),
  wide: new WeakMap<TreeSnapshot, Promise<Everyone>>(),
};
const SHAPES: Record<Frame, number> = { phone: PHONE_SHAPE, wide: WIDE_SHAPE };

const inWorker = async (task: EveryoneTask): Promise<Everyone> => {
  const worker = new Worker(new URL("everyone.worker.ts", import.meta.url), {
    type: "module",
  });
  try {
    // oxlint-disable-next-line promise/avoid-new -- bridges the worker's message to a promise
    return await new Promise<Everyone>((resolve, reject) => {
      worker.addEventListener("message", (event: MessageEvent<Everyone>) => {
        resolve(event.data);
      });
      worker.addEventListener("error", (event) => {
        reject(new Error(event.message || "The layout worker failed"));
      });
      // oxlint-disable-next-line unicorn/require-post-message-target-origin -- Worker.postMessage has no target origin
      worker.postMessage(task);
    });
  } finally {
    worker.terminate();
  }
};

const arrange = async (
  snapshot: TreeSnapshot,
  frame: Frame
): Promise<Everyone> => {
  const groups = groupsOfTree(snapshot);
  const shape = SHAPES[frame];
  let everyone: Everyone;
  try {
    everyone = await inWorker({ groups, shape });
  } catch {
    // No worker to be had: the page waits for it instead.
    everyone = layoutGroups(groups, shape);
  }
  known[frame].set(snapshot, everyone);
  return everyone;
};

const layOut = async (
  snapshot: TreeSnapshot,
  frame: Frame
): Promise<Everyone> => {
  const run = running[frame].get(snapshot) ?? arrange(snapshot, frame);
  running[frame].set(snapshot, run);
  return await run;
};

const atOnce = (snapshot: TreeSnapshot, frame: Frame): Everyone | null => {
  const done = known[frame].get(snapshot);
  if (done || snapshot.persons.size > AT_ONCE) {
    return done ?? null;
  }
  const everyone = layoutGroups(groupsOfTree(snapshot), SHAPES[frame]);
  known[frame].set(snapshot, everyone);
  return everyone;
};

export const prepareCrowd = async (
  snapshot: TreeSnapshot,
  frame: Frame
): Promise<void> => {
  if (!known[frame].has(snapshot)) {
    await layOut(snapshot, frame);
  }
};

/** Where everybody stands as dots; `null` while it is worked out. */
export const useEveryone = (wanted: boolean): Everyone | null => {
  const snapshot = useSnapshot();
  const frame: Frame = useIsMobile() ? "phone" : "wide";
  const [late, setLate] = useState<Everyone | null>(null);
  const ready = wanted ? atOnce(snapshot, frame) : null;
  const waits = wanted && ready === null;
  useEffect(() => {
    let over = false;
    const start = async () => {
      const everyone = await layOut(snapshot, frame);
      if (!over) {
        setLate(everyone);
      }
    };
    if (waits) {
      void start();
    }
    return () => {
      over = true;
    };
  }, [snapshot, frame, waits]);
  // A tree that changed keeps its old picture until the new one is there.
  return ready ?? (wanted ? late : null);
};
