import { beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";

import { unzlibSync } from "fflate";

import { mediaPath, sha256Hex } from "../../../media/service";
import type { MediaDerivativeAdapter, MediaStoreAdapter } from "../../../ports";
import type { MediaItem, MediaLink, TreeSnapshot } from "../../../snapshot";
import {
  createMemoryMediaStore,
  digestTree,
  GENERATION_TIMEOUT_MS,
  openTestStore,
} from "../../__tests__/support";
import { createDemoTree } from "../../demo";
import { buildLargeDemo, createLargeDemoTree } from "../../large/tree";
import type { LargeDemoBuild } from "../../large/tree";
import { createPdf } from "../pdf";
import { crc32, createCanvas, drawText, encodePng, toCardText } from "../png";

interface Generated {
  snapshot: TreeSnapshot;
  files: MediaStoreAdapter;
  mediaCount: number;
  milliseconds: number;
  progress: { fraction: number; phase: string }[];
  hash: string;
}

interface Fixture extends Generated {
  build: LargeDemoBuild;
  /** A second, independent run: for determinism and a warm timing. */
  again: Generated;
  /** The same tree without media, timed on this machine in this run. */
  treeMilliseconds: number;
}

/**
 * Media may cost this many times the tree alone. A fixed number of
 * milliseconds would also measure the machine: a slower or busy one exceeds
 * it without anything having become slower. Measured: about 2 on an idle
 * machine, up to 4 on a heavily overloaded one.
 */
const MEDIA_COST_FACTOR = 8;

setDefaultTimeout(GENERATION_TIMEOUT_MS);

let fixture: Fixture;

const generate = async (): Promise<Generated> => {
  const store = await openTestStore();
  const files = createMemoryMediaStore();
  const progress: Fixture["progress"] = [];
  const started = performance.now();
  const result = await createLargeDemoTree(store, {
    files,
    onProgress: (fraction, phase) => {
      progress.push({ fraction, phase });
    },
  });
  const milliseconds = performance.now() - started;
  const { hash } = await digestTree(store);
  return {
    files,
    hash,
    mediaCount: result.mediaCount,
    milliseconds,
    progress,
    snapshot: await store.snapshot(),
  };
};

const timeTreeAlone = async (): Promise<number> => {
  const store = await openTestStore();
  const started = performance.now();
  await createLargeDemoTree(store);
  return performance.now() - started;
};

beforeAll(async () => {
  const first = await generate();
  const again = await generate();
  fixture = {
    ...first,
    again,
    build: buildLargeDemo(),
    treeMilliseconds: await timeTreeAlone(),
  };
}, GENERATION_TIMEOUT_MS);

const itemsNamed = (prefix: string): MediaItem[] =>
  [...fixture.snapshot.media.values()].filter((item) =>
    item.originalName?.startsWith(prefix)
  );

const linksOf = (item: MediaItem): readonly MediaLink[] =>
  fixture.snapshot.mediaLinksByMedia.get(item.id) ?? [];

const bytesOf = async (item: MediaItem): Promise<Uint8Array> => {
  const bytes = await fixture.files.get({
    extension: item.fileExtension,
    sha256: item.sha256,
  });
  if (!bytes) {
    throw new Error(`No file for media item ${item.id}`);
  }
  return bytes;
};

const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];

interface PngChunk {
  type: string;
  data: Uint8Array;
}

/** Walks the chunks of a PNG and checks every CRC. */
const readPng = (bytes: Uint8Array): PngChunk[] => {
  expect([...bytes.subarray(0, 8)]).toEqual(PNG_SIGNATURE);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunks: PngChunk[] = [];
  let offset = 8;
  while (offset < bytes.length) {
    const length = view.getUint32(offset);
    const body = bytes.subarray(offset + 4, offset + 8 + length);
    expect(view.getUint32(offset + 8 + length)).toBe(crc32(body));
    expect(Bun.hash.crc32(body)).toBe(crc32(body));
    chunks.push({
      data: body.subarray(4),
      type: new TextDecoder().decode(body.subarray(0, 4)),
    });
    offset += 12 + length;
  }
  return chunks;
};

