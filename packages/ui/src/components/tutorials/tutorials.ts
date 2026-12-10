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
  /** Its id on YouTube, per language it is spoken in; English always. */
  youtube: Readonly<Partial<Record<Locale, string>>> & { en: string };
  /**
   * Its poster in `./posters`, the same picture as on YouTube: `<poster>`
   * for English, `<poster>-<locale>` for another language.
   */
  poster: string;
  /** How long it runs, as YouTube counts it (the same in every language). */
  seconds: number;
}

const TUTORIALS: Readonly<Record<TutorialId, Tutorial>> = {
  addRelatives: {
    poster: "add-relatives",
    seconds: 56,
    youtube: { en: "210CrqLfTpM" },
  },
  backup: {
    poster: "backup",
    seconds: 65,
    youtube: {
      de: "k3KsCaJ-y0E",
      en: "D8XxgK-6Cl8",
      es: "9IQAb5XIFCw",
      fr: "L4owec2wV_g",
      pt: "j0956xOwK6U",
    },
  },
  kinship: {
    poster: "kinship",
    seconds: 70,
    youtube: {
      de: "tRCoRsULruQ",
      en: "DI_g0SiVEWA",
      es: "fB89jBPJoQY",
      fr: "tt4s5WrzXsg",
      pt: "h9mzKH1U5Xw",
    },
  },
  openGedcom: {
    poster: "open-gedcom",
    seconds: 52,
    youtube: {
      de: "ANh0b6LBd78",
      en: "1KH7kCC8FJk",
      es: "bZEQXdwxf9M",
      fr: "jBPU5y7JKNE",
      pt: "w2BdPc5aaio",
    },
  },
  views: {
    poster: "views",
    seconds: 53,
    youtube: {
      de: "MGxNrQxiCFA",
      en: "j9YQck5qYDA",
      es: "Ynel4dR3uZU",
      fr: "a26kGFsWxAs",
      pt: "Gh9fpxrTBbo",
    },
  },
};

/** Whether a tutorial is spoken in this language; else it plays in English. */
export const tutorialSpokenIn = (id: TutorialId, locale: Locale): boolean =>
  TUTORIALS[id].youtube[locale] !== undefined;

/** The video on YouTube: in the user's language where there is one. */
const youtubeId = (id: TutorialId, locale: Locale): string =>
  TUTORIALS[id].youtube[locale] ?? TUTORIALS[id].youtube.en;

const SECONDS_PER_MINUTE = 60;
const TWO_DIGITS = 2;

/** "0:56", as video players write a running time. */
export const tutorialDuration = (id: TutorialId): string => {
  const { seconds } = TUTORIALS[id];
  const rest = String(seconds % SECONDS_PER_MINUTE).padStart(TWO_DIGITS, "0");
  return `${Math.floor(seconds / SECONDS_PER_MINUTE)}:${rest}`;
};

const posterName = (id: TutorialId, locale: Locale): string => {
  const { poster } = TUTORIALS[id];
  return locale !== "en" && tutorialSpokenIn(id, locale)
    ? `${poster}-${locale}`
    : poster;
};

export const tutorialPoster = (id: TutorialId, locale: Locale): string =>
  // oxlint-disable-next-line unicorn/relative-url-style -- Vite only turns template URLs into assets when they start with "./"
  new URL(`./posters/${posterName(id, locale)}.webp`, import.meta.url).href;

export const tutorialWatchUrl = (id: TutorialId, locale: Locale): string =>
  `https://www.youtube.com/watch?v=${youtubeId(id, locale)}`;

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
  const youtube = youtubeId(id, locale);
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
