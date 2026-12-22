import { describe, expect, test } from "bun:test";

import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";

import { migrate } from "../../db/migrate";
import { createDemoTree } from "../../demo";
import { importGedzip } from "../../gedcom/gedzip";
import { identityOf } from "../../ids";
import { importMedia } from "../../media";
import type { MediaDerivativeAdapter, UrahnPlatform } from "../../ports";
import { KnownProblemError } from "../../problem";
import { posterDesigns } from "../../schema";
import { loadRows } from "../../snapshot";
import {
  addPerson,
  deleteMedia,
  deletePerson,
  META_KEYS,
  openTreeStore,
} from "../../store";
import {
  createBunSqliteTestAdapter,
  createMemoryMediaStore,
} from "../../testing";
import {
  DATABASE_FILE,
  exportUrahnArchive,
  MANIFEST_FILE,
  readUrahnArchive,
  urahnArchiveAsGedzip,
} from "../urahn";

const KEPT = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1]);
const DROPPED = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 2]);
/** A name that only a deleted person and the change history hold. */
const SECRET = "Verschwiegenheitsprobe";
/** A poster kept in Gestalten: work of its maker, not part of the tree. */
const DESIGN = "Entwurfsprobe";

const copies: Pick<UrahnPlatform, "openDatabaseCopy"> = {
  openDatabaseCopy: async (sqlite) =>
    await Promise.resolve(createBunSqliteTestAdapter(sqlite)),
};

const derivatives: MediaDerivativeAdapter = {
  thumbnail: async () => await Promise.resolve(null),
};

