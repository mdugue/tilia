import { createLocalStorage } from "@ui-sdk/core";
import { useState } from "react";

/*
 * The user's own key for the model (Atelier ADR 001). It stays on this device, never
 * in the project: a tree that is passed on must not carry it along.
 * The name starts like those of Urahn (`state/storage-keys.ts` there).
 */
const stored = createLocalStorage("tilia.research-key");

export const useResearchKey = () => {
  const [key, setKey] = useState(() => stored.get() || null);
  return {
    key,
    removeKey: () => {
      stored.remove();
      setKey(null);
    },
    saveKey: (next: string) => {
      stored.set(next);
      setKey(next);
    },
  };
};
