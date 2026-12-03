import type { LinkedFile, LinkedFileAdapter } from "@tilia/core";

import { forgetFile, getFile, saveFileRecord } from "./handle-store";
import { toArrayBuffer } from "./media-store";

const ARCHIVE_MIME = "application/zip";
const ARCHIVE_SUFFIX = ".urahn";

/** Stands in for `showSaveFilePicker`; `null` when the user cancels. */
export type SaveFileChooser = (
  suggestedName: string
) => Promise<FileSystemFileHandle | null>;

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

const chooseWithSystemDialog: SaveFileChooser = async (suggestedName) => {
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
const isWritable = async (handle: FileSystemFileHandle): Promise<boolean> =>
  !hasPermissionApi(handle) ||
  (await handle.queryPermission(READ_WRITE)) === "granted";

const lastModifiedOf = async (
  handle: FileSystemFileHandle
): Promise<number | null> => {
  try {
    const file = await handle.getFile();
    return file.lastModified;
  } catch {
    // Moved, renamed or deleted since: there is nothing to overwrite.
    return null;
  }
};

const describe = async (handle: FileSystemFileHandle): Promise<LinkedFile> => ({
  name: handle.name,
  writable: await isWritable(handle),
});

const writeTo = async (
  handle: FileSystemFileHandle,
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

export const createLinkedFileAdapter = (
  chooseFile: SaveFileChooser = chooseWithSystemDialog
): LinkedFileAdapter => {
  let chosen: FileSystemFileHandle | null = null;
  return {
    allow: async (projectId) => {
      const record = await getFile(projectId);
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
      chosen = await chooseFile(suggestedName);
      return chosen?.name ?? null;
    },
    get: async (projectId) => {
      const record = await getFile(projectId);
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
      await saveFileRecord({ handle, id: projectId, writtenAt: 0 });
      return await describe(handle);
    },
    unlink: async (projectId) => {
      await forgetFile(projectId);
    },
    write: async (projectId, bytes, options = {}) => {
      const record = await getFile(projectId);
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
      await saveFileRecord({
        handle,
        id: projectId,
        writtenAt: (await lastModifiedOf(handle)) ?? 0,
      });
      return "written";
    },
  };
};
