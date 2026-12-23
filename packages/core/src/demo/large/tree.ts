import { META_KEYS } from "../../store/meta-keys";
import type { TreeStore } from "../../store/store";
import { DemoBuilder } from "../kit/builder";
import { createIdFactory, DEMO_BASE_MS } from "../kit/ids";
import { createRng } from "../kit/prng";
import { planMedia } from "../media/plan";
import type { MediaShares, PlacePicture } from "../media/plan";
import type { SceneKind } from "../media/scenery";
import { storeMedia } from "../media/store";
import type { MediaDraft } from "../media/types";
import { createCatalog } from "../model";
import type { DemoCatalog } from "../model";
import type { DemoOptions, DemoResult, PortraitAsset } from "../options";
import { citeRecords } from "../sources";
import type { CitedRecord } from "../sources";
import { emitMass } from "./emit";
import {
  PLACE_TYPES_BY_KEY,
  placeIdOf,
  placeLabelOf,
  seedPlaces,
} from "./places";
import type { PlaceIds } from "./places";
import { sprinkleResearch } from "./research";
import { buildShowcase, HOME_PERSON_KEY, SHOWCASE } from "./showcase";
import type { ShowcaseIndex } from "./showcase";
import { simulate } from "./simulate";
import type { SimResult } from "./simulate";
import { VILLAGES } from "./villages";
import { weave } from "./weave";

export const LARGE_DEMO_PROJECT_NAME = "Großfamilie Hartmann–Keller (Demo)";

export const LARGE_DEMO_DEFAULT_PERSONS = 3000;
export const LARGE_DEMO_DEFAULT_SEED = 1652;

/** Showcase ids never depend on the seed or the requested size. */
const SHOWCASE_ID_SEED = 7;
/** The mass gets its ids from a later stretch of the timestamp range. */
const MASS_ID_OFFSET_MS = 600_000;
const JDN_1900 = 2_415_021;

const MEDIA_PROGRESS = { from: 0.25, to: 0.8 } as const;

export interface LargeDemoOptions extends DemoOptions {
  /** Persons in the tree, showcase included. Default about 3000. */
  persons?: number;
  seed?: number;
}

export interface LargeDemoBuild {
  builder: DemoBuilder;
  catalog: DemoCatalog;
  places: PlaceIds;
  showcase: ShowcaseIndex;
  sim: SimResult;
  cited: CitedRecord[];
  homePersonId: string;
  /** Showcase persons that were born into a family of the mass. */
  woven: number;
}

/** Generates the whole tree in memory; nothing is written yet. */
export const buildLargeDemo = (
  options: Pick<LargeDemoOptions, "persons" | "seed"> = {}
): LargeDemoBuild => {
  const seed = options.seed ?? LARGE_DEMO_DEFAULT_SEED;
  const builder = new DemoBuilder(createIdFactory(SHOWCASE_ID_SEED));
  const places = seedPlaces(builder);
  const catalog = createCatalog();
  const showcase = buildShowcase(builder, places, catalog, SHOWCASE);
  const showcasePersons = new Set(catalog.persons.keys());
  builder.useIds(createIdFactory(seed, DEMO_BASE_MS + MASS_ID_OFFSET_MS));
  const rng = createRng(seed);
  const total = options.persons ?? LARGE_DEMO_DEFAULT_PERSONS;
  const sim = simulate({
    hooks: showcase.hooks,
    newId: () => builder.newId(),
    rng: rng.fork("simulate"),
    seeds: showcase.seeds,
    target: Math.max(0, total - showcasePersons.size),
  });
  const woven = weave(sim, catalog);
  emitMass(
    { builder, catalog, places, rng: rng.fork("emit"), sim },
    showcase.seeds
  );
  const cited = citeRecords(
    { builder, catalog, rng: rng.fork("sources") },
    (record) =>
      record.jdn < JDN_1900 &&
      showcasePersons.has(record.personIds[0] ?? "") &&
      (record.kind === "birth" || record.kind === "marriage")
  );
  sprinkleResearch(builder, rng.fork("research"), sim);
  const homePersonId = showcase.persons.get(HOME_PERSON_KEY);
  if (homePersonId === undefined) {
    throw new Error("The showcase has no home person");
  }
  return {
    builder,
    catalog,
    cited,
    homePersonId,
    places,
    showcase,
    sim,
    woven,
  };
};

const SHARES: MediaShares = {
  document: 0.7,
  gravestone: 0.05,
  group: 0.1,
  portrait: 0.56,
  showcaseGravestone: 0.35,
  wedding: 0.3,
};

const CHURCHES = new Set(VILLAGES.map((village) => village.church));
const PICTURED_TYPES = new Set(["building", "village", "city", "district"]);

const sceneOf = (key: string): SceneKind => {
  if (CHURCHES.has(key)) {
    return "church";
  }
  const type = PLACE_TYPES_BY_KEY.get(key);
  if (type === "building") {
    return "house";
  }
  return type === "village" ? "village" : "town";
};

const picturedPlaces = (places: PlaceIds): PlacePicture[] => {
  const result: PlacePicture[] = [];
  for (const [key, type] of PLACE_TYPES_BY_KEY) {
    if (PICTURED_TYPES.has(type)) {
      result.push({
        id: placeIdOf(places, key),
        label: placeLabelOf(key),
        scene: sceneOf(key),
      });
    }
  }
  return result;
};

/** The media drafts of a generated tree (pure; nothing is stored yet). */
export const planLargeMedia = (
  build: LargeDemoBuild,
  seed: number = LARGE_DEMO_DEFAULT_SEED,
  portraits?: readonly PortraitAsset[]
): MediaDraft[] =>
  planMedia({
    catalog: build.catalog,
    cited: build.cited,
    places: picturedPlaces(build.places),
    portraits,
    rng: createRng(seed).fork("media"),
    shares: SHARES,
  });

/**
 * Fills an (empty) tree with the large demo family: about 3000 persons in
 * twelve generations, with every showcase case of `docs/DEMO_FAMILIES.md`.
 */
export const createLargeDemoTree = async (
  store: TreeStore,
  options: LargeDemoOptions = {}
): Promise<DemoResult> => {
  options.onProgress?.(0, "generate");
  const build = buildLargeDemo(options);
  const { builder, homePersonId } = build;
  if (options.files) {
    options.onProgress?.(MEDIA_PROGRESS.from, "media");
    await storeMedia(
      builder,
      planLargeMedia(build, options.seed, options.portraits?.list),
      options,
      (fraction) => {
        options.onProgress?.(
          MEDIA_PROGRESS.from +
            fraction * (MEDIA_PROGRESS.to - MEDIA_PROGRESS.from),
          "media"
        );
      }
    );
  }
  options.onProgress?.(MEDIA_PROGRESS.to, "write");
  await store.write(
    (tx) => {
      builder.flush(tx);
      tx.setMeta(META_KEYS.homePersonId, homePersonId);
      tx.setMeta(META_KEYS.name, LARGE_DEMO_PROJECT_NAME);
    },
    { log: false, reindex: false }
  );
  await store.rebuildSearchIndex();
  options.onProgress?.(1, "done");
  return {
    homePersonId,
    mediaCount: builder.media.length,
    personCount: builder.persons.length,
  };
};
