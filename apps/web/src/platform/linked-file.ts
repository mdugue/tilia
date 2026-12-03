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
  getFile: () => Promise<{ lastModified: number; size: number }>;
  createWritable: () => Promise<{
    write: (data: ArrayBuffer) => Promise<unknown>;
    close: () => Promise<unknown>;
    /** Gives up what was written so far; the file stays as it was. */
    abort?: () => Promise<unknown>;
  }>;
  /** Deletes the file. Chromium has it; where it is missing the file stays. */
  remove?: () => Promise<unknown>;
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

interface Found {
  lastModified: number;
  size: number;
}

const find = async (handle: FileSlot): Promise<Found | null> => {
  try {
    const { lastModified, size } = await handle.getFile();
    return { lastModified, size };
  } catch {
    // Moved, renamed or deleted since: there is nothing to overwrite.
    return null;
  }
};

/**
 * Whether the file is still the one the app wrote. A write the tab did not
 * outlive (it is renewed when the tab is hidden) left its size behind, and
 * a file of exactly that size is that write.
 */
const isOwn = <Handle extends FileSlot>(
  { pendingSize, writtenAt }: LinkRecord<Handle>,
  found: Found | null
): boolean =>
  writtenAt === 0 ||
  found === null ||
  found.lastModified === writtenAt ||
  found.size === pendingSize;

const describe = async <Handle extends FileSlot>(
  record: LinkRecord<Handle>
): Promise<LinkedFile> => ({
  name: record.handle.name,
  problem: (await isWritable(record.handle)) ? null : "not-allowed",
});

type Writable = Awaited<ReturnType<FileSlot["createWritable"]>>;

const isNotFound = (error: unknown): boolean =>
  error instanceof DOMException && error.name === "NotFoundError";

/** `missing` for a file that is gone, `failed` for one that is only held or full. */
const fileProblem = (error: unknown): "missing" | "failed" => {
  if (!(error instanceof DOMException)) {
    throw error;
  }
  return isNotFound(error) ? "missing" : "failed";
};

/** Gives up what was written so far and lets go of the file. */
const giveUp = async (writable: Writable): Promise<void> => {
  await writable.abort?.().catch(() => null);
};

/**
 * Removes the file the save dialog created, as long as nothing is in it.
 * The dialog empties a file it was pointed at, so an empty one holds
 * nothing of the user's; one that cannot be removed stays where it is.
 */
const removeIfEmpty = async (handle: FileSlot): Promise<void> => {
  const found = await find(handle);
  if (found?.size === 0) {
    await handle.remove?.().catch(() => null);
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
            discard: async () => {
              await removeIfEmpty(handle);
            },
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
      const { handle } = record;
      if (!(await isWritable(handle))) {
        return "not-allowed";
      }
      if (!(isOwn(record, await find(handle)) || options.force)) {
        return "changed-outside";
      }
      // The file is opened before the project is packed: one that cannot
      // be written says so at once, and trying again later costs nothing.
      let writable: Writable;
      try {
        writable = await handle.createWritable();
      } catch (error) {
        return fileProblem(error);
      }
      try {
        const packed = await bytes();
        await host.save({ ...record, pendingSize: packed.length });
        await writable.write(toArrayBuffer(packed));
        await writable.close();
      } catch (error) {
        await giveUp(writable);
        // Nothing was written: a size left behind would later pass a file
        // of that size, changed outside, for the app's own.
        await host
          .save({ handle, id: projectId, writtenAt: record.writtenAt })
          .catch(() => null);
        return fileProblem(error);
      }
      const written = await find(handle);
      if (!written) {
        // Written and out of reach at once. Its time is not known, and a
        // time of 0 would pass any later change from outside for the
        // app's own; the size left behind still tells this write apart.
        return "missing";
      }
      await host.save({
        handle,
        id: projectId,
        writtenAt: written.lastModified,
      });
      return "written";
    },
  };
};
