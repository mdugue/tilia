/**
 * The story of a version: what a user should know about it, told the way
 * a person would tell it. The changelog stays the complete record; a story
 * picks one to three highlights, says what they are good for, and gathers
 * the rest by the part of Urahn it touches. One story feeds the page "Neu
 * in Urahn", the notes of the release and later the posts that announce
 * it, so it is written in every language of the app.
 *
 * A story is drafted when a release pull request is open, in a pull request
 * of its own (`docs: release story <version>`), read and merged before the
 * release (`docs/RELEASING.md`, "The story of a version").
 */
import { CHANGE_KINDS } from "./changes";
import type { Change, ChangeKind } from "./changes";
import type { SiteText } from "./content/types";
import type { SiteLocale } from "./site-locales";

/** The languages of the app (`LOCALES` in `packages/core/src/locale.ts`). */
export const STORY_LOCALES = ["de", "en", "es", "fr", "pt"] as const;
export type StoryLocale = (typeof STORY_LOCALES)[number];

/** A text in every language of the app. */
export type Told = Readonly<Record<StoryLocale, string>>;

/** The parts of Urahn a change can touch, in the order the page lists them. */
export const AREAS = [
  "tree",
  "profile",
  "lists",
  "files",
  "projects",
  "handling",
  "help",
] as const;
export type Area = (typeof AREAS)[number];

export const AREA_NAMES: Readonly<Record<Area, Told>> = {
  files: {
    de: "Import und Export",
    en: "Import and export",
    es: "Importar y exportar",
    fr: "Import et export",
    pt: "Importar e exportar",
  },
  handling: {
    de: "Bedienung",
    en: "Working in Urahn",
    es: "Manejo",
    fr: "Utilisation",
    pt: "Uso",
  },
  help: {
    de: "Hilfe",
    en: "Help",
    es: "Ayuda",
    fr: "Aide",
    pt: "Ajuda",
  },
  lists: {
    de: "Listen",
    en: "Lists",
    es: "Listas",
    fr: "Listes",
    pt: "Listas",
  },
  profile: {
    de: "Profil",
    en: "Profile",
    es: "Perfil",
    fr: "Profil",
    pt: "Perfil",
  },
  projects: {
    de: "Projekte",
    en: "Projects",
    es: "Proyectos",
    fr: "Projets",
    pt: "Projetos",
  },
  tree: {
    de: "Stammbaum",
    en: "Tree",
    es: "Árbol",
    fr: "Arbre",
    pt: "Árvore",
  },
};

/**
 * Where a highlight is seen, so that a screenshot or a short clip can be
 * taken of it with the demo family: the address in the web app after `#`,
 * the person it is about and the colour scheme.
 */
export interface Picture {
  /** Who the picture shows, found by name in the demo family. */
  person?: string;
  route: string;
  scheme: "dark" | "light";
  /** What should be in view, for whoever takes the picture. */
  shows: string;
}

/**
 * The screenshot a highlight shows on the site: `public/shots/<name>-<locale>-<scheme>.webp`
 * in German and English, light and dark, each also 960 wide, as every
 * screenshot of the site. The alt text is only needed where the site is.
 */
export interface HighlightShot {
  alt: Readonly<Record<SiteLocale, string>>;
  name: string;
}

export interface Highlight {
  picture?: Picture;
  /** The pull requests it came in. */
  prs: readonly number[];
  /** Taken from `picture` once it was shot. */
  shot?: HighlightShot;
  /** Two or three sentences: what one can do now, and what it is good for. */
  text: Told;
  title: Told;
}

/** A line under the highlights: the part it touches, then one short sentence. */
export interface StoryLine {
  area: Area;
  pr: number;
  text: Told;
}

export interface Story {
  /** Lines of what was fixed. */
  fixed: readonly StoryLine[];
  /** One short line over the version, the gist of it. */
  headline: Told;
  /**
   * What the picture at the top of the version shows, as its alt text: a
   * scene of layered paper, `public/heroes/<version>.webp` and a 960 wide
   * copy. One picture for every language, so it carries no words.
   */
  hero?: Readonly<Record<SiteLocale, string>>;
  highlights: readonly Highlight[];
  /** Other new things a user notices. */
  more: readonly StoryLine[];
  /**
   * Pull requests in the changelog that a user does not need to read
   * about (a new recording of a tutorial, a link to a channel). Named so
   * it is clear they were left out on purpose.
   */
  omitted: readonly number[];
  version: string;
}