/** The demo family, plus a person and a picture that were deleted again. */
const buildProject = async () => {
  const db = createBunSqliteTestAdapter();
  const media = createMemoryMediaStore();
  const store = await openTreeStore(db);
  await createDemoTree(store);
  await importMedia({ files: media, store }, { bytes: KEPT, name: "a.png" });
  const dropped = await importMedia(
    { files: media, store },
    { bytes: DROPPED, name: "b.png" }
  );
  const secret = await store.write((tx) =>
    addPerson(tx, { name: { given: "Gerda", surname: SECRET } })
  );
  await store.write((tx) => {
    deletePerson(tx, secret);
    deleteMedia(tx, dropped.mediaId);
  });
  const {
    persons: [someone],
  } = await loadRows(store.db);
  await store.write((tx) =>
    tx.insert(posterDesigns, {
      kind: "fan",
      name: DESIGN,
      part: "ancestors",
      personId: someone?.id ?? "",
      settings: { format: "poster" },
    })
  );
  return { db, media, store };
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const manifestIn = (
  files: Record<string, Uint8Array>
): Record<string, unknown> => {
  const parsed: unknown = JSON.parse(
    strFromU8(files[MANIFEST_FILE] ?? new Uint8Array())
  );
  if (!isRecord(parsed)) {
    throw new Error("The manifest is not an object");
  }
  return parsed;
};

const problemCodeOf = (error: unknown): string | null =>
  error instanceof KnownProblemError ? error.code : null;

const identities = (rows: { id: string; uid: string | null }[]): string[] =>
  rows.map(identityOf).toSorted();

const withManifest = async (
  change: (manifest: Record<string, unknown>) => void
): Promise<unknown> => {
  const { db, media } = await buildProject();
  const files = unzipSync(
    await exportUrahnArchive({ db, media, name: "Demo" })
  );
  const manifest = manifestIn(files);
  change(manifest);
  files[MANIFEST_FILE] = strToU8(JSON.stringify(manifest));
  return await readUrahnArchive(zipSync(files)).catch(
    (error: unknown) => error
  );
};

const holds = (bytes: Uint8Array, text: string): boolean =>
  Buffer.from(bytes).includes(text);

const countOf = (rows: { rows: unknown[][] }): number =>
  Number(rows.rows[0]?.[0] ?? 0);

describe("a copy to pass on", () => {
  test("holds every record as it stands, and nothing deleted", async () => {
    const { db, media, store } = await buildProject();
    const backup = await exportUrahnArchive({ db, media, name: "Demo" });
    const shared = await exportUrahnArchive({
      db,
      sharingCopies: copies,
      media,
      name: "Demo",
    });

    // The backup keeps the deleted person for undo; the copy does not.
    expect(holds(unzipSync(backup)[DATABASE_FILE] ?? backup, SECRET)).toBe(
      true
    );
    const contents = await readUrahnArchive(shared);
    expect(holds(contents.sqlite, SECRET)).toBe(false);

    const copy = createBunSqliteTestAdapter(contents.sqlite);
    const opened = await openTreeStore(copy);
    const rows = await loadRows(store.db);
    const designs = await store.designs();
    expect(designs.size).toBe(1);
    expect(holds(unzipSync(backup)[DATABASE_FILE] ?? backup, DESIGN)).toBe(
      true
    );
    expect(holds(contents.sqlite, DESIGN)).toBe(false);
    expect(await loadRows(opened.db)).toEqual(rows);
    const passedOn = await opened.designs();
    expect(passedOn.size).toBe(0);
    expect(await opened.undoDepth()).toBe(0);
    expect(
      countOf(
        await copy.query({
          sql: "SELECT count(*) FROM persons WHERE deleted_at IS NOT NULL",
        })
      )
    ).toBe(0);
    expect(countOf(await copy.query({ sql: "PRAGMA foreign_key_check" }))).toBe(
      0
    );

    // Only the picture a record still uses comes along.
    expect(contents.media.map(({ bytes }) => bytes)).toEqual([KEPT]);
    expect(contents.manifest.forSharing).toBe(true);
  });

  test("names the tree and the state it is at", async () => {
    const { db, media } = await buildProject();
    const backup = manifestIn(
      unzipSync(await exportUrahnArchive({ db, media, name: "Demo" }))
    );
    const shared = manifestIn(
      unzipSync(
        await exportUrahnArchive({
          db,
          sharingCopies: copies,
          media,
          name: "Demo",
        })
      )
    );
    const { rows } = await db.query({
      sql: "SELECT value FROM tree_meta WHERE key = 'tree_id'",
    });
    expect(backup.treeId).toBe(rows[0]?.[0] ?? null);
    expect(backup.stateId).toEqual(expect.any(String));
    expect(shared.treeId).toBe(backup.treeId);
    expect(shared.stateId).toBe(backup.stateId);
    expect(backup.forSharing).toBe(false);
    expect(backup.format).toBe("tilia-project");
  });
});

describe("what points at a deleted record", () => {
  test("goes with it in a copy to pass on", async () => {
    const { db, media, store } = await buildProject();
    const gone = await store.write((tx) =>
      addPerson(tx, { name: { given: "Ida", surname: "Fort" } })
    );
    await store.write((tx) => {
      tx.setMeta(META_KEYS.homePersonId, gone);
    });
    await store.write((tx) => {
      deletePerson(tx, gone);
    });
    const shared = await readUrahnArchive(
      await exportUrahnArchive({
        db,
        sharingCopies: copies,
        media,
        name: "Demo",
      })
    );
    const copy = createBunSqliteTestAdapter(shared.sqlite);
    const { rows } = await copy.query({
      params: [META_KEYS.homePersonId],
      sql: "SELECT value FROM tree_meta WHERE key = ?",
    });
    expect(rows).toEqual([]);
  });
});

describe("the state a file names", () => {
  test("is the one before a step that was undone", async () => {
    const { db, media, store } = await buildProject();
    const before = manifestIn(
      unzipSync(await exportUrahnArchive({ db, media, name: "Demo" }))
    );
    await store.write((tx) =>
      addPerson(tx, { name: { given: "Ida", surname: "Fort" } })
    );
    await store.undo();
    const after = manifestIn(
      unzipSync(await exportUrahnArchive({ db, media, name: "Demo" }))
    );
    expect(after.stateId).toBe(before.stateId);
  });
});

describe("a newer Urahn", () => {
  test("wrote a file this version refuses instead of opening half", async () => {
    const read = await withManifest((manifest) => {
      manifest.formatVersion = 3;
    });
    expect(problemCodeOf(read)).toBe("newer-version");
  });

  test("still reads a file of the first format", async () => {
    const read = await withManifest((manifest) => {
      manifest.format = "tilia-project";
      manifest.formatVersion = 1;
      delete manifest.treeId;
      delete manifest.stateId;
    });
    expect(read).not.toBeInstanceOf(Error);
  });

  test("made a project this version does not open", async () => {
    const db = createBunSqliteTestAdapter();
    await migrate(db);
    await db.batch([
      {
        params: ["29991231000000_later", 0],
        sql: "INSERT INTO tilia_migrations (id, applied_at) VALUES (?, ?)",
      },
    ]);
    const error = await migrate(db).catch((error_: unknown) => error_);
    expect(problemCodeOf(error)).toBe("newer-version");
  });
});

describe("a .urahn file to merge", () => {
  test("reads as a GEDZIP with the same persons and media", async () => {
    const { db, media, store } = await buildProject();
    const archive = await exportUrahnArchive({ db, media, name: "Demo" });
    const gedzip = await urahnArchiveAsGedzip(copies, archive);

    const target = await openTreeStore(createBunSqliteTestAdapter());
    const files = createMemoryMediaStore();
    await importGedzip({ derivatives, files, store: target }, gedzip);
    const here = await store.snapshot();
    const read = await target.snapshot();
    expect(identities([...read.persons.values()])).toEqual(
      identities([...here.persons.values()])
    );
    // The picture of the deleted media item is not part of the tree.
    const refs = await files.list();
    const stored = await Promise.all(
      refs.map(async (ref) => await files.get(ref))
    );
    expect(stored).toEqual([KEPT]);
  });
});
