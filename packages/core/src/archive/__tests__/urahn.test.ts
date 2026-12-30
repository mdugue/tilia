import { describe, expect, test } from "bun:test";

import { strToU8, unzipSync, zipSync } from "fflate";

import { createDemoTree } from "../../demo";
import { importMedia, mediaPath, sha256Hex } from "../../media";
import type { OpenProject, UrahnPlatform } from "../../ports";
import { loadRows } from "../../snapshot";
import { linkMedia, openTreeStore } from "../../store";
import {
  createBunSqliteTestAdapter,
  createMemoryMediaStore,
} from "../../testing";
import {
  exportUrahnArchive,
  importUrahnArchive,
  MANIFEST_FILE,
  readUrahnArchive,
  UrahnArchiveError,
} from "../urahn";

const PNG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3, 4]);

const buildProject = async () => {
  const db = createBunSqliteTestAdapter();
  const media = createMemoryMediaStore();
  const store = await openTreeStore(db);
  const { homePersonId } = await createDemoTree(store);
  const first = await importMedia(
    { files: media, store },
    { bytes: PNG, name: "Portrait Sabine.PNG" }
  );
  const again = await importMedia(
    { files: media, store },
    { bytes: PNG, name: "copy.png" }
  );
  await store.write((tx) => {
    linkMedia(
      tx,
      first.mediaId,
      { id: homePersonId, kind: "person" },
      { cropRect: { height: 0.5, width: 0.5, x: 0.1, y: 0.2 } }
    );
  });
  return { again, db, first, media, store };
};

const fakePlatform = (
  media = createMemoryMediaStore()
): Pick<UrahnPlatform, "deleteProject" | "importProject"> & {
  opened: OpenProject[];
} => {
  const opened: OpenProject[] = [];
  return {
    deleteProject: async (ref) => {
      await Promise.resolve();
      const index = opened.findIndex((project) => project.ref.id === ref.id);
      opened.splice(index, 1);
    },
    importProject: async (name, sqlite) => {
      await Promise.resolve();
      const project: OpenProject = {
        db: createBunSqliteTestAdapter(sqlite),
        media,
        ref: { id: `p${opened.length}`, location: "opfs", name },
      };
      opened.push(project);
      return project;
    },
    opened,
  };
};

describe("media import", () => {
  test("is content-addressed and deduplicated", async () => {
    const { first, again, media } = await buildProject();
    expect(first.sha256).toBe(await sha256Hex(PNG));
    expect(first.deduplicated).toBe(false);
    expect(again).toEqual({ ...first, deduplicated: true });
    const stored = await media.list();
    expect(stored).toEqual([{ extension: "png", sha256: first.sha256 }]);
    expect(mediaPath(stored[0] ?? { extension: "", sha256: "" })).toBe(
      `media/${first.sha256.slice(0, 2)}/${first.sha256}.png`
    );
  });
});

describe(".urahn archive", () => {
  test("round-trips the database and media without loss", async () => {
    const { db, media, store, first } = await buildProject();
    const archive = await exportUrahnArchive({ db, media, name: "Demo" });

    const files = unzipSync(archive);
    expect(Object.keys(files)).toContain(MANIFEST_FILE);
    expect(Object.keys(files)).toContain("tree.sqlite");
    expect(Object.keys(files)).toContain(
      mediaPath({ extension: "png", sha256: first.sha256 })
    );

    const platform = fakePlatform();
    const project = await importUrahnArchive(platform, archive);
    expect(project.ref.name).toBe("Demo");
    const copy = await openTreeStore(project.db);

    expect(await loadRows(copy.db)).toEqual(await loadRows(store.db));
    expect(await copy.undoDepth()).toBe(await store.undoDepth());
    expect(
      await project.media.get({ extension: "png", sha256: first.sha256 })
    ).toEqual(PNG);
    const hits = await copy.search("Geschwisterkinder");
    expect(hits).toHaveLength(1);
  });

  test("an import that cannot store the media leaves no project behind", async () => {
    const { db, media } = await buildProject();
    const archive = await exportUrahnArchive({ db, media, name: "Demo" });
    const platform = fakePlatform({
      ...createMemoryMediaStore(),
      put: async () => {
        await Promise.resolve();
        throw new Error("storage full");
      },
    });
    const error = await importUrahnArchive(platform, archive).catch(
      (error_: unknown) => error_
    );
    expect(String(error)).toContain("storage full");
    expect(platform.opened).toEqual([]);
  });

  test("an empty file a broken-off write left does not spoil the archive", async () => {
    const { db, first, media } = await buildProject();
    const leftover = { extension: "jpg", sha256: "ab".repeat(32) };
    await media.put(leftover, new Uint8Array());
    const archive = await exportUrahnArchive({ db, media, name: "Demo" });
    const contents = await readUrahnArchive(archive);
    expect(contents.media.map(({ ref }) => ref.sha256)).toEqual([first.sha256]);
  });

  test("rejects foreign and corrupted archives", async () => {
    const { db, media } = await buildProject();
    const notZip = readUrahnArchive(strToU8("0 HEAD\n0 TRLR\n"));
    expect(await notZip.catch((error: unknown) => error)).toBeInstanceOf(
      UrahnArchiveError
    );

    const plainZip = readUrahnArchive(zipSync({ "a.txt": strToU8("hi") }));
    expect(await plainZip.catch((error: unknown) => error)).toBeInstanceOf(
      UrahnArchiveError
    );

    const archive = await exportUrahnArchive({ db, media, name: "Demo" });
    const files = unzipSync(archive);
    const sqlite = files["tree.sqlite"] ?? new Uint8Array();
    sqlite[sqlite.length - 1] = (sqlite.at(-1) ?? 0) ^ 0xff;
    const tampered = readUrahnArchive(zipSync(files));
    const error = await tampered.catch((error_: unknown) => error_);
    expect(error).toBeInstanceOf(UrahnArchiveError);
    expect(String(error)).toContain("checksum");
  });
});
