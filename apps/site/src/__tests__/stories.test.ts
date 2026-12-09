import { describe, expect, test } from "bun:test";

import { readChangelog, readSections } from "../../scripts/changes";
import { parseChangelog } from "../changes";
import { STORIES } from "../content/stories";
import { releaseNotes } from "../release-notes";
import { TEXTS } from "../site";
import { STORY_LOCALES, storyPullRequests } from "../stories";
import type { Story, Told } from "../stories";

const HIGHLIGHTS_MAX = 3;
const HEADLINE_MAX = 60;
const LINE_MAX = 160;
const HIGHLIGHT_MAX = 600;
const FULL_STOP = /[.!?]$/u;
/** A link or reference that would lead into the source repository. */
const REPOSITORY_TRACE = /github\.com|#\d|\b[0-9a-f]{7,40}\b/u;

const inEveryLanguage = (text: string): Told => ({
  de: text,
  en: text,
  es: text,
  fr: text,
  pt: text,
});

const isHighlightText = (path: string): boolean =>
  path.startsWith("highlights") && path.endsWith("text");

const maxLength = (path: string): number => {
  if (isHighlightText(path)) {
    return HIGHLIGHT_MAX;
  }
  return path === "headline" ? HEADLINE_MAX : LINE_MAX;
};

const toldTexts = (story: Story): [string, Told][] => [
  ["headline", story.headline],
  ...story.highlights.flatMap((highlight, index): [string, Told][] => [
    [`highlights.${index}.title`, highlight.title],
    [`highlights.${index}.text`, highlight.text],
  ]),
  ...story.more.map((line, index): [string, Told] => [
    `more.${index}`,
    line.text,
  ]),
  ...story.fixed.map((line, index): [string, Told] => [
    `fixed.${index}`,
    line.text,
  ]),
];

const versionParts = (version: string): number[] =>
  version.split(".").map(Number);

const isNewer = (a: string, b: string): boolean => {
  const [x, y] = [versionParts(a), versionParts(b)];
  const index = x.findIndex((part, at) => part !== y[at]);
  return index !== -1 && (x[index] ?? 0) > (y[index] ?? 0);
};

describe("the stories of the versions", () => {
  test("are listed newest first, one per version", () => {
    for (const [index, story] of STORIES.entries()) {
      const older = STORIES[index + 1];
      if (older !== undefined) {
        expect(isNewer(story.version, older.version)).toBe(true);
      }
    }
  });

  for (const story of STORIES) {
    test(`${story.version}: says everything in every language`, () => {
      const gaps = toldTexts(story).flatMap(([path, told]) =>
        STORY_LOCALES.filter((locale) => told[locale].trim() === "").map(
          (locale) => `${path}.${locale}`
        )
      );
      expect(gaps).toEqual([]);
    });

    test(`${story.version}: at most three highlights, each in its own pull requests`, () => {
      expect(story.highlights.length).toBeLessThanOrEqual(HIGHLIGHTS_MAX);
      const prs = story.highlights.flatMap((highlight) => highlight.prs);
      expect(new Set(prs).size).toBe(prs.length);
      const told = new Set([
        ...prs,
        ...story.more.map((line) => line.pr),
        ...story.fixed.map((line) => line.pr),
      ]);
      expect(story.omitted.filter((pr) => told.has(pr))).toEqual([]);
    });

    test(`${story.version}: keeps its texts short`, () => {
      const long = toldTexts(story).flatMap(([path, told]) => {
        const max = maxLength(path);
        return STORY_LOCALES.filter((locale) => told[locale].length > max).map(
          (locale) => `${path}.${locale}`
        );
      });
      expect(long).toEqual([]);
    });

    test(`${story.version}: lines end without a full stop, highlights with one`, () => {
      const wrong = toldTexts(story).flatMap(([path, told]) => {
        const sentences = isHighlightText(path);
        return STORY_LOCALES.filter(
          (locale) => FULL_STOP.test(told[locale]) !== sentences
        ).map((locale) => `${path}.${locale}`);
      });
      expect(wrong).toEqual([]);
    });

    test(`${story.version}: leads nowhere into the source repository`, () => {
      const traces = toldTexts(story).flatMap(([path, told]) =>
        STORY_LOCALES.filter((locale) =>
          REPOSITORY_TRACE.test(told[locale])
        ).map((locale) => `${path}.${locale}`)
      );
      expect(traces).toEqual([]);
    });
  }

  test("speak of every change of a released version", async () => {
    const releases = parseChangelog(
      await readChangelog(),
      await readSections()
    );
    const untold = STORIES.flatMap((story) => {
      const release = releases.find((entry) => entry.version === story.version);
      const told = storyPullRequests(story);
      return (release?.changes ?? [])
        .filter((change) => change.pr !== undefined && !told.has(change.pr))
        .map((change) => `${story.version}: #${change.pr}`);
    });
    expect(untold).toEqual([]);
  });
});

describe("the notes of a release", () => {
  const story: Story = {
    fixed: [],
    headline: inEveryLanguage("A calmer tree"),
    highlights: [
      {
        prs: [1],
        text: inEveryLanguage("The tree moves less."),
        title: inEveryLanguage("Calm"),
      },
    ],
    more: [
      {
        area: "lists",
        pr: 2,
        text: inEveryLanguage("Lists filter by kinship"),
      },
    ],
    omitted: [3],
    version: "9.9.9",
  };

  test("tell the story, then what it does not speak of, without references", () => {
    const notes = releaseNotes(
      story,
      [
        { kind: "feat", pr: 1, text: "a calm tree" },
        { kind: "feat", pr: 2, text: "lists filter by kinship" },
        { kind: "feat", pr: 3, text: "a new recording of a video" },
        { kind: "fix", pr: 4, text: "the fan shows its last ring" },
      ],
      TEXTS.en,
      "en"
    );
    expect(notes).toBe(
      [
        "**A calmer tree**",
        "",
        "### Calm",
        "",
        "The tree moves less.",
        "",
        "### Also new",
        "",
        "- **Lists:** Lists filter by kinship",
        "",
        "### Fixed",
        "",
        "- The fan shows its last ring",
      ].join("\n")
    );
  });
});
