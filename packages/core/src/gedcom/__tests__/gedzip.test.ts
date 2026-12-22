import { describe, expect, test } from "bun:test";

import { strToU8, unzipSync, zipSync } from "fflate";

import { mediaPath, sha256Hex } from "../../media/service";
import type { MediaDerivativeAdapter, MediaStoreAdapter } from "../../ports";
import type { TreeSnapshot } from "../../snapshot/types";
import { openTreeStore } from "../../store/store";
import {
  createBunSqliteTestAdapter,
  createMemoryMediaStore,
} from "../../testing";
import { readIncoming } from "../../tree-merge/incoming";
import {
  exportGedcom,
  exportGedzip,
  GEDZIP_DATASET,
  importGedcom,
  importGedzip,
  isGedzip,
} from "../index.ts";
import type { GedcomImportReport } from "../index.ts";
import { FAMILY_TREE_MAKER_GED } from "./fixtures/family-tree-maker.ts";
import { GEDCOM_SEVEN_GED } from "./fixtures/gedcom-seven.ts";
import { describeTree, encode, fixedNow, lookups, xrefsOf } from "./helpers.ts";

const PORTRAIT = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6]);
const REVERSE = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 9, 8, 7, 6]);
const IMAGE_WIDTH = 400;
const IMAGE_HEIGHT = 500;

/** Stands in for the platform thumbnailer: every image is 400 x 500. */
const derivatives: MediaDerivativeAdapter = {
  thumbnail: async () =>
    await Promise.resolve({
      dataUrl: "data:image/webp;base64,AAAA",
      height: IMAGE_HEIGHT,
      width: IMAGE_WIDTH,
    }),
};

interface Project {
  files: MediaStoreAdapter;
  report: GedcomImportReport;
  snapshot: TreeSnapshot;
}

const importArchive = async (zip: Uint8Array): Promise<Project> => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const files = createMemoryMediaStore();
  const report = await importGedzip({ derivatives, files, store }, zip);
  return { files, report, snapshot: await store.snapshot() };
};

/** The 7.0 fixture as a GEDZIP, the way another program would write it. */
const foreignArchive = (): Uint8Array =>
  zipSync({
    "gedcom.ged": strToU8(GEDCOM_SEVEN_GED),
    "media/Portraet.jpg": PORTRAIT,
    "media/portraet rueckseite.png": REVERSE,
    "readme.txt": strToU8("not referenced"),
  });

