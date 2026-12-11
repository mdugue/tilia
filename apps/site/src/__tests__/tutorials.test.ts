import { describe, expect, test } from "bun:test";

import { SITE_LOCALES } from "../content/types";
import { VIDEO_IDS, hasVideo, video } from "../links";

/**
 * The app lists the same tutorials in
 * `packages/ui/src/components/tutorials/tutorials.ts`, which the site cannot
 * import. Its module is read here at run time, so a new upload or a new
 * language changes both tables or neither. The app has more languages than
 * the site; in the site's two they must agree.
 */
const UI_TUTORIALS = new URL(
  "../../../../packages/ui/src/components/tutorials/tutorials.ts",
  import.meta.url
);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const loaded: unknown = await import(UI_TUTORIALS.href);
if (!isRecord(loaded)) {
  throw new Error("The app's table of tutorials is no module");
}

const uiFunction = (name: string): ((...args: string[]) => unknown) => {
  const found = loaded[name];
  if (typeof found !== "function") {
    throw new TypeError(`The app has no function ${name}`);
  }
  return (...args) => {
    const result: unknown = Reflect.apply(found, undefined, args);
    return result;
  };
};

const spokenIn = uiFunction("tutorialSpokenIn");
const watchUrl = uiFunction("tutorialWatchUrl");
const posterUrl = uiFunction("tutorialPoster");
const duration = uiFunction("tutorialDuration");

const ISO_DURATION = /^PT(?<minutes>\d+)M(?<seconds>\d+)S$/u;
const CLOCK = /^(?<minutes>\d+):(?<seconds>\d{2})$/u;
const SECONDS_PER_MINUTE = 60;

/** Seconds of "PT0M56S" (the site) or "0:56" (the app). */
const seconds = (text: unknown, format: RegExp): number => {
  const match = format.exec(String(text));
  if (!match) {
    throw new Error(`${String(text)} is no running time`);
  }
  return (
    Number(match.groups?.minutes) * SECONDS_PER_MINUTE +
    Number(match.groups?.seconds)
  );
};

/** The file name of a poster without its folder and its ending. */
const posterName = (url: unknown): string =>
  String(url)
    .split("/")
    .at(-1)
    ?.replace(/\.webp$/u, "") ?? "";

test("the site and the app list the same tutorials", () => {
  const { TUTORIAL_IDS: appIds } = loaded;
  expect(Array.isArray(appIds)).toBe(true);
  expect(
    Array.isArray(appIds)
      ? appIds.map(String).toSorted((a, b) => a.localeCompare(b))
      : []
  ).toEqual(VIDEO_IDS.toSorted((a, b) => a.localeCompare(b)));
});

describe.each([...VIDEO_IDS])("the tutorial %s", (id) => {
  test("runs as long in both", () => {
    expect(seconds(duration(id), CLOCK)).toBe(
      seconds(video(id, "en").duration, ISO_DURATION)
    );
  });

  test.each([...SITE_LOCALES])(
    "is spoken in %s in both or neither",
    (locale) => {
      expect(hasVideo(id, locale)).toBe(spokenIn(id, locale) === true);
    }
  );

  test.each(SITE_LOCALES.filter((locale) => hasVideo(id, locale)))(
    "has the same video and poster in %s",
    (locale) => {
      const site = video(id, locale);
      expect(watchUrl(id, locale)).toBe(site.watch);
      expect(posterName(posterUrl(id, locale))).toBe(posterName(site.poster));
    }
  );
});
