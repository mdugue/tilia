import { describe, expect, test } from "bun:test";

import { readReleases, readVersion } from "../../scripts/changes";
import { STORIES } from "../content/stories";
import { releaseNotes } from "../release-notes";
import { TEXTS } from "../site";
import {
  isNewerVersion,
  STORY_LOCALES,
  storyPullRequests,
  storyTexts,
  untold,
} from "../stories";
import type { Story, Told } from "../stories";

const HIGHLIGHTS_MAX = 3;
const HEADLINE_MAX = 60;
const LINE_MAX = 160;
const HIGHLIGHT_MAX = 600;
const FULL_STOP = /[.!?]$/u;
/** A link or reference that would lead into the source repository. */
const REPOSITORY_TRACE = /github\.com|#\d|\b(?=[0-9a-f]*\d)[0-9a-f]{7,40}\b/u;
/** A dash set off by spaces, as the wording test of the site has it. */
const SPACED_DASH = / [–—] /u;

const inEveryLanguage = (text: string): Told => ({
  de: text,
  en: text,
  es: text,
  fr: text,
  pt: text,
});

const maxLength = (path: string, sentences: boolean): number => {
  if (sentences) {
    return HIGHLIGHT_MAX;
  }
  return path === "headline" ? HEADLINE_MAX : LINE_MAX;
};

describe("the stories of the versions", () => {
  test("are listed newest first, one per version", () => {
    for (const [index, story] of STORIES.entries()) {
      const older = STORIES[index + 1];
      if (older !== undefined) {
        expect(isNewerVersion(story.version, older.version)).toBe(true);
      }
    }
  });

  for (const story of STORIES) {
    test(`${story.version}: says everything in every language`, () => {
      const gaps = storyTexts(story).flatMap(({ path, told }) =>
        STORY_LOCALES.filter((locale) => told[locale].trim() === "").map(
          (locale) => `${path}.${locale}`
        )
      );
      expect(gaps).toEqual([]);
    });

    test(`${story.version}: one to three highlights, each in its own pull requests`, () => {
      expect(story.highlights.length).toBeGreaterThan(0);
      expect(story.highlights.length).toBeLessThanOrEqual(HIGHLIGHTS_MAX);
      const prs = story.highlights.flatMap((highlight) => highlight.prs);
      expect(new Set(prs).size).toBe(prs.length);
      const told = storyPullRequests({ ...story, omitted: [] });
      expect(story.omitted.filter((pr) => told.has(pr))).toEqual([]);
    });

    test(`${story.version}: keeps its texts short`, () => {
      const long = storyTexts(story).flatMap(({ path, sentences, told }) => {
        const max = maxLength(path, sentences);
        return STORY_LOCALES.filter((locale) => told[locale].length > max).map(
          (locale) => `${path}.${locale}`
        );
      });
      expect(long).toEqual([]);
    });

    test(`${story.version}: lines end without a full stop, highlights with one`, () => {
      const wrong = storyTexts(story).flatMap(({ path, sentences, told }) =>
        STORY_LOCALES.filter(
          (locale) => FULL_STOP.test(told[locale]) !== sentences
        ).map((locale) => `${path}.${locale}`)
      );
      expect(wrong).toEqual([]);
    });

    test(`${story.version}: leads nowhere into the source repository`, () => {
      const traces = storyTexts(story).flatMap(({ path, told }) =>
        STORY_LOCALES.filter((locale) =>
          REPOSITORY_TRACE.test(told[locale])
        ).map((locale) => `${path}.${locale}`)
      );
      expect(traces).toEqual([]);
    });

    // The wording test of the site reads German and English only; this
    // holds the stories to its dash rule in every language.
    test(`${story.version}: sets no dash off by spaces`, () => {
      const dashes = storyTexts(story).flatMap(({ path, told }) =>
        STORY_LOCALES.filter((locale) => SPACED_DASH.test(told[locale])).map(
          (locale) => `${path}.${locale}`
        )
      );
      expect(dashes).toEqual([]);
    });
  }

  test("belong to a released version or to the next ones", async () => {
    const current = await readVersion();
    const releases = await readReleases();
    const released = new Set(releases.map((release) => release.version));
    const stray = STORIES.filter(
      (story) =>
        !released.has(story.version) && !isNewerVersion(story.version, current)
    ).map((story) => story.version);
    expect(stray).toEqual([]);
  });

  test("speak of every change of a released version", async () => {
    const releases = await readReleases();
    const missing = STORIES.flatMap((story) => {
      const release = releases.find((entry) => entry.version === story.version);
      return untold(release?.changes ?? [], story)
        .filter((change) => change.pr !== undefined)
        .map((change) => `${story.version}: #${change.pr}`);
    });
    expect(missing).toEqual([]);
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
