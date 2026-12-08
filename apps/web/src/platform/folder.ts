import { createFlusher, KnownProblemError } from "@urahn/core";
import type {
  OpenProject,
  ProjectRef,
  ProjectWriteProblem,
  ProjectWrites,
} from "@urahn/core";

import { allocateConnectionId, createWorkerDatabase } from "./database";
import { isAbort, isNamed } from "./files";
import {
  forgetFolder,
  getFolder,
  listFolders,
  saveFolder,
} from "./handle-store";
import type { FolderRecord } from "./handle-store";
import { createDirectoryMediaStore, toArrayBuffer } from "./media-store";
import type { RpcClient } from "./rpc";

type AccessMode = "read" | "readwrite";

interface DirectoryPicker {
  showDirectoryPicker: (options?: {
    id?: string;
    mode?: AccessMode;
  }) => Promise<FileSystemDirectoryHandle>;
}

interface PermissionCapable {
  queryPermission: (descriptor: {
    mode: AccessMode;
  }) => Promise<PermissionState>;
  requestPermission: (descriptor: {
    mode: AccessMode;
  }) => Promise<PermissionState>;
}

export const DATABASE_FILE = "tree.sqlite";
const WAL_FILE = "tree.sqlite-wal";
const MEDIA_DIRECTORY = "media";
const FOLDER_SUFFIX = ".urahn";
const DEFAULT_FOLDER_NAME = "Urahn";
const SUFFIX_PATTERN = /\.urahn$/iu;

const hasDirectoryPicker = (target: object): target is DirectoryPicker =>
  "showDirectoryPicker" in target;

/** `globalThis` itself cannot be narrowed, a plain reference to it can. */
const directoryPickerHost = (): DirectoryPicker | null => {
  const host: object = globalThis;
  return hasDirectoryPicker(host) ? host : null;
};

/** Handles without a permission API (OPFS, tests) are always writable. */
export const hasPermissionApi = <Handle extends object>(
  handle: Handle
): handle is Handle & PermissionCapable =>
  "queryPermission" in handle && "requestPermission" in handle;

export const supportsFolderAccess = (): boolean =>
  directoryPickerHost() !== null;

/** `Family Miller.urahn` → `Family Miller`. */
export const projectNameFromFolder = (folderName: string): string =>
  folderName.replace(SUFFIX_PATTERN, "") || DEFAULT_FOLDER_NAME;

export const toFolderRef = (record: FolderRecord): ProjectRef => ({
  id: record.id,
  location: "folder",
  name: record.name,
  updatedAt: record.updatedAt,
});

const READWRITE = { mode: "readwrite" } as const;

/** Without a user gesture the browser refuses to ask: that is a "no" too. */
const requestWrite = async (
  handle: PermissionCapable
): Promise<PermissionState> => {
  try {
    return await handle.requestPermission(READWRITE);
  } catch {
    return "denied";
  }
};

/** Re-requests access after a reload; needs a user gesture to prompt. */
const ensureWritable = async (
  handle: FileSystemDirectoryHandle
): Promise<void> => {
  if (!hasPermissionApi(handle)) {
    return;
  }
  if ((await handle.queryPermission(READWRITE)) === "granted") {
    return;
  }
  if ((await requestWrite(handle)) !== "granted") {
    throw new KnownProblemError("not-allowed", {
      params: { name: handle.name },
    });
  }
};

const findFile = async (
  directory: FileSystemDirectoryHandle,
  name: string
): Promise<File | null> => {
  try {
    const handle = await directory.getFileHandle(name);
    return await handle.getFile();
  } catch (error) {
    if (isNamed(error, "NotFoundError")) {
      return null;
    }
    throw error;
  }
};

const isEmptyDirectory = async (
  directory: FileSystemDirectoryHandle
): Promise<boolean> => {
  const first = await directory.keys().next();
  return first.done === true;
};

const writeDatabaseFile = async (
  directory: FileSystemDirectoryHandle,
  bytes: Uint8Array
): Promise<void> => {
  const handle = await directory.getFileHandle(DATABASE_FILE, { create: true });
  // Chromium writes to a swap file and replaces the target on close, so a
  // crash mid-write leaves the previous, valid database in place.
  const writable = await handle.createWritable();
  await writable.write(toArrayBuffer(bytes));
  await writable.close();
};

