import { describe, expect, setDefaultTimeout, test } from "bun:test";

import type { TreeSnapshot } from "../../../snapshot";
import {
  createMemoryMediaStore,
  digestTree,
  GENERATION_TIMEOUT_MS,
  openTestStore,
} from "../../__tests__/support";
import { createDemoTree } from "../../demo";
import { yearOfJdn } from "../../kit/dates";
import { createRng } from "../../kit/prng";
import { buildLargeDemo, createLargeDemoTree } from "../../large/tree";
import type { PersonInfo } from "../../model";
import { PORTRAIT_AGE_GROUPS } from "../../options";
import type { PortraitAsset, PortraitProvider } from "../../options";
import { createPortraitPicker, portraitAgeGroupOf } from "../photos";
import type { PortraitChoice } from "../photos";

setDefaultTimeout(GENERATION_TIMEOUT_MS);

const ERAS = [
  [1600, 1839],
  [1840, 1899],
  [1900, 1961],
  [1962, 2100],
] as const;
const PER_BUCKET = 3;
const CREDIT = "Foto: Test (CC0)";
const JPEG_MAGIC = [0xff, 0xd8, 0xff];

/** A pool with three pictures for every sex, age group and era. */
const fakeAssets = (): PortraitAsset[] => {
  const assets: PortraitAsset[] = [];
  for (const sex of ["F", "M"] as const) {
    for (const ageGroup of PORTRAIT_AGE_GROUPS) {
      for (const [fromYear, toYear] of ERAS) {
        for (let index = 0; index < PER_BUCKET; index += 1) {
          assets.push({
            ageGroup,
            credit: CREDIT,
            fromYear,
            height: 256,
            id: `${sex}-${ageGroup}-${fromYear}-${index}.jpg`,
            mimeType: "image/jpeg",
            sex,
            toYear,
            width: 256,
          });
        }
      }
    }
  }
  return assets;
};

interface FakeProvider extends PortraitProvider {
  loads: string[];
}

const fakeProvider = (broken = false): FakeProvider => {
  const loads: string[] = [];
  return {
    list: fakeAssets(),
    load: async (asset) => {
      loads.push(asset.id);
      await Promise.resolve();
      if (broken) {
        throw new Error("offline");
      }
      return new Uint8Array([
        ...JPEG_MAGIC,
        ...new TextEncoder().encode(asset.id),
      ]);
    },
    loads,
  };
};

const person = (overrides: Partial<PersonInfo>): PersonInfo => ({
  birth: null,
  culture: "de",
  death: null,
  given: "Anna",
  home: "oberlinda",
  id: "p1",
  label: "Anna Test",
  living: false,
  sex: "F",
  showcase: false,
  surname: "Test",
  ...overrides,
});

const assetIdOf = (choice: PortraitChoice): string | null =>
  choice.kind === "photo" ? choice.asset.id : null;

