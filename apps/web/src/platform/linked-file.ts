import { TILIA_ARCHIVE_EXTENSION, TILIA_ARCHIVE_MIME } from "@tilia/core";
import type { LinkedFile, LinkedFileAdapter } from "@tilia/core";

import { isAbort, saveFilePickerHost } from "./files";
import { hasPermissionApi } from "./folder";
import { forgetFile, getFile, saveFileRecord } from "./handle-store";
import type { LinkRecord } from "./handle-store";
import { toArrayBuffer } from "./media-store";

/** What keeping a file up to date needs of a file handle. */
export interface FileSlot {
  name: string;
  getFile: () => Promise<{ lastModified: number }>;
  createWritable: () => Promise<{
    write: (data: ArrayBuffer) => Promise<unknown>;
    close: () => Promise<unknown>;
    /** Gives up what was written so far; the file stays as it was. */
    abort?: () => Promise<unknown>;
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
  get: (projectId: string) => Promise<LinkRecord<Handle> | null>;
  save: (record: LinkRecord<Handle>) => Promise<void>;
  forget: (projectId: string) => Promise<void>;
}

const READ_WRITE = { mode: "readwrite" } as const;

/** True where the browser hands out file handles that outlive a reload. */
export const supportsLinkedFiles = (): boolean =>
  saveFilePickerHost() !== null && "indexedDB" in globalThis;

const chooseWithSystemDialog = async (
  suggestedName: string
): Promise<FileSystemFileHandle | null> => {
  const host = saveFilePickerHost();
  if (!host) {
    return null;
  }
  try {
    return await host.showSaveFilePicker({
      suggestedName,
      types: [
        { accept: { [TILIA_ARCHIVE_MIME]: [`.${TILIA_ARCHIVE_EXTENSION}`] } },
      ],
    });
  } catch (error) {
    if (isAbort(error)) {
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

const describe = async <Handle extends FileSlot>(
  record: LinkRecord<Handle>
): Promise<LinkedFile> => ({
  name: record.handle.name,
  problem: (await isWritable(record.handle)) ? null : "not-allowed",
});

/**
 * The file is opened before the project is packed: one that cannot be
 * written says so at once, and trying again later costs nothing.
 */
const writeTo = async (
  handle: FileSlot,
  bytes: () => Promise<Uint8Array>
): Promise<boolean> => {
  try {
    const writable = await handle.createWritable();
    try {
      await writable.write(toArrayBuffer(await bytes()));
      await writable.close();
    } catch (error) {
      // Lets go of the half-written copy and of the hold on the file.
      await writable.abort?.().catch(() => null);
      throw error;
    }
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
  // Nothing written yet: the first write must not mistake the file the
  // dialog has just created for one that was changed outside.
  const link = async (handle: Handle, id: string): Promise<LinkedFile> => {
    const record = { handle, id, writtenAt: 0 };
    await host.save(record);
    return await describe(record);
  };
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
      const handle = await host.choose(suggestedName);
      return handle
        ? {
            linkTo: async (projectId) => await link(handle, projectId),
            name: handle.name,
          }
        : null;
    },
    get: async (projectId) => {
      const record = await host.get(projectId);
      return record ? await describe(record) : null;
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
