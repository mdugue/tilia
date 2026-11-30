import type { FsApi } from "./deps";
import { parentPath } from "./paths";

const REGISTRY_VERSION = 1;

/** Remembers project folders outside the library directory across restarts. */
export interface FolderRegistry {
  load: () => Promise<string[]>;
  remember: (folder: string) => Promise<void>;
  forget: (folder: string) => Promise<void>;
}

/** Tolerant parser: a damaged or foreign file yields an empty list. */
export const parseRegistry = (text: string): string[] => {
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(text);
  } catch {
    return [];
  }
  if (typeof parsed !== "object" || parsed === null || !("folders" in parsed)) {
    return [];
  }
  const { folders } = parsed;
  if (!Array.isArray(folders)) {
    return [];
  }
  const unique = new Set<string>();
  for (const folder of folders) {
    if (typeof folder === "string" && folder !== "") {
      unique.add(folder);
    }
  }
  return [...unique];
};

export const serializeRegistry = (folders: readonly string[]): string =>
  `${JSON.stringify({ folders, version: REGISTRY_VERSION }, null, 2)}\n`;

export const createFolderRegistry = (
  fs: FsApi,
  resolveFilePath: () => Promise<string>
): FolderRegistry => {
  const load = async (): Promise<string[]> => {
    const filePath = await resolveFilePath();
    if (!(await fs.exists(filePath))) {
      return [];
    }
    return parseRegistry(await fs.readTextFile(filePath));
  };

  const store = async (folders: readonly string[]): Promise<void> => {
    const filePath = await resolveFilePath();
    await fs.mkdir(parentPath(filePath), { recursive: true });
    await fs.writeTextFile(filePath, serializeRegistry(folders));
  };

  return {
    forget: async (folder) => {
      const folders = await load();
      if (folders.includes(folder)) {
        await store(folders.filter((known) => known !== folder));
      }
    },
    load,
    remember: async (folder) => {
      const folders = await load();
      if (!folders.includes(folder)) {
        await store([...folders, folder]);
      }
    },
  };
};
