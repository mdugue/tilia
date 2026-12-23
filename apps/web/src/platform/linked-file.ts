import { URAHN_ARCHIVE_EXTENSION, URAHN_ARCHIVE_MIME } from "@urahn/core";
import type {
  LinkedFile,
  LinkedFileAdapter,
  LinkedFileChoice,
  PickedFile,
} from "@urahn/core";

import { storedFileNames } from "./file-names";
import type { FileNames } from "./file-names";
import {
  isAbort,
  openFilePickerHost,
  requireExtensions,
  saveFilePickerHost,
} from "./files";
import { isNamed } from "./fs-entries";
import { forgetFile, getFile, listFiles, saveFileRecord } from "./handle-store";
import type { LinkRecord } from "./handle-store";
import { toArrayBuffer } from "./media-store";

/** What keeping a file up to date needs of a file handle. */
export interface FileSlot {
  name: string;
  getFile: () => Promise<{
    lastModified: number;
    size: number;
    arrayBuffer: () => Promise<ArrayBuffer>;
  }>;
  createWritable: () => Promise<{
    write: (data: ArrayBuffer) => Promise<unknown>;
    close: () => Promise<unknown>;
    /** Gives up what was written so far; the file stays as it was. */
    abort?: () => Promise<unknown>;
  }>;
}

/**
 * A handle that can rename its file (Chrome and Edge from 111). The DOM
 * types do not know it, since it is no part of the standard yet.
 */
interface MovableSlot extends FileSlot {
  move: (name: string) => Promise<unknown>;
}

const isMovable = (handle: FileSlot): handle is MovableSlot =>
  "move" in handle && typeof handle.move === "function";

/**
 * Where file handles come from and where they are kept between visits.
 * The app's own is `systemFileHost`; the end-to-end tests bring one that
 * keeps its files in memory.
 */
export interface LinkedFileHost<Handle extends FileSlot> {
  /**
   * Asks for the place of a file, first in the folder of `startIn`; `null`
   * when the user cancels.
   */
  choose: (suggestedName: string, startIn?: Handle) => Promise<Handle | null>;
  /** Asks in the same way for a file that is already there. */
  pick: (
    extensions: readonly string[],
    startIn?: Handle
  ) => Promise<Handle | null>;
  get: (projectId: string) => Promise<LinkRecord<Handle> | null>;
  /** Whether two handles lead to one file. */
  isSame: (one: Handle, other: Handle) => Promise<boolean>;
  /** Every project's file. */
  list: () => Promise<LinkRecord<Handle>[]>;
  save: (record: LinkRecord<Handle>) => Promise<void>;
  /** The names, in lower case, of files that must not be replaced. */
  names: FileNames;
  forget: (projectId: string) => Promise<void>;
}

const READ_WRITE = { mode: "readwrite" } as const;

/** True where the browser hands out file handles that outlive a reload. */
export const supportsLinkedFiles = (): boolean =>
  saveFilePickerHost() !== null && "indexedDB" in globalThis;

const chooseWithSystemDialog = async (
  suggestedName: string,
  startIn?: FileSystemFileHandle
): Promise<FileSystemFileHandle | null> => {
  const host = saveFilePickerHost();
  if (!host) {
    return null;
  }
  try {
    return await host.showSaveFilePicker({
      ...(startIn && { startIn }),
      suggestedName,
      types: [
        { accept: { [URAHN_ARCHIVE_MIME]: [`.${URAHN_ARCHIVE_EXTENSION}`] } },
      ],
    });
  } catch (error) {
    if (isAbort(error)) {
      return null;
    }
    throw error;
  }
};

const pickWithSystemDialog = async (
  extensions: readonly string[],
  startIn?: FileSystemFileHandle
): Promise<FileSystemFileHandle | null> => {
  const host = openFilePickerHost();
  if (!host) {
    return null;
  }
  try {
    const [handle] = await host.showOpenFilePicker({
      ...(startIn && { startIn }),
      types: [
        {
          accept: {
            "application/octet-stream": extensions.map(
              (extension) => `.${extension}`
            ),
          },
        },
      ],
    });
    return handle ?? null;
  } catch (error) {
    if (isAbort(error)) {
      return null;
    }
    throw error;
  }
};

type AccessMode = "read" | "readwrite";

interface PermissionCapable {
  queryPermission: (descriptor: {
    mode: AccessMode;
  }) => Promise<PermissionState>;
  requestPermission: (descriptor: {
    mode: AccessMode;
  }) => Promise<PermissionState>;
}

const hasPermissionApi = <Handle extends object>(
  handle: Handle
): handle is Handle & PermissionCapable =>
  "queryPermission" in handle && "requestPermission" in handle;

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
  canRename: isMovable(record.handle),
  name: record.handle.name,
  problem: (await isWritable(record.handle)) ? null : "not-allowed",
});

type Writable = Awaited<ReturnType<FileSlot["createWritable"]>>;

/** `missing` for a file that is gone, `failed` for one that is only held or full. */
const fileProblem = (error: unknown): "missing" | "failed" => {
  if (!(error instanceof DOMException)) {
    throw error;
  }
  return isNamed(error, "NotFoundError") ? "missing" : "failed";
};

