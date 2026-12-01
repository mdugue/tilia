// In-page scenario for `scripts/smoke.ts`. Loaded only in dev or with
// `?smoke`; it drives the real platform adapter inside a real browser engine.
import { migrate } from "@tilia/core";
import type { MediaFileRef, OpenProject, SqlValue } from "@tilia/core";

import type { WebPlatform, WebPlatformOptions } from "./platform";

export interface SmokeReport {
  persistence: string;
  persistenceReason: string;
  crossOriginIsolated: boolean;
  migrations: number;
  projectId: string;
  importedId: string;
  media: MediaFileRef;
  thumbnailType: string;
  /** `null` when the engine has no File System Access API. */
  folder: FolderReport | null;
  steps: string[];
}

export interface FolderReport {
  id: string;
  databaseBytes: number;
}

export interface SmokeVerification {
  persistence: string;
  serviceWorker: boolean;
  crossOriginIsolated: boolean;
  steps: string[];
}

export interface SmokeHook {
  run: () => Promise<SmokeReport>;
  verify: (report: SmokeReport) => Promise<SmokeVerification>;
}

declare global {
  interface Window {
    tiliaSmoke?: SmokeHook;
  }
}

const SQLITE_MAGIC = "SQLite format 3";
const EXPECTED_ROWS: SqlValue[][] = [
  [1, "Anna"],
  [2, "Björn"],
];
const SELECT_ITEMS = "SELECT id, label FROM smoke_items ORDER BY id";
const IMAGE_WIDTH = 640;
const IMAGE_HEIGHT = 320;
const MEDIA_BYTES = 4096;
const BYTE_RANGE = 256;
const HEX_RADIX = 16;
const FLUSH_WAIT_MS = 600;
const SCRATCH_PARENT = "smoke-folders";
const SCRATCH_FOLDER = "Smoke.urahn";

const assert = (condition: boolean, message: string): void => {
  if (!condition) {
    throw new Error(`Smoke assertion failed: ${message}`);
  }
};

const sameJson = (left: unknown, right: unknown): boolean =>
  JSON.stringify(left) === JSON.stringify(right);

const sameBytes = (left: Uint8Array | null, right: Uint8Array): boolean =>
  left !== null &&
  left.length === right.length &&
  left.every((value, index) => value === right[index]);

const sha256Hex = async (bytes: Uint8Array): Promise<string> => {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new Uint8Array(bytes).buffer
  );
  return [...new Uint8Array(digest)]
    .map((value) => value.toString(HEX_RADIX).padStart(2, "0"))
    .join("");
};

const sampleBytes = (): Uint8Array =>
  Uint8Array.from({ length: MEDIA_BYTES }, (_, index) => index % BYTE_RANGE);

const samplePng = async (): Promise<Uint8Array> => {
  const canvas = document.createElement("canvas");
  canvas.width = IMAGE_WIDTH;
  canvas.height = IMAGE_HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("No 2d canvas context.");
  }
  context.fillStyle = "#2f6b3f";
  context.fillRect(0, 0, IMAGE_WIDTH, IMAGE_HEIGHT);
  const encoded = Promise.withResolvers<Blob | null>();
  canvas.toBlob(encoded.resolve, "image/png");
  const blob = await encoded.promise;
  if (!blob) {
    throw new Error("Could not encode the sample PNG.");
  }
  return new Uint8Array(await blob.arrayBuffer());
};