describe("GEDZIP", () => {
  test("isGedzip checks the ZIP magic", () => {
    expect(isGedzip(foreignArchive())).toBe(true);
    expect(isGedzip(encode(GEDCOM_SEVEN_GED))).toBe(false);
    expect(isGedzip(new Uint8Array())).toBe(false);
  });

  test("imports media files into the content-addressed store", async () => {
    const { files, report, snapshot } = await importArchive(foreignArchive());
    const tree = lookups(snapshot);
    expect(report.counts.media).toBe(2);
    expect(report.warnings).toEqual([]);
    expect(report.preservedTags.OBJE).toBeUndefined();
    const portraitHash = await sha256Hex(PORTRAIT);
    const reverseHash = await sha256Hex(REVERSE);
    const items = [...snapshot.media.values()].toSorted(
      (left, right) => left.byteSize - right.byteSize
    );
    expect(items).toHaveLength(2);
    const [reverse, portrait] = items;
    expect(portrait).toMatchObject({
      byteSize: PORTRAIT.byteLength,
      description: "Öl auf Leinwand, Privatbesitz.",
      extensions: null,
      fileExtension: "jpg",
      gedcomXref: "@O1@",
      height: IMAGE_HEIGHT,
      mimeType: "image/jpeg",
      originalName: "portraet.jpg",
      sha256: portraitHash,
      title: "Porträt Friedrich Wilhelm von Brandt",
      width: IMAGE_WIDTH,
    });
    expect(reverse).toMatchObject({
      fileExtension: "png",
      gedcomXref: null,
      originalName: "portraet rueckseite.png",
      sha256: reverseHash,
      title: null,
    });
    expect(await files.get({ extension: "jpg", sha256: portraitHash })).toEqual(
      PORTRAIT
    );
    expect(await files.get({ extension: "png", sha256: reverseHash })).toEqual(
      REVERSE
    );
    const person = tree.person("@I1@");
    const links = snapshot.mediaLinksByTarget.get(`person:${person.id}`);
    expect(links?.map((link) => link.mediaId)).toEqual([
      portrait?.id ?? "",
      reverse?.id ?? "",
    ]);
    expect(links?.[0]).toMatchObject({
      caption: "Porträt um 1750",
      cropRect: { height: 0.5, width: 0.5, x: 0.1, y: 0.1 },
      extensions: null,
      sortOrder: 0,
    });
    expect(links?.[1]).toMatchObject({ caption: null, cropRect: null });
    expect(
      person.extensions?.some((extension) => extension.tag === "OBJE")
    ).toBe(false);
  });

  test("stores all files in one write, the same bytes once", async () => {
    const adapter = createBunSqliteTestAdapter();
    const store = await openTreeStore(adapter);
    const files = createMemoryMediaStore();
    const lines = [
      "0 HEAD",
      "1 GEDC",
      "2 VERS 5.5.1",
      ...["eins.jpg", "zwei.jpg", "drei.png"].flatMap((name, index) => [
        `0 @O${index}@ OBJE`,
        `1 FILE media/${name}`,
      ]),
      "0 TRLR",
      "",
    ];
    const zip = zipSync({
      "gedcom.ged": strToU8(lines.join("\n")),
      "media/drei.png": REVERSE,
      "media/eins.jpg": PORTRAIT,
      "media/zwei.jpg": PORTRAIT,
    });
    const before = adapter.batchCount();
    await readIncoming({ derivatives, files, store }, zip, {
      now: fixedNow().getTime(),
    });
    expect(adapter.batchCount()).toBe(before + 1);
    const { media } = await store.snapshot();
    const names = new Set(
      [...media.values()].map(({ originalName }) => originalName)
    );
    expect(media.size).toBe(2);
    expect(names).toEqual(new Set(["drei.png", "eins.jpg"]));
  });

  test("export -> import keeps media rows, links, hashes and bytes", async () => {
    const first = await importArchive(foreignArchive());
    const zip = await exportGedzip({
      files: first.files,
      options: { now: fixedNow },
      snapshot: first.snapshot,
    });
    expect(isGedzip(zip)).toBe(true);
    const entries = unzipSync(zip);
    const paths = [...first.snapshot.media.values()].map((item) =>
      mediaPath({ extension: item.fileExtension, sha256: item.sha256 })
    );
    expect(Object.keys(entries).toSorted()).toEqual(
      [GEDZIP_DATASET, ...paths].toSorted()
    );
    const dataset = new TextDecoder().decode(entries[GEDZIP_DATASET]);
    expect(dataset).toContain("2 VERS 7.0");
    for (const path of paths) {
      expect(dataset).toContain(`1 FILE ${path}\n`);
    }
    expect(dataset).toContain(
      "2 CROP\n3 TOP 50\n3 LEFT 40\n3 HEIGHT 250\n3 WIDTH 200\n"
    );
    expect(dataset).toContain("2 FORM image/jpeg\n3 MEDI PHOTO\n");
    expect(dataset).toContain("2 _ONAME portraet.jpg\n");

    const second = await importArchive(zip);
    expect(second.report.counts.media).toBe(2);
    expect(second.report.warnings).toEqual([]);
    expect(describeTree(second.snapshot, xrefsOf(first.snapshot))).toEqual(
      describeTree(first.snapshot)
    );
    for (const item of first.snapshot.media.values()) {
      const ref = { extension: item.fileExtension, sha256: item.sha256 };
      const bytes = await second.files.get(ref);
      expect(bytes).toEqual(await first.files.get(ref));
      expect(bytes && (await sha256Hex(bytes))).toBe(item.sha256);
    }
    const again = await exportGedzip({
      files: second.files,
      options: { now: fixedNow },
      snapshot: second.snapshot,
    });
    expect(new TextDecoder().decode(unzipSync(again)[GEDZIP_DATASET])).toBe(
      dataset
    );
  });

  test("a 5.5.1 dataset carries crops as _CROP and survives the cycle", async () => {
    const first = await importArchive(foreignArchive());
    const zip = await exportGedzip({
      files: first.files,
      options: { now: fixedNow, version: "5.5.1" },
      snapshot: first.snapshot,
    });
    const dataset = new TextDecoder().decode(unzipSync(zip)[GEDZIP_DATASET]);
    expect(dataset).toContain("2 VERS 5.5.1");
    expect(dataset).toContain("2 _CROP\n3 TOP 50\n");
    expect(dataset).toContain("2 FORM jpg\n");
    const second = await importArchive(zip);
    expect(describeTree(second.snapshot, xrefsOf(first.snapshot))).toEqual(
      describeTree(first.snapshot)
    );
  });

  test("custom file names and the preferred picture of a person", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    const files = createMemoryMediaStore();
    const mediaFiles = new Map([
      [
        "C:/Users/Pat/Documents/Family Tree Maker/Miller Media/Mary Jones 1900.jpg",
        PORTRAIT,
      ],
    ]);
    await importGedcom(
      { derivatives, files, store },
      encode(FAMILY_TREE_MAKER_GED),
      {
        mediaFiles,
      }
    );
    const snapshot = await store.snapshot();
    const tree = lookups(snapshot);
    const [item] = snapshot.media.values();
    expect(item).toMatchObject({
      dateValue: "1900",
      originalName: "Mary Jones 1900.jpg",
      title: "Mary Jones, about 1900",
    });
    expect(item?.extensions).toEqual([
      {
        tag: "_META",
        value:
          "<metadataxml><content><line>scan</line></content></metadataxml>",
      },
    ]);
    expect(tree.person("@I1@").primaryMediaId).toBe(item?.id ?? "");
    const zip = await exportGedzip({
      files,
      options: {
        mediaFileName: (media) => `Fotos/${media.originalName}`,
        now: fixedNow,
      },
      snapshot,
    });
    const entries = unzipSync(zip);
    expect(entries["Fotos/Mary Jones 1900.jpg"]).toEqual(PORTRAIT);
    const dataset = new TextDecoder().decode(entries[GEDZIP_DATASET]);
    expect(dataset).toContain("1 FILE Fotos/Mary%20Jones%201900.jpg\n");
    expect(dataset).toContain("1 OBJE @M1@\n2 _PRIM Y\n");
    expect(dataset).not.toContain("_PHOTO");
    const second = await importArchive(zip);
    const [copy] = second.snapshot.media.values();
    expect(copy).toMatchObject({
      dateValue: "1900",
      originalName: "Mary Jones 1900.jpg",
      sha256: item?.sha256,
    });
    expect(lookups(second.snapshot).person("@I1@").primaryMediaId).toBe(
      copy?.id ?? ""
    );
  });

  test("falls back to the first .ged entry and rejects archives without one", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    const report = await importGedzip(
      { store },
      zipSync({ "export/Stammbaum.GED": strToU8(GEDCOM_SEVEN_GED) })
    );
    expect(report.counts.persons).toBe(6);
    const plain = exportGedcom(await store.snapshot(), {
      now: fixedNow,
      version: "7.0",
    });
    expect(plain.warnings).toEqual([]);
    await expect(
      importGedzip({ store }, zipSync({ "readme.txt": strToU8("nothing") }))
    ).rejects.toThrow("no GEDCOM file");
  });
});

