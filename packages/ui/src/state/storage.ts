import type { TiliaPlatform } from "@tilia/core";
import { useEffect, useState } from "react";

import { useApp } from "./app";

/**
 * Where projects created in the app end up: ordinary folders (`desktop`),
 * the browser's private storage (`browser`) or nowhere lasting (`memory`).
 */
export type StorageKind = "desktop" | "browser" | "memory";

export const storageKindOf = (platform: TiliaPlatform | null): StorageKind => {
  if (platform?.kind === "desktop") {
    return "desktop";
  }
  return platform?.persistence === "memory" ? "memory" : "browser";
};

export const useStorageKind = (): StorageKind =>
  useApp((state) => storageKindOf(state.platform));

/** True while the open project lives in a folder the user chose or owns. */
export const useProjectInFolder = (): boolean =>
  useApp((state) => state.project?.ref.location === "folder");

/**
 * Whether the browser has promised to keep its storage; `null` while
 * unknown or where the platform does not report it.
 */
export const useStoragePersisted = (): boolean | null => {
  const platform = useApp((state) => state.platform);
  // The promise is asked for when a project is opened, so look again then.
  const phase = useApp((state) => state.phase);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (phase === "opening") {
        return;
      }
      const answer = (await platform?.storagePersisted?.()) ?? null;
      if (!cancelled) {
        setPersisted(answer);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [platform, phase]);
  return persisted;
};