/** Gives up what was written so far and lets go of the file. */
const giveUp = async (writable: Writable): Promise<void> => {
  await writable.abort?.().catch(() => null);
};

/** The save dialog of the system, and IndexedDB for what it hands out. */
export const systemFileHost: LinkedFileHost<FileSystemFileHandle> = {
  choose: chooseWithSystemDialog,
  forget: forgetFile,
  get: getFile,
  isSame: async (one, other) => await one.isSameEntry(other),
  list: listFiles,
  names: storedFileNames,
  pick: pickWithSystemDialog,
  save: saveFileRecord,
};

/**
 * Asks for writing right away, while the click that picked the file may
 * still count as one. Where it does not, the status asks later.
 */
const askToWrite = async (handle: FileSlot): Promise<void> => {
  if (hasPermissionApi(handle)) {
    await handle.requestPermission(READ_WRITE).catch(() => null);
  }
};

/** The bytes and the time of one reading, so the two belong together. */
const readSlot = async (
  handle: FileSlot
): Promise<{ file: PickedFile; lastModified: number }> => {
  const read = await handle.getFile();
  return {
    file: {
      bytes: new Uint8Array(await read.arrayBuffer()),
      name: handle.name,
    },
    lastModified: read.lastModified,
  };
};

export const createLinkedFileAdapter = <Handle extends FileSlot>(
  host: LinkedFileHost<Handle>
): LinkedFileAdapter => {
  // Nothing written yet: the first write must not mistake the file the
  // dialog has just created for one that was changed outside.
  // A file picked to be opened is the app's own as it was read.
  const link = async (
    handle: Handle,
    id: string,
    writtenAt = 0
  ): Promise<LinkedFile> => {
    const record = { handle, id, writtenAt };
    await host.save(record);
    host.names.add(handle.name.toLowerCase());
    return await describe(record);
  };
  const placeOf = (handle: Handle, writtenAt?: number): LinkedFileChoice => ({
    linkTo: async (projectId) => await link(handle, projectId, writtenAt),
    name: handle.name,
  });
  /** What ties projects to this very file. */
  const linksTo = async (handle: Handle): Promise<LinkRecord<Handle>[]> => {
    const records = await host.list();
    const same = await Promise.all(
      records.map(async (record) => await host.isSame(handle, record.handle))
    );
    return records.filter((_, index) => same[index]);
  };
  /** The file of a project, to open a dialog beside it. */
  const beside = async (
    projectId: string | undefined
  ): Promise<Handle | undefined> => {
    const record =
      projectId === undefined
        ? null
        : await host.get(projectId).catch(() => null);
    return record?.handle;
  };
  /** A file read as it is now, and its place, to be tied as it was read. */
  const opened = async (handle: Handle) => {
    const { file, lastModified } = await readSlot(handle);
    return { file, place: placeOf(handle, lastModified) };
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
    choose: async (suggestedName, near) => {
      const handle = await host.choose(suggestedName, await beside(near));
      if (!handle) {
        return null;
      }
      const links = await linksTo(handle);
      // Emptied by the dialog, the file is nobody's work any more.
      await Promise.all(
        links.map(async (record) => await link(record.handle, record.id))
      );
      return { owners: links.map(({ id }) => id), place: placeOf(handle) };
    },
    get: async (projectId) => {
      const record = await host.get(projectId);
      return record ? await describe(record) : null;
    },
    pick: async (extensions, near) => {
      const handle = await host.pick(extensions, await beside(near));
      if (!handle) {
        return null;
      }
      requireExtensions([handle.name], extensions);
      // Only a project file is kept up to date; a GEDCOM file is read once.
      if (handle.name.toLowerCase().endsWith(`.${URAHN_ARCHIVE_EXTENSION}`)) {
        await askToWrite(handle);
      }
      return await opened(handle);
    },
    read: async (projectId) => {
      const record = await host.get(projectId);
      if (!record) {
        return null;
      }
      try {
        return await opened(record.handle);
      } catch {
        // Moved, deleted or not allowed: there is nothing to read.
        return null;
      }
    },
    rename: async (projectId, name) => {
      const record = await host.get(projectId);
      if (!(record && isMovable(record.handle))) {
        return null;
      }
      const { handle } = record;
      const records = await host.list();
      const from = handle.name.toLowerCase();
      const to = name.toLowerCase();
      const isTaken =
        records.some(
          (other) =>
            other.id !== projectId && other.handle.name.toLowerCase() === to
        ) ||
        (to !== from && host.names.has(to));
      if (isTaken) {
        return null;
      }
      const before = await find(handle);
      try {
        await handle.move(name);
      } catch (error) {
        if (error instanceof DOMException || error instanceof TypeError) {
          // The name is taken or none for a file here (a `TypeError`), the
          // file is held, or renaming is refused.
          return null;
        }
        throw error;
      }
      host.names.delete(from);
      host.names.add(to);
      // A file that was the app's own stays so; one changed outside does not
      // become it by its new name.
      const after = await find(handle);
      const renamed =
        before && after && isOwn(record, before)
          ? { ...record, writtenAt: after.lastModified }
          : record;
      await host.save(renamed);
      return await describe(renamed);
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
      host.names.add(handle.name.toLowerCase());
      return "written";
    },
  };
};