/** Two persons on a wedding picture, one of them also alone on another. */
const COUPLE_GED = (portraitMark: string) =>
  [
    "0 HEAD",
    "1 GEDC",
    "2 VERS 7.0",
    "1 SOUR OTHER",
    "0 @I1@ INDI",
    "1 NAME Anna /Lind/",
    "1 OBJE @O1@",
    "1 OBJE @O2@",
    portraitMark,
    "0 @I2@ INDI",
    "1 NAME Karl /Lind/",
    "1 OBJE @O1@",
    "0 @O1@ OBJE",
    "1 FILE media/hochzeit.jpg",
    "2 FORM image/jpeg",
    "0 @O2@ OBJE",
    "1 FILE media/anna.png",
    "2 FORM image/png",
    "0 TRLR",
    "",
  ]
    .filter((line) => line !== "")
    .join("\n");

const coupleArchive = (portraitMark = ""): Uint8Array =>
  zipSync({
    "gedcom.ged": strToU8(`${COUPLE_GED(portraitMark)}\n`),
    "media/anna.png": REVERSE,
    "media/hochzeit.jpg": PORTRAIT,
  });

describe("portraits of a file that marks none", () => {
  test("a person's first picture becomes the portrait, one of them alone first", async () => {
    const { snapshot } = await importArchive(coupleArchive());
    const tree = lookups(snapshot);
    const wedding = [...snapshot.media.values()].find(
      (item) => item.originalName === "hochzeit.jpg"
    );
    const alone = [...snapshot.media.values()].find(
      (item) => item.originalName === "anna.png"
    );
    expect(tree.person("@I1@").primaryMediaId).toBe(alone?.id ?? "");
    expect(tree.person("@I2@").primaryMediaId).toBe(wedding?.id ?? "");
  });

  test("a file that says _PRIM anywhere keeps its own choice", async () => {
    const { snapshot } = await importArchive(coupleArchive("2 _PRIM N"));
    const tree = lookups(snapshot);
    expect(tree.person("@I1@").primaryMediaId).toBeNull();
    expect(tree.person("@I2@").primaryMediaId).toBeNull();
  });
});
