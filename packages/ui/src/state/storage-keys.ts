import { createLocalStorage, createSessionStorage } from "@ui-sdk/core";
import { LOCALES } from "@urahn/core";

/*
 * Every key Urahn keeps in the browser's storage on this device (E8).
 *
 * Urahn was called "tilia" before, and its persisted names keep that word
 * for good: a renamed key is a setting the user loses. New keys start with
 * `tilia.` like the old ones. Three keys were written as `urahn.*` before
 * this rule; they keep their names for the same reason.
 *
 * Other names that stay as they are, outside this file: the table
 * `tilia_migrations`, the folder id `tilia-project` and the OPFS names
 * (`tilia-sahpool`, `tilia-sqlite-pool`) of the web app.
 */
export const STORAGE_KEYS = {
  /** The empty project the app made by itself. */
  blankProject: "tilia.blankProject",
  /** What scrolling does on a tree's canvas. */
  canvasScroll: "tilia.canvas-scroll",
  /** `urahn.*` from before the rule: kept so the setting survives. */
  characterKeys: "urahn.character-keys",
  /** Set by the e2e hook once its fixture is imported (`apps/web`). */
  e2eSeeded: "tilia.e2e.seeded",
  /** `urahn.*` from before the rule: kept so the setting survives. */
  errorReports: "urahn.error-reports",
  /** The switches of the family graph. */
  graphSettings: "tilia.graph.settings",
  lastProject: "tilia.lastProject",
  /** The names of the files the web app has written on this computer. */
  fileNames: "tilia.file-names",
  /** The lens somebody looked at the family through last. */
  lens: "tilia.lens",
  /** `urahn.*` from before the rule: kept so the setting survives. */
  lifeCard: "urahn.life-card",
  locale: "tilia.locale",
  maps: "tilia.maps",
  /** Names as entered, or in Latin letters where they have such a form. */
  nameScript: "tilia.name-script",
  /** Whether the names stand beside the pictures of the family. */
  names: "tilia.names",
  /** What a person's colour says: their sex, or their surname. */
  personTint: "tilia.person-tint",
  /** Posters are shown framed on a wall while their format is chosen. */
  posterWall: "tilia.poster-wall",
  /** The project list of the web app (`apps/web/src/platform/registry.ts`). */
  projects: "tilia.projects.v1",
  /** Check options and the ignored issues of every project. */
  sanity: "tilia.sanity",
  /** Width of the sidebar (`autoSaveId` in `shell/project-shell.tsx`). */
  sidebar: "tilia.sidebar",
  theme: "tilia.theme",
  welcome: "tilia.welcome",
} as const;

/** Keys in `sessionStorage`, gone with the tab. */
export const SESSION_KEYS = {
  /** How far forward the tab's history reaches (`state/router.ts`). */
  historyTop: "tilia.historyTop",
  /** The version that last loaded itself anew for a missing part (`apps/web`). */
  reloadForUpdate: "tilia.reloadForUpdate",
  /**
   * Set while the web app loads anew because its own files failed to load
   * (`apps/web/index.html`); the app removes it once it runs.
   */
  startAfresh: "tilia.startAfresh",
} as const;

/** A value kept for this tab; empty where the browser blocks storage. */
export const sessionValue = (key: keyof typeof SESSION_KEYS) =>
  createSessionStorage(SESSION_KEYS[key]);

/** The switch of a preview feature (`state/preview-features.ts`). */
export const previewFeatureKey = (feature: string): string =>
  `tilia.preview.${feature}`;

/**
 * What this device keeps for one project, under `<prefix><project id>`.
 * A project that is deleted takes all of it along (`forgetProjectKeys`).
 */
const PROJECT_KEY_PREFIXES = {
  /** When the project was last saved as a project file. */
  backup: "tilia.backup.",
  /** Kept designs with changes that are not in them yet. */
  designs: "tilia.designs.",
  /** When this device first saw the project. */
  backupSince: "tilia.backup-since.",
  /** A linked file that is behind what is stored. */
  fileBehind: "tilia.file-behind.",
  /** "Erste Schritte" hidden on the overview. */
  firstSteps: "tilia.firstSteps.",
  /** The filters of the registers. */
  filters: "tilia.filters.",
  /** The project's name as it was last seen, for lists of projects. */
  name: "tilia.name.",
  /** Persons recently chosen in a picker. */
  picked: "tilia.picked.",
  /** Posters as they were left: whom they leave out, title, paper. */
  posters: "tilia.posters.",
  /** Records visited, newest first. */
  recent: "tilia.recent.",
  /** The tree the project holds (`tree_meta.tree_id`), to know its files. */
  tree: "tilia.tree.",
} as const;

export type ProjectKeyKind = keyof typeof PROJECT_KEY_PREFIXES;

export const projectKey = (kind: ProjectKeyKind, projectId: string): string =>
  `${PROJECT_KEY_PREFIXES[kind]}${projectId}`;

/** The overview's figures as last seen, per project and language. */
export const figuresKey = (projectId: string, locale: string): string =>
  `tilia.figures.${projectId}.${locale}`;

/** Every key this device may keep for a project. */
export const projectKeys = (projectId: string): string[] => [
  ...Object.values(PROJECT_KEY_PREFIXES).map(
    (prefix) => `${prefix}${projectId}`
  ),
  ...LOCALES.map((locale) => figuresKey(projectId, locale)),
];

/**
 * Removes what this device kept for a project. The ignored issues live
 * inside `STORAGE_KEYS.sanity` and are forgotten by the sanity store.
 */
export const forgetProjectKeys = (
  projectId: string,
  remove: (key: string) => void = (key) => {
    createLocalStorage(key).remove();
  }
): void => {
  for (const key of projectKeys(projectId)) {
    remove(key);
  }
};