const rejects = async (action: () => Promise<unknown>): Promise<string> => {
  try {
    await action();
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  return "";
};

const queryItems = async (project: OpenProject): Promise<SqlValue[][]> => {
  const { rows } = await project.db.query({ sql: SELECT_ITEMS });
  return rows;
};

const checkDatabase = async (
  project: OpenProject,
  steps: string[]
): Promise<number> => {
  const applied = await migrate(project.db);
  assert(applied.length > 0, "core migrations were applied");
  const again = await migrate(project.db);
  assert(again.length === 0, "migrate is idempotent");
  steps.push(`migrate (${applied.length})`);

  await project.db.batch([
    {
      sql: "CREATE TABLE smoke_items (id INTEGER PRIMARY KEY, label TEXT NOT NULL UNIQUE)",
    },
    { params: [1, "Anna"], sql: "INSERT INTO smoke_items VALUES (?, ?)" },
    { params: [2, "Björn"], sql: "INSERT INTO smoke_items VALUES (?, ?)" },
  ]);
  const result = await project.db.query({ sql: SELECT_ITEMS });
  assert(sameJson(result.columns, ["id", "label"]), "column names");
  assert(sameJson(result.rows, EXPECTED_ROWS), "inserted rows are read back");
  steps.push("batch + query");

  const failure = await rejects(async () => {
    await project.db.batch([
      { params: [3, "Clara"], sql: "INSERT INTO smoke_items VALUES (?, ?)" },
      { params: [4, "Anna"], sql: "INSERT INTO smoke_items VALUES (?, ?)" },
    ]);
  });
  assert(failure.includes("UNIQUE"), `failing batch rejects (${failure})`);
  assert(
    sameJson(await queryItems(project), EXPECTED_ROWS),
    "failing batch rolled back completely"
  );
  steps.push("rollback");

  const pragma = await project.db.query({ sql: "PRAGMA foreign_keys" });
  assert(pragma.rows[0]?.[0] === 1, "foreign keys are enforced");
  const big = await project.db.query({ sql: "SELECT 1099511627776 AS big" });
  assert(big.rows[0]?.[0] === 1_099_511_627_776, "64-bit ints are numbers");
  steps.push("pragmas + value mapping");
  return applied.length;
};

const checkMedia = async (
  project: OpenProject,
  steps: string[]
): Promise<MediaFileRef> => {
  const bytes = sampleBytes();
  const ref: MediaFileRef = {
    extension: "bin",
    sha256: await sha256Hex(bytes),
  };
  const other: MediaFileRef = { extension: "txt", sha256: "ab".repeat(32) };
  assert(!(await project.media.has(ref)), "media is absent before put");
  assert((await project.media.get(ref)) === null, "absent media reads null");
  await project.media.put(ref, bytes);
  await project.media.put(other, new Uint8Array([1, 2, 3]));
  assert(await project.media.has(ref), "media exists after put");
  assert(sameBytes(await project.media.get(ref), bytes), "media round trip");
  const listed = await project.media.list();
  assert(listed.length === 2, "media list has both");
  await project.media.delete(other);
  await project.media.delete(other);
  assert(sameJson(await project.media.list(), [ref]), "media delete");
  steps.push("media round trip");
  return ref;
};

const checkThumbnail = async (
  platform: WebPlatform,
  steps: string[]
): Promise<string> => {
  const png = await samplePng();
  const thumbnail = await platform.derivatives.thumbnail(png, "image/png");
  assert(thumbnail !== null, "thumbnail is produced");
  assert(
    thumbnail?.width === IMAGE_WIDTH && thumbnail.height === IMAGE_HEIGHT,
    "thumbnail reports the original size"
  );
  const dataUrl = thumbnail?.dataUrl ?? "";
  assert(dataUrl.startsWith("data:image/"), "thumbnail is a data URL");
  const cropped = await platform.derivatives.thumbnail(png, "image/png", {
    height: 0.5,
    width: 0.25,
    x: 0.5,
    y: 0.25,
  });
  assert(cropped !== null, "cropped thumbnail is produced");
  assert(
    (await platform.derivatives.thumbnail(png, "application/pdf")) === null,
    "non-image mime type yields null"
  );
  assert(
    (await platform.derivatives.thumbnail(sampleBytes(), "image/png")) === null,
    "undecodable image yields null"
  );
  steps.push("thumbnail");
  return dataUrl.slice("data:".length, dataUrl.indexOf(";"));
};

const checkDelete = async (
  platform: WebPlatform,
  steps: string[]
): Promise<void> => {
  const scratch = await platform.createProject("Smoke scratch");
  await scratch.db.batch([{ sql: "CREATE TABLE t (x)" }]);
  await scratch.media.put(
    { extension: "txt", sha256: "cd".repeat(32) },
    new Uint8Array([1])
  );
  await scratch.db.close();
  await platform.deleteProject(scratch.ref);
  const refs = await platform.listProjects();
  assert(
    refs.every((ref) => ref.id !== scratch.ref.id),
    "deleted project is no longer listed"
  );
  steps.push("delete project");
};

const scratchFolder = async (): Promise<FileSystemDirectoryHandle> => {
  const root = await navigator.storage.getDirectory();
  const parent = await root.getDirectoryHandle(SCRATCH_PARENT, {
    create: true,
  });
  return await parent.getDirectoryHandle(SCRATCH_FOLDER, { create: true });
};

/** Stands in for `showDirectoryPicker`: a project folder inside OPFS. */
export const smokePlatformOptions: WebPlatformOptions = {
  pickDirectory: scratchFolder,
};

const hasFolderAccess = (): boolean => "showDirectoryPicker" in globalThis;

/**
 * Folder mode against a real directory handle: the database must end up as
 * a valid `tree.sqlite` next to `media/<2 hex>/<sha256>.<ext>`.
 */
const checkFolder = async (
  platform: WebPlatform,
  steps: string[]
): Promise<FolderReport | null> => {
  if (!(platform.openFolder && hasFolderAccess())) {
    return null;
  }
  const created = await platform.openFolder("create");
  if (!created) {
    throw new Error("Smoke assertion failed: folder project was created");
  }
  assert(created.ref.location === "folder", "folder project location");
  assert(created.ref.name === "Smoke", "name comes from the folder name");
  await checkDatabase(created, steps);
  const media = await checkMedia(created, steps);
  await created.db.close();

  const directory = await scratchFolder();
  const fileHandle = await directory.getFileHandle("tree.sqlite");
  const file = await fileHandle.getFile();
  const header = new Uint8Array(
    await file.slice(0, SQLITE_MAGIC.length).arrayBuffer()
  );
  assert(
    new TextDecoder().decode(header) === SQLITE_MAGIC,
    "tree.sqlite in the folder is a SQLite file after close"
  );
  const mediaDirectory = await directory.getDirectoryHandle("media");
  const shard = await mediaDirectory.getDirectoryHandle(
    media.sha256.slice(0, 2)
  );
  await shard.getFileHandle(`${media.sha256}.${media.extension}`);

  const reopened = await platform.openFolder("open");
  if (!reopened) {
    throw new Error("Smoke assertion failed: folder project was reopened");
  }
  assert(reopened.ref.id === created.ref.id, "same folder keeps its id");
  assert(
    sameJson(await queryItems(reopened), EXPECTED_ROWS),
    "folder database was written back and read again"
  );
  // Left open on purpose: the write-behind flush alone (no `close()`) must
  // bring this batch to disk before the reload.
  await reopened.db.batch([
    { params: [5, "Emil"], sql: "INSERT INTO smoke_items VALUES (?, ?)" },
  ]);
  const flushed = Promise.withResolvers<null>();
  setTimeout(flushed.resolve, FLUSH_WAIT_MS, null);
  await flushed.promise;
  const refs = await platform.listProjects();
  const folders = refs.filter((ref) => ref.location === "folder");
  assert(folders.length === 1, "the folder is listed exactly once");
  steps.push("folder mode");
  return { databaseBytes: file.size, id: created.ref.id };
};

const verifyFolder = async (
  platform: WebPlatform,
  folder: FolderReport,
  steps: string[]
): Promise<void> => {
  const refs = await platform.listProjects();
  const ref = refs.find((candidate) => candidate.id === folder.id);
  if (!ref) {
    throw new Error("Smoke assertion failed: folder handle survived reload");
  }
  const project = await platform.openProject(ref);
  assert(
    sameJson(await queryItems(project), [...EXPECTED_ROWS, [5, "Emil"]]),
    "folder rows incl. the write-behind batch survived the reload"
  );
  await project.db.close();
  await platform.deleteProject(ref);
  const remaining = await platform.listProjects();
  assert(
    remaining.every((candidate) => candidate.id !== folder.id),
    "a forgotten folder is no longer listed"
  );
  const directory = await scratchFolder();
  await directory.getFileHandle("tree.sqlite");
  steps.push("reopened folder project, then forgot it (files kept)");
};

const run = async (platform: WebPlatform): Promise<SmokeReport> => {
  const steps: string[] = [];
  const persistence = await platform.ready();
  const project = await platform.createProject("Smoke A");
  const migrations = await checkDatabase(project, steps);
  const media = await checkMedia(project, steps);

  const exported = await project.db.exportBytes();
  const magic = new TextDecoder().decode(
    exported.subarray(0, SQLITE_MAGIC.length)
  );
  assert(magic === SQLITE_MAGIC, "export is a SQLite file");
  const imported = await platform.importProject("Smoke B", exported);
  assert(
    sameJson(await queryItems(imported), EXPECTED_ROWS),
    "imported project has the rows"
  );
  assert(
    (await rejects(
      async () => await platform.importProject("Bad", sampleBytes())
    )) !== "",
    "importing garbage is rejected"
  );
  steps.push("export + import");

  const thumbnailType = await checkThumbnail(platform, steps);
  await checkDelete(platform, steps);
  const folder = await checkFolder(platform, steps);

  const listed = await platform.listProjects();
  const ids = new Set(listed.map((ref) => ref.id));
  assert(ids.has(project.ref.id) && ids.has(imported.ref.id), "both listed");
  await project.db.close();
  await imported.db.close();
  steps.push("list + close");

  return {
    crossOriginIsolated: globalThis.crossOriginIsolated,
    folder,
    importedId: imported.ref.id,
    media,
    migrations,
    persistence,
    persistenceReason: platform.persistenceReason,
    projectId: project.ref.id,
    steps,
    thumbnailType,
  };
};

const verify = async (
  platform: WebPlatform,
  report: SmokeReport
): Promise<SmokeVerification> => {
  const steps: string[] = [];
  const persistence = await platform.ready();
  const refs = await platform.listProjects();
  if (report.persistence === "memory") {
    // The fallback must not pretend to persist anything.
    assert(persistence === "memory", "still on the memory fallback");
    assert(refs.length === 0, "memory projects are gone after a reload");
    steps.push("memory fallback kept nothing");
    return {
      crossOriginIsolated: globalThis.crossOriginIsolated,
      persistence,
      serviceWorker: false,
      steps,
    };
  }
  for (const id of [report.projectId, report.importedId]) {
    const ref = refs.find((candidate) => candidate.id === id);
    if (!ref) {
      throw new Error(`Smoke assertion failed: project ${id} survived reload`);
    }
    const project = await platform.openProject(ref);
    assert(
      sameJson(await queryItems(project), EXPECTED_ROWS),
      `rows of ${ref.name} survived the reload`
    );
    const pending = await migrate(project.db);
    assert(pending.length === 0, "schema survived reload");
    if (id === report.projectId) {
      assert(
        sameBytes(await project.media.get(report.media), sampleBytes()),
        "media survived the reload"
      );
    }
    await project.db.close();
    steps.push(`reopened ${ref.name}`);
  }
  if (report.folder) {
    await verifyFolder(platform, report.folder, steps);
  }
  const registration = await navigator.serviceWorker?.getRegistration();
  return {
    crossOriginIsolated: globalThis.crossOriginIsolated,
    persistence,
    serviceWorker: Boolean(registration?.active),
    steps,
  };
};

export const installSmokeHook = (platform: WebPlatform): void => {
  globalThis.window.tiliaSmoke = {
    run: async () => await run(platform),
    verify: async (report) => await verify(platform, report),
  };
};
