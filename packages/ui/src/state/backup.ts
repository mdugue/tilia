import { createLocalStorage } from "@ui-sdk/core";
import type { TreeStore } from "@urahn/core";
import { useEffect, useState } from "react";
import { create } from "zustand";

import { DAY_MS } from "../lib/relative-time";
import { datedBackupName, exportProject, projectName, useApp } from "./app";
import { projectKey } from "./storage-keys";

/** After this many unsaved changes a backup is due. */
export const DUE_CHANGES = 25;
/** A change that has waited this long for a backup makes one due. */
export const DUE_AGE_MS = 7 * DAY_MS;

/** When each project was last saved as a project file, from this device. */
const useBackups = create<{ at: Record<string, number> }>(() => ({ at: {} }));

const readTime = (key: string): number | null => {
  const stored = Number(createLocalStorage(key).get());
  return Number.isFinite(stored) && stored > 0 ? stored : null;
};

const writeTime = (key: string, time: number): void => {
  createLocalStorage(key).set(String(time));
};

const readStored = (projectId: string): number | null =>
  readTime(projectKey("backup", projectId));

/**
 * Kept beside local storage: where that is full or blocked, the moment
 * would otherwise move on with every question and no change would count.
 */
const seenThisVisit = new Map<string, number>();

/**
 * From when changes count as unsaved while there is no backup yet: the
 * moment this device first saw the project. What a project brought along
 * (an imported file, the demo) is not counted against it.
 */
const firstSeen = (projectId: string): number => {
  const key = projectKey("backupSince", projectId);
  const known = readTime(key) ?? seenThisVisit.get(projectId);
  if (known !== undefined) {
    return known;
  }
  const now = Date.now();
  seenThisVisit.set(projectId, now);
  writeTime(key, now);
  return now;
};

/**
 * Notes that a project file holding the whole project was written. `now` is
 * the moment the file's content was read: what was stored while the file
 * was being written or the save dialog was open is not in it.
 */
export const noteBackup = (projectId: string, now = Date.now()): void => {
  useBackups.setState((state) => ({ at: { ...state.at, [projectId]: now } }));
  // The file is saved; a full or blocked storage only forgets the time.
  writeTime(projectKey("backup", projectId), now);
};

/**
 * Saves the open project as a `.urahn` project file (data and media) and
 * notes the time. False when the user cancelled the save dialog. `dated`
 * puts the day into the name it is offered under. A copy `forSharing`
 * (`ExportOptions.forSharing`) counts too: it holds every record.
 */
export const backupProject = async ({
  dated = false,
  forSharing = false,
} = {}): Promise<boolean> => {
  const state = useApp.getState();
  const projectId = state.project?.ref.id;
  const startedAt = Date.now();
  const saved = await exportProject("urahn", {
    forSharing,
    fileName: dated
      ? datedBackupName(projectName(state), startedAt)
      : undefined,
  });
  if (saved && projectId) {
    noteBackup(projectId, startedAt);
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

/** `calm`: nothing to do. `due`: time for a backup. `urgent`: there is none. */
export type BackupLevel = "calm" | "due" | "urgent";

export interface BackupStatus {
  level: BackupLevel;
  /** Time of the last backup from this device; `null` if there is none. */
  lastBackup: number | null;
  /** Changes made since then that no backup holds. */
  changes: number;
}

interface StatusInput {
  lastBackup: number | null;
  changes: number;
  /** Since when the first of these changes has been waiting. */
  oldest: number | null;
  now: number;
}

export const backupLevel = ({
  lastBackup,
  changes,
  oldest,
  now,
}: StatusInput): BackupLevel => {
  const waitedLong = oldest !== null && now - oldest >= DUE_AGE_MS;
  if (changes === 0 || !(changes >= DUE_CHANGES || waitedLong)) {
    return "calm";
  }
  return lastBackup === null ? "urgent" : "due";
};

const statusOf = async (
  store: TreeStore,
  projectId: string,
  lastBackup: number | null
): Promise<BackupStatus> => {
  const { count, oldest } = await store.changesSince(
    lastBackup ?? firstSeen(projectId)
  );
  return {
    changes: count,
    lastBackup,
    level: backupLevel({ changes: count, lastBackup, now: Date.now(), oldest }),
  };
};

/** How far the open project is ahead of its last backup; `null` without one open. */
export const readBackupStatus = async (): Promise<BackupStatus | null> => {
  const { project, store } = useApp.getState();
  if (!project || !store) {
    return null;
  }
  const { id } = project.ref;
  return await statusOf(
    store,
    id,
    useBackups.getState().at[id] ?? readStored(id)
  );
};

interface LoadedStatus {
  status: BackupStatus | null;
  /** The project the status was read for: another one's is not shown. */
  projectId: string | null;
  /** Snapshot revision the status was read at: every stored change moves it. */
  revision: number;
}

/**
 * The backup status of the open project; `null` until it is known, and
 * where nobody shows it (`enabled`), which saves the count.
 */
export const useBackupStatus = (enabled = true): BackupStatus | null => {
  const projectId = useApp((state) => state.project?.ref.id);
  const store = useApp((state) => state.store);
  const revision = useApp((state) => state.revision);
  const lastBackup = useLastBackup();
  const [loaded, setLoaded] = useState<LoadedStatus>({
    projectId: null,
    revision: -1,
    status: null,
  });
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!enabled) {
        return;
      }
      // A project closed meanwhile cannot be counted: then nothing is known.
      const status =
        store && projectId
          ? await statusOf(store, projectId, lastBackup).catch(() => null)
          : null;
      if (!cancelled) {
        setLoaded({ projectId: projectId ?? null, revision, status });
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [enabled, store, projectId, revision, lastBackup]);
  const known = enabled && loaded.projectId === (projectId ?? null);
  return known ? loaded.status : null;
};
