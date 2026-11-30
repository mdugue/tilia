import { createLocalStorage } from "@ui-sdk/core";
import { create } from "zustand";

import { exportProject, useApp } from "./app";

const KEY_PREFIX = "tilia.backup.";
const backupTimeOf = (projectId: string) =>
  createLocalStorage(KEY_PREFIX + projectId);

/** When each project was last saved as a project file, from this device. */
const useBackups = create<{ at: Record<string, number> }>(() => ({ at: {} }));

const readStored = (projectId: string): number | null => {
  const stored = Number(backupTimeOf(projectId).get());
  return Number.isFinite(stored) && stored > 0 ? stored : null;
};

/**
 * Saves the open project as a `.tilia` project file (data and media) and
 * notes the time. False when the user cancelled the save dialog.
 */
export const backupProject = async (): Promise<boolean> => {
  const projectId = useApp.getState().project?.ref.id;
  const saved = await exportProject("tilia");
  if (saved && projectId) {
    const now = Date.now();
    useBackups.setState((state) => ({ at: { ...state.at, [projectId]: now } }));
    // The file is saved; a full or blocked storage only forgets the time.
    backupTimeOf(projectId).set(String(now));
  }
  return saved;
};

/** Time of the last project file saved from this device, if any. */
export const useLastBackup = (): number | null => {
  const projectId = useApp((state) => state.project?.ref.id);
  const fresh = useBackups((state) =>
    projectId ? state.at[projectId] : undefined
  );
  if (!projectId) {
    return null;
  }
  return fresh ?? readStored(projectId);
};