/** Every pull request a story speaks of or leaves out on purpose. */
export const storyPullRequests = (story: Story): Set<number> =>
  new Set([
    ...story.highlights.flatMap((highlight) => highlight.prs),
    ...story.more.map((line) => line.pr),
    ...story.fixed.map((line) => line.pr),
    ...story.omitted,
  ]);

/**
 * The changes of a version that its story does not speak of. They are
 * still shown, in their changelog words, so a story that was written
 * before the last pull request came in hides nothing.
 */
export const untold = (
  changes: readonly Change[],
  story: Story | undefined
): Change[] => {
  if (story === undefined) {
    return [...changes];
  }
  const told = storyPullRequests(story);
  return changes.filter(
    (change) => change.pr === undefined || !told.has(change.pr)
  );
};

/** The lines of a story in the order of `AREAS`, then as written. */
const byArea = (lines: readonly StoryLine[]): StoryLine[] =>
  lines.toSorted((a, b) => AREAS.indexOf(a.area) - AREAS.indexOf(b.area));

/** A list under a version: its kind, the story's lines, then untold changes. */
export interface StoryGroup {
  changes: readonly Change[];
  kind: ChangeKind;
  lines: readonly StoryLine[];
}

/** The heading of a group: new things that follow highlights are "Also new". */
export const groupHeading = (
  group: StoryGroup,
  sections: StorySections,
  news: SiteText["news"]
): string =>
  group.kind === "feat" && sections.highlights.length > 0
    ? news.more
    : news.kinds[group.kind];

/** What a version shows, the same on the page and in the release notes. */
export interface StorySections {
  groups: readonly StoryGroup[];
  highlights: readonly Highlight[];
}

/**
 * A version as its story tells it: the highlights, then by kind the
 * story's lines by the part of Urahn they touch and the changes it does
 * not speak of. Without a story, the changelog by kind.
 */
export const storySections = (
  story: Story | undefined,
  changes: readonly Change[]
): StorySections => {
  const rest = untold(changes, story);
  const linesOf: Partial<Record<ChangeKind, readonly StoryLine[]>> = {
    feat: story?.more,
    fix: story?.fixed,
  };
  const groups = CHANGE_KINDS.map((kind) => ({
    changes: rest.filter((change) => change.kind === kind),
    kind,
    lines: byArea(linesOf[kind] ?? []),
  })).filter((group) => group.lines.length + group.changes.length > 0);
  return { groups, highlights: story?.highlights ?? [] };
};

/** Every text of a story with where it stands, e.g. `highlights.0.text`. */
export const storyTexts = (
  story: Story
): { path: string; sentences: boolean; told: Told }[] => [
  { path: "headline", sentences: false, told: story.headline },
  ...story.highlights.flatMap((highlight, index) => [
    {
      path: `highlights.${index}.title`,
      sentences: false,
      told: highlight.title,
    },
    { path: `highlights.${index}.text`, sentences: true, told: highlight.text },
  ]),
  ...story.more.map((line, index) => ({
    path: `more.${index}`,
    sentences: false,
    told: line.text,
  })),
  ...story.fixed.map((line, index) => ({
    path: `fixed.${index}`,
    sentences: false,
    told: line.text,
  })),
];

const versionParts = (version: string): number[] =>
  version.split(".").map(Number);

/** Whether version `a` comes after version `b` (SemVer without suffixes). */
export const isNewerVersion = (a: string, b: string): boolean => {
  const [x, y] = [versionParts(a), versionParts(b)];
  const index = x.findIndex((part, at) => part !== y[at]);
  return index !== -1 && (x[index] ?? 0) > (y[index] ?? 0);
};

/** The story of a version, if one was written. */
export const storyOf = (
  stories: readonly Story[],
  version: string
): Story | undefined => stories.find((story) => story.version === version);
