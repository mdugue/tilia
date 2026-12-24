import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";

import { readReleases } from "../../scripts/changes";
import type { News } from "../changes";
import { STORIES } from "../content/stories";
import { escapeHtml } from "../html";
import { SITE_ORIGIN } from "../links";
import { feedPath, newsEntries, versionPath } from "../news";
import { shotLocale } from "../pages/shot";
import { pagePath } from "../routes";
import { buildSite } from "../site";
import type { SiteFile } from "../site";
import { SITE_LOCALES } from "../site-locales";
import type { Story } from "../stories";

const ASSETS = { css: "", lexicon: "", script: "" };
const INTERNAL_LINK = /href="(?<path>\/[^"#]*)(?:#[^"]*)?"/gu;
const PUBLIC_FILE = /\.[a-z0-9]+$/u;

const releases = await readReleases();
const [newest] = releases;
const UNRELEASED = {
  changes: [
    { kind: "feat" as const, pr: 9001, text: "a change only the web app has" },
    { kind: "fix" as const, pr: 9002, text: "a fix only the web app has" },
  ],
  since: newest?.version ?? "0.0.0",
};
const NEWS: News = { releases, unreleased: UNRELEASED };
/** The stories of released versions, as if the next one were not written yet. */
const RELEASED_STORIES = STORIES.filter((story) =>
  releases.some((release) => release.version === story.version)
);
/** What the web app has ahead, told by the next story once it is written. */
const [AHEAD] = newsEntries(NEWS);

const fileAt = (files: readonly SiteFile[], path: string): string => {
  const file = files.find((entry) => `/${entry.path}` === path);
  if (file === undefined) {
    throw new Error(`No file at ${path}`);
  }
  return file.content;
};

const pageAt = (files: readonly SiteFile[], path: string): string =>
  fileAt(files, `${path}index.html`);

/** The story of the next version, written after the newest release. */
const nextStory = (version: string): Story => {
  const [base] = STORIES;
  if (base === undefined) {
    throw new Error("No story to copy");
  }
  return { ...base, omitted: [], version };
};

describe("the page of all versions", () => {
  const files = buildSite(ASSETS, NEWS);

  for (const locale of SITE_LOCALES) {
    const page = pageAt(files, pagePath(locale, "news"));

    test(`${locale}: tells each version by its headline and leads to its own page`, () => {
      for (const release of releases) {
        expect(page).toContain(
          `href="${versionPath(locale, release.version)}"`
        );
        expect(page).toContain(`id="v${release.version}"`);
        const story = STORIES.find(
          (entry) => entry.version === release.version
        );
        if (story !== undefined) {
          expect(page).toContain(escapeHtml(story.headline[locale]));
        }
      }
    });

    test(`${locale}: keeps the long lists on the pages of the versions`, () => {
      for (const story of STORIES) {
        for (const line of [...story.more, ...story.fixed]) {
          expect(page).not.toContain(escapeHtml(line.text[locale]));
        }
      }
    });

    test(`${locale}: shows what only the web app has as one list to open`, () => {
      if (AHEAD?.story !== undefined) {
        expect(page).toContain(escapeHtml(AHEAD.story.headline[locale]));
        return;
      }
      expect(page).toContain('<details class="news-details">');
      expect(page).toContain("A fix only the web app has");
    });

    test(`${locale}: names its feed`, () => {
      expect(page).toMatch(/rel="alternate"\s+type="application\/atom\+xml"/u);
      expect(page).toContain(`href="${feedPath(locale)}"`);
    });
  }
});