/** Reads `tree.sqlite`; refuses a database with an unmerged WAL next to it. */
const readDatabaseFile = async (
  directory: FileSystemDirectoryHandle
): Promise<Uint8Array | null> => {
  const file = await findFile(directory, DATABASE_FILE);
  if (!file) {
    return null;
  }
  const wal = await findFile(directory, WAL_FILE);
  if (wal && wal.size > 0) {
    throw new KnownProblemError("open-elsewhere");
  }
  return new Uint8Array(await file.arrayBuffer());
};

/** Why the folder could not be written, as far as the browser tells. */
const writeProblemOf = (error: unknown): ProjectWriteProblem => {
  if (isNamed(error, "NotAllowedError") || isNamed(error, "SecurityError")) {
    return "not-allowed";
  }
  return isNamed(error, "NotFoundError") ? "missing" : "failed";
};

/**
 * A folder is open in one tab at a time: two tabs would each keep a copy
 * of its database and write over each other. Returns what lets go of it.
 */
const holdFolder = async (id: string): Promise<() => void> => {
  if (!("locks" in navigator)) {
    return () => {
      // Nothing is held.
    };
  }
  const held = Promise.withResolvers<boolean>();
  const done = Promise.withResolvers<null>();
  void navigator.locks.request(
    `urahn-folder:${id}`,
    { ifAvailable: true },
    async (lock) => {
      held.resolve(lock !== null);
      if (lock) {
        await done.promise;
      }
    }
  );
  if (!(await held.promise)) {
    throw new KnownProblemError("open-elsewhere");
  }
  return () => {
    done.resolve(null);
  };
};

/**
 * Opens a project folder: the database is loaded into a worker-side
 * in-memory SQLite and serialised back to `tree.sqlite` after every batch.
 */
const openRecord = async (
  rpc: RpcClient,
  record: FolderRecord
): Promise<OpenProject> => {
  const { handle } = record;
  const letGo = await holdFolder(record.id);
  const connectionId = allocateConnectionId();
  let bytes: Uint8Array | null = null;
  try {
    await ensureWritable(handle);
    bytes = await readDatabaseFile(handle);
    await rpc.call({ bytes, db: connectionId, type: "openBytes" });
  } catch (error) {
    letGo();
    throw error;
  }
  await handle.getDirectoryHandle(MEDIA_DIRECTORY, { create: true });

  // Until a write succeeds again, what is stored lives in this tab only:
  // whoever shows the project is told (`writes`), so the user is too.
  const listeners = new Set<(problem: ProjectWriteProblem | null) => void>();
  let problem: ProjectWriteProblem | null = null;
  const report = (next: ProjectWriteProblem | null): void => {
    if (next === problem) {
      return;
    }
    problem = next;
    for (const listener of listeners) {
      listener(next);
    }
  };
  const flusher = createFlusher(
    async () => {
      try {
        const image = await rpc.call({ db: connectionId, type: "export" });
        await writeDatabaseFile(handle, image);
        report(null);
      } catch (error) {
        report(writeProblemOf(error));
        throw error;
      }
    },
    () => {
      // Reported above, where a write that was asked for directly fails too.
    }
  );
  const writes: ProjectWrites = {
    retry: async () => {
      await ensureWritable(handle);
      flusher.schedule();
      await flusher.flush();
    },
    watch: (listener) => {
      listeners.add(listener);
      if (problem) {
        listener(problem);
      }
      return () => {
        listeners.delete(listener);
      };
    },
  };
  if (!bytes) {
    // A brand-new folder gets its (still empty) database file right away.
    await writeDatabaseFile(handle, new Uint8Array());
  }

  const flushQuietly = async (): Promise<void> => {
    try {
      await flusher.flush();
    } catch {
      // Still dirty; the next batch or `close()` retries and reports.
    }
  };
  const flushWhenHidden = (): void => {
    if (document.visibilityState === "hidden") {
      void flushQuietly();
    }
  };
  const flushOnPageHide = (): void => {
    void flushQuietly();
  };
  document.addEventListener("visibilitychange", flushWhenHidden);
  globalThis.addEventListener("pagehide", flushOnPageHide);

  const db = createWorkerDatabase(rpc, connectionId, {
    afterBatch: flusher.schedule,
    beforeClose: async () => {
      document.removeEventListener("visibilitychange", flushWhenHidden);
      globalThis.removeEventListener("pagehide", flushOnPageHide);
      await flusher.flush();
      letGo();
    },
  });
  const media = createDirectoryMediaStore(
    async () =>
      await handle.getDirectoryHandle(MEDIA_DIRECTORY, { create: true })
  );
  return { db, media, ref: toFolderRef(record), writes };
};

