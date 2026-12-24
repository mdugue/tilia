import type { TreeSnapshot } from "@urahn/core";
import { useEffect, useState } from "react";

import { useSnapshot } from "../../state/app";
import type { Groups } from "../poster/everyone/groups";
import { groupsOfTree, layoutGroups } from "./layout";
import type { Everyone } from "./layout";

/** Up to so many persons are laid out before the picture is drawn. */
const AT_ONCE = 600;

const known = new WeakMap<TreeSnapshot, Everyone>();

const inWorker = async (groups: Groups): Promise<Everyone> => {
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
      worker.postMessage(groups);
    });
  } finally {
    worker.terminate();
  }
};

const layOut = async (snapshot: TreeSnapshot): Promise<Everyone> => {
  const groups = groupsOfTree(snapshot);
  try {
    return await inWorker(groups);
  } catch {
    // No worker to be had: the page waits for it instead.
    return layoutGroups(groups);
  }
};

const atOnce = (snapshot: TreeSnapshot): Everyone | null => {
  const done = known.get(snapshot);
  if (done || snapshot.persons.size > AT_ONCE) {
    return done ?? null;
  }
  const everyone = layoutGroups(groupsOfTree(snapshot));
  known.set(snapshot, everyone);
  return everyone;
};

/** Where everybody stands; `null` while a large tree is worked out. */
export const useEveryone = (): Everyone | null => {
  const snapshot = useSnapshot();
  const [late, setLate] = useState<{
    of: TreeSnapshot;
    everyone: Everyone;
  } | null>(null);
  const ready =
    (late?.of === snapshot ? late.everyone : null) ?? atOnce(snapshot);
  const waits = ready === null;
  useEffect(() => {
    let over = false;
    const start = async () => {
      const everyone = await layOut(snapshot);
      known.set(snapshot, everyone);
      if (!over) {
        setLate({ everyone, of: snapshot });
      }
    };
    if (waits) {
      void start();
    }
    return () => {
      over = true;
    };
  }, [snapshot, waits]);
  // A tree that changed keeps its old picture until the new one is there.
  return ready ?? late?.everyone ?? null;
};
