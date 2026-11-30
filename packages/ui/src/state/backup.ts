import { create } from "zustand";

import { exportProject, useApp } from "./app";

const KEY_PREFIX = "tilia.backup.";

/** When each project was last saved as a project file, from this device. */
const useBackups = create<{ at: Record<string, number> }>(() => ({ at: {} }));

const readStored = (projectId: string): number | null => {
  const stored = Number(
    globalThis.localStorage?.getItem(KEY_PREFIX + projectId)
  );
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
    try {
      globalThis.localStorage?.setItem(KEY_PREFIX + projectId, String(now));
    } catch {
      // The file is saved; a full or blocked storage only forgets the time.
    }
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
