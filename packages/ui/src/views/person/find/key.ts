import { createLocalStorage } from "@ui-sdk/core";
import { useState } from "react";

import { STORAGE_KEYS } from "../../../state/storage-keys";

/*
 * The user's own key for the model (ADR 019). It stays on this device, never
 * in the project: a tree that is passed on must not carry it along.
 */
const stored = createLocalStorage(STORAGE_KEYS.researchKey);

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
