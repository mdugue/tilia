// The demo families as ready-made databases. Each is generated once per
// test process with the real core (bun:sqlite), packed as a `.urahn`
// archive for the browser, and kept as a snapshot so tests can look records
// up by what they are called instead of copying ids or inventing data.
import {
  createDemoTree,
  createLargeDemoTree,
  DEMO_PROJECT_NAME,
  displayName,
  exportUrahnArchive,
  LARGE_DEMO_PROJECT_NAME,
  openTreeStore,
} from "@urahn/core";
import type { TreeSnapshot, TreeStore } from "@urahn/core";
import {
  createBunSqliteTestAdapter,
  createMemoryMediaStore,
} from "@urahn/core/testing";

/**
 * - `lindner`: the small demo family without files; the default.
 * - `lindner-media`: the same with its generated pictures and documents.
 * - `hartmann`: the large demo (about 3,000 persons) without files.
 * - `empty`: a project with nothing in it.
 */
export type FixtureName = "lindner" | "lindner-media" | "hartmann" | "empty";

/** Persons of the small demo family. */
export const DEMO_PERSONS = 48;
/** Files of the small demo family (`lindner-media`). */
export const DEMO_MEDIA = 103;

interface Fixture {
  /** The `.urahn` archive the browser imports. */
  archive: Uint8Array<ArrayBuffer>;
  /** The tree as the generator left it, before any test touched it. */
  snapshot: TreeSnapshot;
}

type Files = ReturnType<typeof createMemoryMediaStore>;

interface Recipe {
  projectName: string;
  fill?: (store: TreeStore, files: Files) => Promise<unknown>;
}

const EMPTY_PROJECT_NAME = "Leeres Projekt";
// The archive carries its export time; a fixed one keeps the bytes stable.
const FIXED_EXPORT_TIME = new Date("2024-01-01T00:00:00Z");

const RECIPES: Record<FixtureName, Recipe> = {
  empty: { projectName: EMPTY_PROJECT_NAME },
  hartmann: {
    fill: async (store) => await createLargeDemoTree(store, {}),
    projectName: LARGE_DEMO_PROJECT_NAME,
  },
  lindner: {
    fill: async (store) => await createDemoTree(store, {}),
    projectName: DEMO_PROJECT_NAME,
  },
  "lindner-media": {
    fill: async (store, files) => await createDemoTree(store, { files }),
    projectName: DEMO_PROJECT_NAME,
  },
};

export const isFixtureName = (value: string): value is FixtureName =>
  Object.hasOwn(RECIPES, value);

const build = async (name: FixtureName): Promise<Fixture> => {
  const recipe = RECIPES[name];
  const db = createBunSqliteTestAdapter();
  const media = createMemoryMediaStore();
  const store = await openTreeStore(db, { name: recipe.projectName });
  await recipe.fill?.(store, media);
  const snapshot = await store.snapshot();
  const archive = await exportUrahnArchive({
    db,
    media,
    name: recipe.projectName,
    now: () => FIXED_EXPORT_TIME,
  });
  await db.close();
  return { archive: new Uint8Array(archive), snapshot };
};

const cache = new Map<FixtureName, Promise<Fixture>>();

/** Builds a fixture on first use; every later caller shares the result. */
export const loadFixture = async (name: FixtureName): Promise<Fixture> => {
  let pending = cache.get(name);
  if (!pending) {
    pending = build(name);
    cache.set(name, pending);
  }
  return await pending;
};

const only = <T>(matches: T[], kind: string, label: string): T => {
  const [first, ...rest] = matches;
  if (first === undefined || rest.length > 0) {
    throw new Error(
      `Expected exactly one ${kind} called "${label}" in the fixture, found ${matches.length}.`
    );
  }
  return first;
};

/** Looks records up by the name a reader of the demo family knows. */
export interface FixtureIndex {
  snapshot: TreeSnapshot;
  /** The full display name of a person, as the app shows it. */
  personName: (id: string) => string;
  /** Id of the person with this full display name, e.g. "Anna Lindner". */
  personId: (fullName: string) => string;
  placeId: (name: string) => string;
  sourceId: (title: string) => string;
  /** Id of the family of two partners, given by their full names. */
  familyId: (partner: string, otherPartner: string) => string;
  /** Id of the media item with this title (demo fixtures with media only). */
  mediaId: (title: string) => string;
}

export const indexFixture = (snapshot: TreeSnapshot): FixtureIndex => {
  const personId = (fullName: string): string =>
    only(
      [...snapshot.persons.keys()].filter(
        (id) => displayName(snapshot, id) === fullName
      ),
      "person",
      fullName
    );
  return {
    familyId: (partner, otherPartner) => {
      const wanted = new Set([personId(partner), personId(otherPartner)]);
      return only(
        [...snapshot.partnersByFamily]
          .filter(
            ([, partners]) =>
              partners.length === wanted.size &&
              partners.every(
                (entry) => entry.personId && wanted.has(entry.personId)
              )
          )
          .map(([id]) => id),
        "family",
        `${partner} + ${otherPartner}`
      );
    },
    mediaId: (title) =>
      only(
        [...snapshot.media.values()].filter((item) => item.title === title),
        "media item",
        title
      ).id,
    personId,
    personName: (id) => displayName(snapshot, id),
    placeId: (name) =>
      only(
        [...snapshot.places.values()].filter((place) => place.name === name),
        "place",
        name
      ).id,
    snapshot,
    sourceId: (title) =>
      only(
        [...snapshot.sources.values()].filter(
          (source) => source.title === title
        ),
        "source",
        title
      ).id,
  };
};
