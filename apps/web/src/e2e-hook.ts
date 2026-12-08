// Seeds a project for the end-to-end tests (`apps/web/e2e`, ADR 011). Loaded
// only with `?e2e=<fixture>`: before the app renders, the named `.urahn`
// archive is fetched from the test server and imported, and the app then
// opens it like any project that was open when it was last left.
import { importUrahnArchive } from "@urahn/core";

import type {
  FileSlot,
  LinkedFileHost,
  LinkRecord,
  WebPlatform,
  WebPlatformOptions,
} from "./platform";

const FIXTURE_NAME = /^[a-z0-9-]+$/u;
const FIXTURE_ROOT = "/__e2e__/";
const LAST_PROJECT_KEY = "tilia.lastProject";
const SEEDED_KEY = "tilia.e2e.seeded";

export const seedE2eProject = async (
  platform: WebPlatform,
  fixture: string
): Promise<void> => {
  if (!FIXTURE_NAME.test(fixture)) {
    return;
  }
  if (localStorage.getItem(SEEDED_KEY) !== null) {
    // A reload inside a test: keep what the test has done so far, also
    // when it has deleted the project.
    return;
  }
  await platform.ready();
  const response = await fetch(`${FIXTURE_ROOT}${fixture}.urahn`);
  const type = response.headers.get("content-type") ?? "";
  if (!response.ok || type.includes("text/html")) {
    return;
  }
  const archive = new Uint8Array(await response.arrayBuffer());
  const project = await importUrahnArchive(platform, archive);
  await project.db.close();
  localStorage.setItem(LAST_PROJECT_KEY, project.ref.id);
  localStorage.setItem(SEEDED_KEY, fixture);
};

/** A file "on the computer": what was written last, and a clock for it. */
interface StoredFile {
  bytes: Uint8Array;
  lastModified: number;
}

/**
 * Stands in for the save dialog of the system: it answers at once, and its
 * files live in `globalThis.urahnE2eFiles` by name, where a test reads them
 * and changes them as another program would.
 */
const memoryFileHost = (): LinkedFileHost<FileSlot> => {
  const files = new Map<string, StoredFile>();
  const links = new Map<string, LinkRecord<FileSlot>>();
  Object.assign(globalThis, { urahnE2eFiles: files });
  const slot = (name: string): FileSlot => ({
    createWritable: async () => {
      let written = new Uint8Array();
      return await Promise.resolve({
        close: async () => {
          const before = files.get(name)?.lastModified ?? 0;
          files.set(name, { bytes: written, lastModified: before + 1 });
          await Promise.resolve();
        },
        write: async (data: ArrayBuffer) => {
          written = new Uint8Array(data);
          await Promise.resolve();
        },
      });
    },
    getFile: async () => {
      const file = files.get(name);
      if (!file) {
        throw new DOMException("The file is gone.", "NotFoundError");
      }
      return await Promise.resolve({
        lastModified: file.lastModified,
        size: file.bytes.length,
      });
    },
    name,
    remove: async () => {
      files.delete(name);
      await Promise.resolve();
    },
  });
  return {
    choose: async (suggestedName) => {
      files.set(suggestedName, { bytes: new Uint8Array(), lastModified: 1 });
      return await Promise.resolve(slot(suggestedName));
    },
    forget: async (projectId) => {
      links.delete(projectId);
      await Promise.resolve();
    },
    get: async (projectId) =>
      await Promise.resolve(links.get(projectId) ?? null),
    save: async (record) => {
      links.set(record.id, record);
      await Promise.resolve();
    },
  };
};

/** `&saveDialog`: projects can be kept in a file, without a system dialog. */
/** Where the folder picker's stand-in keeps its project folder. */
export const E2E_FOLDER = ["e2e-folders", "Familie.urahn"] as const;

/**
 * Stands in for the folder picker of the system: it answers at once with
 * a folder in the browser's own storage, the same one every time, where a
 * test reads `tree.sqlite` as the computer would.
 */
const storageFolder = async (): Promise<FileSystemDirectoryHandle> => {
  let folder = await navigator.storage.getDirectory();
  for (const name of E2E_FOLDER) {
    folder = await folder.getDirectoryHandle(name, { create: true });
  }
  return folder;
};

export const e2ePlatformOptions = (
  params: URLSearchParams
): WebPlatformOptions => ({
  ...(params.has("saveDialog") ? { fileHost: memoryFileHost() } : {}),
  ...(params.has("folderDialog") ? { pickDirectory: storageFolder } : {}),
});
