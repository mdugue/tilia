import type { LinkedFile, LinkedFileAdapter } from "@tilia/core";

import { forgetFile, getFile, saveFileRecord } from "./handle-store";
import { toArrayBuffer } from "./media-store";

const ARCHIVE_MIME = "application/zip";
const ARCHIVE_SUFFIX = ".urahn";

/** What keeping a file up to date needs of a file handle. */
export interface FileSlot {
  name: string;
  getFile: () => Promise<{ lastModified: number }>;
  createWritable: () => Promise<{
    write: (data: ArrayBuffer) => Promise<unknown>;
    close: () => Promise<unknown>;
  }>;
}

/**
 * Where file handles come from and where they are kept between visits.
 * The app's own is `systemFileHost`; the end-to-end tests bring one that
 * keeps its files in memory.
 */
export interface LinkedFileHost<Handle extends FileSlot> {
  /** Asks for the place of a file; `null` when the user cancels. */
  choose: (suggestedName: string) => Promise<Handle | null>;
  get: (
    projectId: string
  ) => Promise<{ handle: Handle; writtenAt: number } | null>;
  /** `writtenAt`: `lastModified` of the file after the app last wrote it. */
  save: (record: {
    id: string;
    handle: Handle;
    writtenAt: number;
  }) => Promise<void>;
  forget: (projectId: string) => Promise<void>;
}

interface SaveFilePicker {
  showSaveFilePicker: (options: {
    suggestedName: string;
    types?: { description?: string; accept: Record<string, string[]> }[];
  }) => Promise<FileSystemFileHandle>;
}

interface PermissionApi {
  queryPermission: (descriptor: { mode: "readwrite" }) => Promise<string>;
  requestPermission: (descriptor: { mode: "readwrite" }) => Promise<string>;
}

const READ_WRITE = { mode: "readwrite" } as const;

const hasSaveFilePicker = (target: object): target is SaveFilePicker =>
  "showSaveFilePicker" in target;

const hasPermissionApi = (handle: object): handle is PermissionApi =>
  "queryPermission" in handle && "requestPermission" in handle;

/** True where the browser hands out file handles that outlive a reload. */
export const supportsLinkedFiles = (): boolean => {
  const host: object = globalThis;
  return hasSaveFilePicker(host) && "indexedDB" in host;
};

const chooseWithSystemDialog = async (
  suggestedName: string
): Promise<FileSystemFileHandle | null> => {
  const host: object = globalThis;
  if (!hasSaveFilePicker(host)) {
    return null;
  }
  try {
    return await host.showSaveFilePicker({
      suggestedName,
      types: [{ accept: { [ARCHIVE_MIME]: [ARCHIVE_SUFFIX] } }],
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return null;
    }
    throw error;
  }
};

/** Handles without a permission API (OPFS, tests) are always writable. */
const isWritable = async (handle: FileSlot): Promise<boolean> =>
  !hasPermissionApi(handle) ||
  (await handle.queryPermission(READ_WRITE)) === "granted";

const lastModifiedOf = async (handle: FileSlot): Promise<number | null> => {
  try {
    const file = await handle.getFile();
    return file.lastModified;
  } catch {
    // Moved, renamed or deleted since: there is nothing to overwrite.
    return null;
  }
};

const describe = async (handle: FileSlot): Promise<LinkedFile> => ({
  name: handle.name,
  writable: await isWritable(handle),
});

const writeTo = async (
  handle: FileSlot,
  bytes: Uint8Array
): Promise<boolean> => {
  try {
    const writable = await handle.createWritable();
    await writable.write(toArrayBuffer(bytes));
    await writable.close();
    return true;
  } catch (error) {
    if (error instanceof DOMException) {
      // Moved, deleted, on a drive that is gone, or no room left.
      return false;
    }
    throw error;
  }
};

/** The save dialog of the system, and IndexedDB for what it hands out. */
export const systemFileHost: LinkedFileHost<FileSystemFileHandle> = {
  choose: chooseWithSystemDialog,
  forget: forgetFile,
  get: getFile,
  save: saveFileRecord,
};

export const createLinkedFileAdapter = <Handle extends FileSlot>(
  host: LinkedFileHost<Handle>
): LinkedFileAdapter => {
  let chosen: Handle | null = null;
  return {
    allow: async (projectId) => {
      const record = await host.get(projectId);
      if (!record) {
        return false;
      }
      const { handle } = record;
      return (
        !hasPermissionApi(handle) ||
        (await handle.requestPermission(READ_WRITE)) === "granted"
      );
    },
    choose: async (suggestedName) => {
      chosen = await host.choose(suggestedName);
      return chosen?.name ?? null;
    },
    get: async (projectId) => {
      const record = await host.get(projectId);
      return record ? await describe(record.handle) : null;
    },
    link: async (projectId) => {
      const handle = chosen;
      chosen = null;
      if (!handle) {
        return null;
      }
      // Nothing written yet: the first write must not mistake the file the
      // dialog has just created for one that was changed outside.
      await host.save({ handle, id: projectId, writtenAt: 0 });
      return await describe(handle);
    },
    unlink: async (projectId) => {
      await host.forget(projectId);
    },
    write: async (projectId, bytes, options = {}) => {
      const record = await host.get(projectId);
      if (!record) {
        return "missing";
      }
      const { handle, writtenAt } = record;
      if (!(await isWritable(handle))) {
        return "not-allowed";
      }
      const found = await lastModifiedOf(handle);
      const untouched =
        writtenAt === 0 || found === null || found === writtenAt;
      if (!(untouched || options.force)) {
        return "changed-outside";
      }
      if (!(await writeTo(handle, bytes))) {
        return "missing";
      }
      await host.save({
        handle,
        id: projectId,
        writtenAt: (await lastModifiedOf(handle)) ?? 0,
      });
      return "written";
    },
  };
};