describe("generated media of the large demo", () => {
  test("are created together with the tree at a bounded extra cost", () => {
    // The faster of two runs, so a cold start or a pause does not count.
    const milliseconds = Math.min(
      fixture.milliseconds,
      fixture.again.milliseconds
    );
    expect(milliseconds).toBeLessThan(
      fixture.treeMilliseconds * MEDIA_COST_FACTOR
    );
    expect(fixture.mediaCount).toBe(fixture.snapshot.media.size);
    expect(fixture.mediaCount).toBeGreaterThanOrEqual(1500);
  });

  test("report progress from 0 to 1 through the phases", () => {
    const fractions = fixture.progress.map((entry) => entry.fraction);
    expect(fractions[0]).toBe(0);
    expect(fractions.at(-1)).toBe(1);
    expect(fractions.toSorted((a, b) => a - b)).toEqual(fractions);
    expect([...new Set(fixture.progress.map((entry) => entry.phase))]).toEqual([
      "generate",
      "media",
      "write",
      "done",
    ]);
  });

  test("are deterministic", async () => {
    const { again } = fixture;
    expect(again.hash).toBe(fixture.hash);
    const files = await fixture.files.list();
    expect(await again.files.list()).toHaveLength(files.length);
  });

  test("are not created without a media store", async () => {
    const store = await openTestStore();
    const result = await createLargeDemoTree(store, { persons: 300 });
    expect(result.mediaCount).toBe(0);
    const snapshot = await store.snapshot();
    expect(snapshot.media.size).toBe(0);
  });

  test("have every file in the store under its SHA-256", async () => {
    const refs = await fixture.files.list();
    const stored = new Set(refs.map((ref) => mediaPath(ref)));
    let total = 0;
    for (const item of fixture.snapshot.media.values()) {
      const bytes = await bytesOf(item);
      expect(await sha256Hex(bytes)).toBe(item.sha256);
      expect(bytes.byteLength).toBe(item.byteSize);
      expect(
        stored.has(
          mediaPath({ extension: item.fileExtension, sha256: item.sha256 })
        )
      ).toBe(true);
      total += bytes.byteLength;
    }
    expect(stored.size).toBe(fixture.snapshot.media.size);
    expect(total).toBeLessThan(12 * 1024 * 1024);
  });

  test("cover SVG, PNG and PDF with embedded previews", () => {
    const byExtension = new Map<string, MediaItem[]>();
    for (const item of fixture.snapshot.media.values()) {
      const list = byExtension.get(item.fileExtension) ?? [];
      list.push(item);
      byExtension.set(item.fileExtension, list);
      expect(item.thumbnailDataUrl?.startsWith("data:image/")).toBe(true);
      expect(item.width).toBeGreaterThan(0);
      expect(item.height).toBeGreaterThan(0);
      expect(item.title).toBeTruthy();
    }
    expect([...byExtension.keys()].toSorted()).toEqual(["pdf", "png", "svg"]);
    expect(byExtension.get("png")?.length).toBeGreaterThan(20);
    expect(byExtension.get("pdf")?.length).toBeGreaterThan(5);
    for (const item of byExtension.get("svg") ?? []) {
      expect(item.mimeType).toBe("image/svg+xml");
      expect(item.byteSize).toBeLessThan(4608);
      expect(
        item.thumbnailDataUrl?.startsWith("data:image/svg+xml;base64,")
      ).toBe(true);
    }
    for (const item of byExtension.get("png") ?? []) {
      expect(item.mimeType).toBe("image/png");
      expect(item.byteSize).toBeLessThan(30_000);
      expect(item.thumbnailDataUrl?.startsWith("data:image/png;base64,")).toBe(
        true
      );
    }
  });

  test("write structurally valid PNG files", async () => {
    for (const item of itemsNamed("register-card-")) {
      const chunks = readPng(await bytesOf(item));
      expect(chunks.map((chunk) => chunk.type)).toEqual([
        "IHDR",
        "PLTE",
        "IDAT",
        "IEND",
      ]);
      const [header, , data] = chunks;
      const view = new DataView(
        header?.data.buffer ?? new ArrayBuffer(8),
        header?.data.byteOffset
      );
      expect(view.getUint32(0)).toBe(item.width ?? 0);
      expect(view.getUint32(4)).toBe(item.height ?? 0);
      const raw = unzlibSync(data?.data ?? new Uint8Array(0));
      expect(raw.length).toBe(((item.width ?? 0) + 1) * (item.height ?? 0));
    }
  });

  test("write PDF files with header, cross references and trailer", async () => {
    const decoder = new TextDecoder("latin1");
    for (const item of itemsNamed("register-transcript-")) {
      const text = decoder.decode(await bytesOf(item));
      expect(text.startsWith("%PDF-")).toBe(true);
      expect(text.trimEnd().endsWith("%%EOF")).toBe(true);
      const xref = Number(
        /startxref\n(?<offset>\d+)/u.exec(text)?.groups?.offset
      );
      expect(text.slice(xref, xref + 4)).toBe("xref");
      expect(item.mimeType).toBe("application/pdf");
    }
  });

  test("give portraits to the showcase and to 40 % of the others", () => {
    const { build, snapshot } = fixture;
    let others = 0;
    let withPortrait = 0;
    for (const [id, person] of snapshot.persons) {
      const info = build.catalog.persons.get(id);
      const media = snapshot.media.get(person.primaryMediaId ?? "");
      if (person.primaryMediaId !== null) {
        expect(media?.originalName?.startsWith("portrait-")).toBe(true);
        expect(
          (snapshot.mediaLinksByTarget.get(`person:${id}`) ?? []).some(
            (link) => link.mediaId === person.primaryMediaId
          )
        ).toBe(true);
      }
      if (info?.showcase) {
        const expected = info.label !== "" && info.birth !== null;
        expect(media !== undefined).toBe(expected);
      } else {
        others += 1;
        withPortrait += media ? 1 : 0;
      }
    }
    expect(withPortrait / others).toBeGreaterThan(0.4);
    const styles = new Set(
      itemsNamed("portrait-").map((item) => item.description)
    );
    expect(styles.size).toBe(4);
  });

  test("link wedding and group photos with face regions", () => {
    const { snapshot } = fixture;
    const weddings = itemsNamed("wedding-");
    expect(weddings.length).toBeGreaterThan(60);
    for (const item of weddings) {
      const links = linksOf(item);
      const persons = links.filter((link) => link.targetKind === "person");
      expect(persons).toHaveLength(2);
      expect(links.some((link) => link.targetKind === "family")).toBe(true);
      const event = links.find((link) => link.targetKind === "event");
      expect(snapshot.events.get(event?.targetId ?? "")?.type).toBe("marriage");
    }
    const groups = itemsNamed("family-");
    expect(groups.length).toBeGreaterThan(20);
    for (const item of [...weddings, ...groups]) {
      const regions = linksOf(item).filter(
        (link) => link.targetKind === "person"
      );
      expect(regions.length).toBeGreaterThanOrEqual(2);
      for (const link of regions) {
        const rect = link.cropRect;
        expect(rect).not.toBeNull();
        for (const value of Object.values(rect ?? {})) {
          expect(value).toBeGreaterThanOrEqual(0);
          expect(value).toBeLessThanOrEqual(1);
        }
        expect((rect?.x ?? 0) + (rect?.width ?? 0)).toBeLessThanOrEqual(1);
        expect((rect?.y ?? 0) + (rect?.height ?? 0)).toBeLessThanOrEqual(1);
        expect(rect?.width).toBeGreaterThan(0.05);
        expect(rect?.height).toBeGreaterThan(0.1);
      }
      expect(
        new Set(
          regions.map((link) => `${link.cropRect?.x}:${link.cropRect?.y}`)
        ).size
      ).toBe(regions.length);
    }
  });

  test("link places and gravestones", () => {
    const { snapshot } = fixture;
    const places = itemsNamed("place-");
    expect(places.length).toBeGreaterThan(30);
    for (const item of places) {
      const [link] = linksOf(item);
      expect(snapshot.places.has(link?.targetId ?? "")).toBe(true);
    }
    const stones = itemsNamed("gravestone-");
    expect(stones.length).toBeGreaterThan(50);
    for (const item of stones) {
      const types = linksOf(item)
        .filter((link) => link.targetKind === "event")
        .map((link) => snapshot.events.get(link.targetId)?.type);
      expect(types).toContain("death");
      expect(types.every((type) => type === "death" || type === "burial")).toBe(
        true
      );
    }
  });

  test("link documents to citation, event and source", async () => {
    const { snapshot } = fixture;
    const documents = [
      ...itemsNamed("register-"),
      ...itemsNamed("certificate-"),
    ];
    expect(documents.length).toBeGreaterThan(300);
    const statuses = new Set<string>();
    for (const item of documents) {
      const links = linksOf(item);
      const citation = links.find((link) => link.targetKind === "citation");
      const source = links.find((link) => link.targetKind === "source");
      const row = snapshot.citations.get(citation?.targetId ?? "");
      expect(row?.sourceId).toBe(source?.targetId ?? "");
      expect(links.some((link) => link.targetKind === "event")).toBe(true);
      expect(item.transcription).toBe(row?.transcription ?? null);
      expect(item.transcription).toBeTruthy();
      statuses.add(item.transcriptionStatus);
    }
    expect([...statuses].toSorted()).toEqual([
      "ai_draft",
      "manual",
      "verified",
    ]);
    const [facsimile] = itemsNamed("register-kirchenbuch");
    const svg = new TextDecoder().decode(
      facsimile ? await bytesOf(facsimile) : new Uint8Array(0)
    );
    const [firstWord = ""] = (facsimile?.transcription ?? "").split(" ");
    expect(svg).toContain(firstWord);
    expect(svg).toContain('font-family="cursive"');
    expect(itemsNamed("passenger-list-").length).toBeGreaterThan(10);
    expect(itemsNamed("letter-").length).toBeGreaterThan(2);
  });
});

