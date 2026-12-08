import type { MediaFileRef, MediaStoreAdapter } from "@urahn/core";

import { isNamed } from "./fs-entries";
import { isShardDirectory, mediaPath, parseMediaFileName } from "./media-path";

/** Writes `bytes` to a file handle; lets OPFS fall back to the worker. */
export type FileWriter = (
  handle: FileSystemFileHandle,
  location: { directory: string; fileName: string },
  bytes: Uint8Array
) => Promise<void>;

/** Reads a file handle; lets OPFS fall back to the worker. */
export type FileReader = (
  handle: FileSystemFileHandle,
  location: { directory: string; fileName: string }
) => Promise<Uint8Array>;

const isNotFound = (error: unknown): boolean => isNamed(error, "NotFoundError");

/** Copies into a plain ArrayBuffer (`Blob`/streams reject shared buffers). */
export const toArrayBuffer = (bytes: Uint8Array): ArrayBuffer => {
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  return copy.buffer;
};

export const writeWithWritable: FileWriter = async (
  handle,
  _location,
  bytes
) => {
  const writable = await handle.createWritable();
  await writable.write(toArrayBuffer(bytes));
  await writable.close();
};

export const readWithBlob: FileReader = async (handle) => {
  const file = await handle.getFile();
  return new Uint8Array(await file.arrayBuffer());
};

/** Resolves `null` when a path segment does not exist. */
const findFile = async (
  root: FileSystemDirectoryHandle,
  ref: MediaFileRef
): Promise<FileSystemFileHandle | null> => {
  const { directory, fileName } = mediaPath(ref);
  try {
    const shard = await root.getDirectoryHandle(directory);
    return await shard.getFileHandle(fileName);
  } catch (error) {
    if (isNotFound(error)) {
      return null;
    }
    throw error;
  }
};

const listShard = async (
  name: string,
  shard: FileSystemDirectoryHandle
): Promise<MediaFileRef[]> => {
  const refs: MediaFileRef[] = [];
  for await (const [fileName, entry] of shard.entries()) {
    const ref =
      entry.kind === "file" ? parseMediaFileName(name, fileName) : null;
    if (ref) {
      refs.push(ref);
    }
  }
  return refs;
};

/**
 * Content-addressed media store over a directory handle (an OPFS directory
 * or the `media/` directory of a local project folder).
 */
export const createDirectoryMediaStore = (
  getRoot: () => Promise<FileSystemDirectoryHandle>,
  write: FileWriter = writeWithWritable,
  read: FileReader = readWithBlob
): MediaStoreAdapter => ({
  delete: async (ref) => {
    const { directory, fileName } = mediaPath(ref);
    try {
      const root = await getRoot();
      const shard = await root.getDirectoryHandle(directory);
      await shard.removeEntry(fileName);
    } catch (error) {
      if (!isNotFound(error)) {
        throw error;
      }
    }
  },
  get: async (ref) => {
    const handle = await findFile(await getRoot(), ref);
    if (!handle) {
      return null;
    }
    return await read(handle, mediaPath(ref));
  },
  has: async (ref) => (await findFile(await getRoot(), ref)) !== null,
  list: async () => {
    const root = await getRoot();
    const refs: MediaFileRef[] = [];
    for await (const [name, entry] of root.entries()) {
      if (entry.kind === "directory" && isShardDirectory(name)) {
        // `entries()` yields the handle type matching `kind`.
        const shard = await root.getDirectoryHandle(name);
        refs.push(...(await listShard(name, shard)));
      }
    }
    return refs;
  },
  put: async (ref, bytes) => {
    const location = mediaPath(ref);
    const root = await getRoot();
    const shard = await root.getDirectoryHandle(location.directory, {
      create: true,
    });
    const handle = await shard.getFileHandle(location.fileName, {
      create: true,
    });
    await write(handle, location, bytes);
  },
});

const keyOf = (ref: MediaFileRef): string => {
  const { directory, fileName } = mediaPath(ref);
  return `${directory}/${fileName}`;
};

/** Media store of the memory fallback; lost on reload. */
export const createMemoryMediaStore = (): MediaStoreAdapter => {
  const files = new Map<string, { ref: MediaFileRef; bytes: Uint8Array }>();
  return {
    delete: async (ref) => {
      await Promise.resolve();
      files.delete(keyOf(ref));
    },
    get: async (ref) => {
      await Promise.resolve();
      const stored = files.get(keyOf(ref));
      return stored ? new Uint8Array(stored.bytes) : null;
    },
    has: async (ref) => {
      await Promise.resolve();
      return files.has(keyOf(ref));
    },
    list: async () => {
      await Promise.resolve();
      return [...files.values()].map(({ ref }) => ({ ...ref }));
    },
    put: async (ref, bytes) => {
      await Promise.resolve();
      const { fileName } = mediaPath(ref);
      const [sha256 = "", extension = ""] = fileName.split(".");
      files.set(keyOf(ref), {
        bytes: new Uint8Array(bytes),
        ref: { extension, sha256 },
      });
    },
  };
};
