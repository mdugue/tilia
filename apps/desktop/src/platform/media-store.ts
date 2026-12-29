import type { MediaFileRef, MediaStoreAdapter } from "@urahn/core";

import type { FsApi } from "./deps";
import {
  MEDIA_DIRECTORY_NAME,
  isMediaPrefixDirectory,
  joinPath,
  mediaPathSegments,
  parseMediaFileName,
} from "./paths";

/** Content-addressed media files inside one project folder. */
export const createMediaStore = (
  fs: FsApi,
  separator: string,
  projectFolder: string
): MediaStoreAdapter => {
  const mediaRoot = joinPath(separator, projectFolder, MEDIA_DIRECTORY_NAME);

  const locate = (ref: MediaFileRef): { directory: string; file: string } => {
    const [root, prefix, fileName] = mediaPathSegments(ref);
    const directory = joinPath(separator, projectFolder, root, prefix);
    return { directory, file: joinPath(separator, directory, fileName) };
  };

  const listPrefix = async (prefix: string): Promise<MediaFileRef[]> => {
    const refs: MediaFileRef[] = [];
    for (const entry of await fs.readDir(
      joinPath(separator, mediaRoot, prefix)
    )) {
      const ref = entry.isFile ? parseMediaFileName(entry.name) : null;
      if (ref?.sha256.startsWith(prefix)) {
        refs.push(ref);
      }
    }
    return refs;
  };

  return {
    delete: async (ref) => {
      const { file } = locate(ref);
      if (await fs.exists(file)) {
        await fs.remove(file);
      }
    },
    get: async (ref) => {
      const { file } = locate(ref);
      return (await fs.exists(file)) ? await fs.readFile(file) : null;
    },
    has: async (ref) => await fs.exists(locate(ref).file),
    list: async () => {
      if (!(await fs.exists(mediaRoot))) {
        return [];
      }
      const refs: MediaFileRef[] = [];
      for (const entry of await fs.readDir(mediaRoot)) {
        if (entry.isDirectory && isMediaPrefixDirectory(entry.name)) {
          refs.push(...(await listPrefix(entry.name)));
        }
      }
      return refs;
    },
    /**
     * The file gets its name once all of it is written: half of one, also
     * one the app did not live to finish, is never taken for it.
     */
    put: async (ref, bytes) => {
      const { directory, file } = locate(ref);
      const unfinished = `${file}.part`;
      await fs.mkdir(directory, { recursive: true });
      try {
        await fs.writeFile(unfinished, bytes);
        await fs.rename(unfinished, file);
      } catch (error) {
        await fs.remove(unfinished).catch(() => null);
        throw error;
      }
    },
  };
};