describe("portrait picker", () => {
  test("maps ages to the groups of the pool", () => {
    expect(portraitAgeGroupOf(0)).toBe("child");
    expect(portraitAgeGroupOf(13)).toBe("child");
    expect(portraitAgeGroupOf(14)).toBe("adult");
    expect(portraitAgeGroupOf(57)).toBe("adult");
    expect(portraitAgeGroupOf(58)).toBe("senior");
  });

  test("matches sex, age group and era", () => {
    const pick = createPortraitPicker(fakeAssets());
    const choice = pick({
      age: 70,
      person: person({ sex: "M", showcase: true }),
      rng: createRng(1),
      year: 1875,
    });
    expect(assetIdOf(choice)?.startsWith("M-senior-1840-")).toBe(true);
  });

  test("keeps the generated picture when nothing fits", () => {
    const onlyModernWomen = fakeAssets().filter(
      (asset) => asset.sex === "F" && asset.fromYear === 1962
    );
    const pick = createPortraitPicker(onlyModernWomen);
    const sitting = { age: 30, rng: createRng(1), year: 1990 };
    expect(
      pick({ ...sitting, person: person({ sex: "M", showcase: true }) }).kind
    ).toBe("generated");
    expect(
      pick({ ...sitting, person: person({ sex: "X", showcase: true }) }).kind
    ).toBe("generated");
    expect(
      pick({ ...sitting, person: person({ showcase: true }), year: 1800 }).kind
    ).toBe("generated");
    expect(pick({ ...sitting, person: person({ showcase: true }) }).kind).toBe(
      "photo"
    );
  });

  test("gives showcase persons different pictures while the pool lasts", () => {
    const pick = createPortraitPicker(fakeAssets());
    const ids = Array.from({ length: PER_BUCKET * 2 }, (_unused, index) =>
      assetIdOf(
        pick({
          age: 30,
          person: person({ id: `p${index}`, showcase: true }),
          rng: createRng(index),
          year: 1990,
        })
      )
    );
    expect(new Set(ids.slice(0, PER_BUCKET)).size).toBe(PER_BUCKET);
    expect(new Set(ids.slice(PER_BUCKET)).size).toBe(PER_BUCKET);
  });

  test("leaves most of the early mass without a portrait", () => {
    const pick = createPortraitPicker(fakeAssets());
    const shareIn = (year: number): number => {
      let photos = 0;
      for (let index = 0; index < 400; index += 1) {
        const choice = pick({
          age: 30,
          person: person({ id: `p${index}` }),
          rng: createRng(index),
          year,
        });
        photos += choice.kind === "photo" ? 1 : 0;
      }
      return photos / 400;
    };
    expect(shareIn(1750)).toBeLessThan(0.35);
    expect(shareIn(1750)).toBeGreaterThan(0.15);
    expect(shareIn(1860)).toBeLessThan(0.7);
    expect(shareIn(1990)).toBe(1);
  });

  test("does not depend on the order of the list", () => {
    const sittings = Array.from({ length: 40 }, (_unused, index) => ({
      age: 20 + index,
      person: person({ id: `p${index}`, showcase: index % 2 === 0 }),
      rng: createRng(index),
      year: 1880 + index * 3,
    }));
    const forward = createPortraitPicker(fakeAssets());
    const backward = createPortraitPicker(fakeAssets().toReversed());
    expect(sittings.map((sitting) => assetIdOf(forward(sitting)))).toEqual(
      sittings.map((sitting) => assetIdOf(backward(sitting)))
    );
  });
});

const generateSmall = async (provider?: PortraitProvider) => {
  const store = await openTestStore();
  const files = createMemoryMediaStore();
  await createDemoTree(store, { files, portraits: provider });
  const { hash } = await digestTree(store);
  return { files, hash, snapshot: await store.snapshot() };
};

const photoOf = (snapshot: TreeSnapshot, personId: string) => {
  const media = snapshot.media.get(
    snapshot.persons.get(personId)?.primaryMediaId ?? ""
  );
  return media?.mimeType === "image/jpeg" ? media : null;
};

