import type { Locale } from "@urahn/core";

/*
 * The short tutorial videos on Urahn's YouTube channel (the website lists
 * the same ones in `apps/site/src/links.ts`). The app shows its own poster
 * and loads nothing from YouTube until a poster is clicked.
 */

export const TUTORIAL_IDS = [
  "addRelatives",
  "openGedcom",
  "views",
  "kinship",
  "backup",
] as const;
export type TutorialId = (typeof TUTORIAL_IDS)[number];

interface Tutorial {
  /** Its id on YouTube. */
  youtube: string;
  /** Its poster in `./posters`, the same picture as on YouTube. */
  poster: string;
  /** How long it runs, as YouTube counts it. */
  seconds: number;
}

const TUTORIALS: Readonly<Record<TutorialId, Tutorial>> = {
  addRelatives: {
    poster: "add-relatives",
    seconds: 56,
    youtube: "h44NyNZxgJM",
  },
  backup: { poster: "backup", seconds: 65, youtube: "-AdF-doi_Cg" },
  kinship: { poster: "kinship", seconds: 70, youtube: "JtqHkrdvpAg" },
  openGedcom: { poster: "open-gedcom", seconds: 52, youtube: "SWIJm93E3KM" },
  views: { poster: "views", seconds: 53, youtube: "5yRuahZJXRs" },
};

const SECONDS_PER_MINUTE = 60;
const TWO_DIGITS = 2;

/** "0:56", as video players write a running time. */
export const tutorialDuration = (id: TutorialId): string => {
  const { seconds } = TUTORIALS[id];
  const rest = String(seconds % SECONDS_PER_MINUTE).padStart(TWO_DIGITS, "0");
  return `${Math.floor(seconds / SECONDS_PER_MINUTE)}:${rest}`;
};

export const tutorialPoster = (id: TutorialId): string =>
  // oxlint-disable-next-line unicorn/relative-url-style -- Vite only turns template URLs into assets when they start with "./"
  new URL(`./posters/${TUTORIALS[id].poster}.webp`, import.meta.url).href;

export const tutorialWatchUrl = (id: TutorialId): string =>
  `https://www.youtube.com/watch?v=${TUTORIALS[id].youtube}`;

/**
 * YouTube's player wants to know which site embeds it, and a page of the
 * desktop app has no web address it could name (macOS serves it from
 * `tauri://`). There the player runs in a page of the website instead,
 * which embeds it the same way.
 */
const WEBSITE_PLAYER = "https://urahn.app/play/";
const YOUTUBE_PLAYER = "https://www.youtube-nocookie.com/embed/";

/** The address of the player, in the privacy-enhanced mode of YouTube. */
export const tutorialPlayerUrl = (
  id: TutorialId,
  locale: Locale,
  host: "web" | "desktop"
): string => {
  const { youtube } = TUTORIALS[id];
  const options = new URLSearchParams({
    autoplay: "1",
    cc_lang_pref: locale,
    cc_load_policy: "1",
    hl: locale,
    rel: "0",
  });
  if (host === "desktop") {
    options.set("v", youtube);
    return `${WEBSITE_PLAYER}?${options.toString()}`;
  }
  return `${YOUTUBE_PLAYER}${youtube}?${options.toString()}`;
};