describe("the page of a version", () => {
  const files = buildSite(ASSETS, NEWS);

  for (const locale of SITE_LOCALES) {
    for (const story of STORIES) {
      const page = pageAt(files, versionPath(locale, story.version));

      test(`${locale} ${story.version}: shows every line of its story and its pictures`, () => {
        for (const line of [...story.more, ...story.fixed]) {
          expect(page).toContain(escapeHtml(line.text[locale]));
        }
        if (story.hero !== undefined) {
          expect(page).toContain(`src="/heroes/${story.version}.webp"`);
          expect(page).toContain(escapeHtml(story.hero[locale]));
          expect(page).toContain(
            `property="og:image" content="${SITE_ORIGIN}/heroes/${story.version}-share.jpg"`
          );
        }
        for (const highlight of story.highlights) {
          expect(page).toContain(escapeHtml(highlight.title[locale]));
          if (highlight.shot !== undefined) {
            expect(page).toContain(
              `/shots/${highlight.shot.name}-${shotLocale(locale)}-light.webp`
            );
          }
        }
      });

      test(`${locale} ${story.version}: is a post about that version for search engines`, () => {
        expect(page).toContain('"@type":"BlogPosting"');
        expect(page).toContain(`"softwareVersion":"${story.version}"`);
        expect(page).toContain(
          `<link rel="canonical" href="${SITE_ORIGIN}${versionPath(locale, story.version)}"`
        );
      });

      test(`${locale} ${story.version}: links only to pages and files that exist`, () => {
        const paths = new Set(files.map((file) => `/${file.path}`));
        const broken = [...page.matchAll(INTERNAL_LINK)]
          .map((match) => match.groups?.path ?? "")
          .filter((path) =>
            PUBLIC_FILE.test(path)
              ? !(
                  paths.has(path) ||
                  existsSync(new URL(`../../public${path}`, import.meta.url))
                )
              : !paths.has(`${path}index.html`)
          );
        expect(broken).toEqual([]);
      });
    }
  }

  test("is in the sitemap and in llms.txt, in both languages", () => {
    const sitemap = fileAt(files, "/sitemap.xml");
    const llms = fileAt(files, "/llms.txt");
    for (const release of releases) {
      for (const locale of SITE_LOCALES) {
        const url = `${SITE_ORIGIN}${versionPath(locale, release.version)}`;
        expect(sitemap).toContain(`<loc>${url}</loc>`);
        expect(llms).toContain(`(${url})`);
      }
    }
  });
});

describe("the next version", () => {
  const next = nextStory("99.0.0");
  const entries = newsEntries(NEWS, [next, ...RELEASED_STORIES]);

  test("gets its story and a page once the story is written", () => {
    expect(entries[0]?.version).toBe("99.0.0");
    expect(entries[0]?.date).toBeUndefined();
  });

  test("has no page while no story is written", () => {
    expect(newsEntries(NEWS, RELEASED_STORIES)[0]?.version).toBeUndefined();
  });
});

describe("the feed", () => {
  const files = buildSite(ASSETS, NEWS);

  for (const locale of SITE_LOCALES) {
    test(`${locale}: holds every released version with a link to its page`, () => {
      const feed = fileAt(files, feedPath(locale));
      expect(feed).toStartWith('<?xml version="1.0" encoding="utf-8"?>');
      expect(feed.match(/<entry>/gu)?.length).toBe(releases.length);
      for (const release of releases) {
        expect(feed).toContain(
          `<id>${SITE_ORIGIN}${versionPath(locale, release.version)}</id>`
        );
      }
      expect(feed).not.toContain("only the web app has");
    });
  }
});

describe("the pictures of the highlights", () => {
  const highlights = STORIES.flatMap((story) => story.highlights);

  for (const highlight of highlights) {
    if (highlight.shot === undefined) {
      continue;
    }
    const { name } = highlight.shot;
    test(`${name}: exists in both languages, light and dark, in both sizes`, () => {
      const missing = SITE_LOCALES.flatMap((locale) =>
        ["light", "dark"].flatMap((scheme) =>
          ["", "-960"].map(
            (size) => `${name}-${shotLocale(locale)}-${scheme}${size}.webp`
          )
        )
      ).filter(
        (file) =>
          !existsSync(new URL(`../../public/shots/${file}`, import.meta.url))
      );
      expect(missing).toEqual([]);
    });
  }
});

describe("the picture at the top of a version", () => {
  for (const { hero, version } of STORIES) {
    if (hero === undefined) {
      continue;
    }
    test(`${version}: exists in both sizes and as a link preview`, () => {
      const missing = [
        `${version}.webp`,
        `${version}-960.webp`,
        `${version}-share.jpg`,
      ].filter(
        (file) =>
          !existsSync(new URL(`../../public/heroes/${file}`, import.meta.url))
      );
      expect(missing).toEqual([]);
    });
  }
});