describe("small demo with a portrait provider", () => {
  test("gives everyone a real picture through the media store", async () => {
    const provider = fakeProvider();
    const { files, snapshot } = await generateSmall(provider);
    const photos = [...snapshot.persons.keys()]
      .map((id) => photoOf(snapshot, id))
      .filter((media) => media !== null);
    expect(photos.length).toBeGreaterThan(snapshot.persons.size * 0.8);
    for (const media of photos) {
      expect(media.fileExtension).toBe("jpg");
      expect(media.originalName).toMatch(/^portrait-.*\.jpg$/u);
      expect(media.description).toBe(`Porträt, Beispielbild. ${CREDIT}`);
      expect(
        media.thumbnailDataUrl?.startsWith("data:image/jpeg;base64,")
      ).toBe(true);
      expect(media.width).toBe(256);
      const bytes = await files.get({
        extension: "jpg",
        sha256: media.sha256,
      });
      expect(bytes?.subarray(0, 3)).toEqual(new Uint8Array(JPEG_MAGIC));
    }
    // Every asset is fetched once, however many persons share it.
    expect(new Set(provider.loads).size).toBe(provider.loads.length);
    // One media item per person, also where two persons share a file.
    expect(new Set(photos.map((media) => media.id)).size).toBe(photos.length);
  });

  test("uses the platform's thumbnails for the pictures", async () => {
    const store = await openTestStore();
    await createDemoTree(store, {
      derivatives: {
        thumbnail: async (_bytes, mimeType) => {
          await Promise.resolve();
          return mimeType === "image/jpeg"
            ? {
                dataUrl: "data:image/webp;base64,AAAA",
                height: 200,
                width: 180,
              }
            : null;
        },
      },
      files: createMemoryMediaStore(),
      portraits: fakeProvider(),
    });
    const snapshot = await store.snapshot();
    const photos = [...snapshot.media.values()].filter(
      (item) => item.mimeType === "image/jpeg"
    );
    expect(photos.length).toBeGreaterThan(0);
    for (const item of photos) {
      expect(item.thumbnailDataUrl).toBe("data:image/webp;base64,AAAA");
      expect(item.width).toBe(180);
      expect(item.height).toBe(200);
    }
  });

  test("is deterministic", async () => {
    const first = await generateSmall(fakeProvider());
    const second = await generateSmall(fakeProvider());
    expect(second.hash).toBe(first.hash);
  });

  test("falls back to the generated portraits when loading fails", async () => {
    const plain = await generateSmall();
    const broken = await generateSmall(fakeProvider(true));
    expect(broken.hash).toBe(plain.hash);
    const withPhotos = await generateSmall(fakeProvider());
    expect(withPhotos.hash).not.toBe(plain.hash);
  });
});

const LARGE_PERSONS = 900;

const generateLarge = async (provider: PortraitProvider) => {
  const store = await openTestStore();
  await createLargeDemoTree(store, {
    files: createMemoryMediaStore(),
    persons: LARGE_PERSONS,
    portraits: provider,
  });
  const { hash } = await digestTree(store);
  return { hash, snapshot: await store.snapshot() };
};

describe("large demo with a portrait provider", () => {
  test("is deterministic and thins out the early portraits", async () => {
    const { catalog } = buildLargeDemo({ persons: LARGE_PERSONS });
    const first = await generateLarge(fakeProvider());
    const second = await generateLarge(fakeProvider());
    expect(second.hash).toBe(first.hash);

    const { snapshot } = first;
    const counts = {
      early: { all: 0, photo: 0 },
      late: { all: 0, photo: 0 },
    };
    for (const info of catalog.persons.values()) {
      const media = snapshot.media.get(
        snapshot.persons.get(info.id)?.primaryMediaId ?? ""
      );
      if (info.showcase) {
        // The showcase keeps a portrait for everyone with a dated birth.
        expect(media !== undefined).toBe(
          info.label !== "" && info.birth !== null
        );
      } else if (info.birth !== null && info.sex !== "U") {
        const bucket =
          yearOfJdn(info.birth) < 1780 ? counts.early : counts.late;
        bucket.all += 1;
        bucket.photo += media ? 1 : 0;
      }
    }
    const early = counts.early.photo / counts.early.all;
    const late = counts.late.photo / counts.late.all;
    expect(early).toBeLessThan(0.25);
    expect(early).toBeGreaterThan(0.03);
    expect(late).toBeGreaterThan(early * 1.5);
    expect(late).toBeLessThan(0.6);
  });

  test("gives the showcase a varied set of pictures", async () => {
    const { snapshot } = await generateLarge(fakeProvider());
    const { catalog } = buildLargeDemo({ persons: LARGE_PERSONS });
    const uses = new Map<string, number>();
    for (const info of catalog.persons.values()) {
      const media = info.showcase ? photoOf(snapshot, info.id) : null;
      if (media) {
        uses.set(media.sha256, (uses.get(media.sha256) ?? 0) + 1);
      }
    }
    const counts = [...uses.values()];
    expect(counts.length).toBeGreaterThan(30);
    // Least-used-first keeps the reuse flat within each bucket.
    expect(Math.max(...counts)).toBeLessThan(40);
  });
});