/** Remembers the folder; private modes without IndexedDB just skip this. */
const remember = async (record: FolderRecord): Promise<void> => {
  try {
    await saveFolder(record);
  } catch {
    // The project still opens; it only will not be listed after a reload.
  }
};

export const listFolderRecords = async (): Promise<FolderRecord[]> => {
  try {
    return await listFolders();
  } catch {
    return [];
  }
};

const findKnownFolder = async (
  handle: FileSystemDirectoryHandle
): Promise<FolderRecord | null> => {
  for (const record of await listFolderRecords()) {
    if (await record.handle.isSameEntry(handle)) {
      return record;
    }
  }
  return null;
};

/**
 * "create": the chosen folder becomes the project if it is empty or already
 * named `*.urahn`; otherwise a `<folder>.urahn` child is created inside it.
 */
const resolveCreateTarget = async (
  picked: FileSystemDirectoryHandle
): Promise<FileSystemDirectoryHandle> => {
  const isProjectFolder =
    SUFFIX_PATTERN.test(picked.name) ||
    (await findFile(picked, DATABASE_FILE)) !== null ||
    (await isEmptyDirectory(picked));
  if (isProjectFolder) {
    return picked;
  }
  return await picked.getDirectoryHandle(
    `${projectNameFromFolder(picked.name)}${FOLDER_SUFFIX}`,
    { create: true }
  );
};

const pickDirectory = async (): Promise<FileSystemDirectoryHandle | null> => {
  const host = directoryPickerHost();
  if (!host) {
    return null;
  }
  try {
    return await host.showDirectoryPicker({
      id: "tilia-project",
      mode: "readwrite",
    });
  } catch (error) {
    if (isAbort(error)) {
      return null;
    }
    throw error;
  }
};

export type DirectoryChooser = () => Promise<FileSystemDirectoryHandle | null>;

export const openFolder = async (
  rpc: RpcClient,
  mode: "open" | "create",
  choose: DirectoryChooser = pickDirectory
): Promise<OpenProject | null> => {
  const picked = await choose();
  if (!picked) {
    return null;
  }
  const handle = mode === "create" ? await resolveCreateTarget(picked) : picked;
  if (mode === "open" && !(await findFile(handle, DATABASE_FILE))) {
    throw new KnownProblemError("not-project", {
      params: { folder: handle.name },
    });
  }
  const known = await findKnownFolder(handle);
  const record: FolderRecord = {
    handle,
    id: known?.id ?? crypto.randomUUID(),
    name: projectNameFromFolder(handle.name),
    updatedAt: Date.now(),
  };
  const project = await openRecord(rpc, record);
  await remember(record);
  return project;
};

export const openKnownFolder = async (
  rpc: RpcClient,
  ref: ProjectRef
): Promise<OpenProject> => {
  const missing = (): KnownProblemError =>
    new KnownProblemError("folder-missing", { params: { folder: ref.name } });
  const record = await getFolder(ref.id);
  if (!record) {
    throw missing();
  }
  const updated = { ...record, updatedAt: Date.now() };
  try {
    const project = await openRecord(rpc, updated);
    await remember(updated);
    return project;
  } catch (error) {
    // The handle outlives a folder that was moved or deleted.
    throw isNamed(error, "NotFoundError") ? missing() : error;
  }
};

/** Only forgets the handle; the folder on disk is the user's. */
export const forgetFolderProject = async (ref: ProjectRef): Promise<void> => {
  await forgetFolder(ref.id);
};