describe("media building blocks", () => {
  test("PNG encoder writes what the canvas holds", () => {
    const canvas = createCanvas(40, 12, 0);
    drawText(canvas, toCardText("Äß 1"), { x: 1, y: 1 }, 1, 1);
    const chunks = readPng(
      encodePng(canvas, [
        [255, 255, 255],
        [0, 0, 0],
      ])
    );
    const raw = unzlibSync(chunks.at(2)?.data ?? new Uint8Array(0));
    expect(raw.length).toBe(41 * 12);
    expect(raw.includes(1)).toBe(true);
    expect(toCardText("Äß 1")).toBe("AESS 1");
  });

  test("PDF writer escapes text and counts the stream length", () => {
    const text = new TextDecoder("latin1").decode(
      createPdf("Taufe (1758)", ["Müller \\ Söhnlein", "„Zeile“ – zwei"])
    );
    expect(text).toContain(String.raw`(Taufe \(1758\)) Tj`);
    expect(text).toContain("Müller \\\\ Söhnlein");
    const length = Number(
      /\/Length (?<length>\d+)/u.exec(text)?.groups?.length
    );
    const stream = /stream\n(?<body>[\s\S]*)\nendstream/u.exec(text)?.groups
      ?.body;
    expect(stream?.length).toBe(length);
  });
});

