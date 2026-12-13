// Seeds a project for the end-to-end tests (`apps/web/e2e`, ADR 011). Loaded
// only with `?e2e=<fixture>`: before the app renders, the named `.urahn`
// archive is fetched from the test server and imported, and the app then
// opens it like any project that was open when it was last left.
import { importUrahnArchive } from "@urahn/core";
import { STORAGE_KEYS } from "@urahn/ui/storage-keys";

import type {
  FileSlot,
  LinkedFileHost,
  LinkRecord,
  WebPlatform,
  WebPlatformOptions,
} from "./platform";

const FIXTURE_NAME = /^[a-z0-9-]+$/u;
const FIXTURE_ROOT = "/__e2e__/";

export const seedE2eProject = async (
  platform: WebPlatform,
  fixture: string
): Promise<void> => {
  if (!FIXTURE_NAME.test(fixture)) {
    return;
  }
  if (localStorage.getItem(STORAGE_KEYS.e2eSeeded) !== null) {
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
  localStorage.setItem(STORAGE_KEYS.lastProject, project.ref.id);
  localStorage.setItem(STORAGE_KEYS.e2eSeeded, fixture);
};

/** A file "on the computer": what was written last, and a clock for it. */
interface StoredFile {
  bytes: Uint8Array;
  lastModified: number;
}

/**
 * Stands in for the save and open dialogs of the system: they answer at once, and their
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
      const { bytes } = file;
      return await Promise.resolve({
        arrayBuffer: async () => {
          const copy = new Uint8Array(bytes.length);
          copy.set(bytes);
          return await Promise.resolve(copy.buffer);
        },
        lastModified: file.lastModified,
        size: bytes.length,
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
    // The open dialog answers with the file a test named in `urahnE2ePick`.
    pick: async () => {
      const name: unknown = Reflect.get(globalThis, "urahnE2ePick");
      return await Promise.resolve(
        typeof name === "string" && files.has(name) ? slot(name) : null
      );
    },
    save: async (record) => {
      links.set(record.id, record);
      await Promise.resolve();
    },
  };
};

export const e2ePlatformOptions = (
  params: URLSearchParams
): WebPlatformOptions =>
  params.has("saveDialog") ? { fileHost: memoryFileHost() } : {};