describe("media of the small demo", () => {
  test("has portraits, photos and facsimiles", async () => {
    const store = await openTestStore();
    const files = createMemoryMediaStore();
    const result = await createDemoTree(store, { files });
    const snapshot = await store.snapshot();
    expect(result.mediaCount).toBeGreaterThanOrEqual(60);
    expect(snapshot.media.size).toBe(result.mediaCount);
    expect(await files.list()).toHaveLength(result.mediaCount);
    const names = [...snapshot.media.values()].map(
      (item) => item.originalName ?? ""
    );
    for (const prefix of [
      "portrait-",
      "wedding-",
      "family-",
      "place-",
      "gravestone-",
      "register-",
      "register-card-",
      "register-transcript-",
      "certificate-",
      "passenger-list-",
    ]) {
      expect(names.some((name) => name.startsWith(prefix))).toBe(true);
    }
    const portraits = [...snapshot.persons.values()].filter(
      (person) => person.primaryMediaId !== null
    );
    expect(portraits.length).toBeGreaterThan(snapshot.persons.size * 0.8);
    for (const citation of snapshot.citations.values()) {
      expect(
        snapshot.mediaLinksByTarget.get(`citation:${citation.id}`)?.length
      ).toBeGreaterThan(0);
    }
  });

  test("uses the platform's thumbnails for raster files only", async () => {
    const seen: string[] = [];
    const derivatives: MediaDerivativeAdapter = {
      thumbnail: async (_bytes, mimeType) => {
        seen.push(mimeType);
        await Promise.resolve();
        return mimeType === "image/png"
          ? { dataUrl: "data:image/webp;base64,AAAA", height: 300, width: 520 }
          : null;
      },
    };
    const store = await openTestStore();
    await createDemoTree(store, {
      derivatives,
      files: createMemoryMediaStore(),
    });
    const snapshot = await store.snapshot();
    const items = [...snapshot.media.values()];
    expect([...new Set(seen)].toSorted()).toEqual([
      "application/pdf",
      "image/png",
    ]);
    for (const item of items) {
      const expected =
        item.fileExtension === "png"
          ? "data:image/webp;base64,AAAA"
          : "data:image/svg+xml;base64,";
      expect(item.thumbnailDataUrl?.startsWith(expected)).toBe(true);
    }
  });
});
