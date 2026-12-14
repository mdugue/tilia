/** Where the site points to. One place, so a move changes one line. */

import type { SiteLocale } from "./content/types";

export const SITE_ORIGIN = "https://urahn.app";
export const WEB_APP_URL = "https://app.urahn.app";

/** Urahn's own channels, in the order the footer shows them. */
export const CHANNEL_IDS = ["youtube", "bluesky", "x", "instagram"] as const;
export type Channel = (typeof CHANNEL_IDS)[number];

export const CHANNELS: Readonly<Record<Channel, string>> = {
  bluesky: "https://bsky.app/profile/urahn.app",
  instagram: "https://www.instagram.com/urahn.app/",
  x: "https://x.com/urahnapp",
  youtube: "https://www.youtube.com/@urahn-app",
};

/** Where someone who likes Urahn can buy us a coffee. */
export const SUPPORT_URL = "https://ko-fi.com/el_manu";

/** The repository of the source, whose commits "Neu in Urahn" reads. */
export const SOURCE_REPOSITORY = "mdugue/tilia";

/** Public repository that only holds the installers (see docs/RELEASING.md). */
export const RELEASES_URL = "https://github.com/mdugue/urahn-releases/releases";

/**
 * The release workflow uploads the installers under these names, so the
 * links always lead to the newest release.
 */
export const DOWNLOADS = {
  mac: `${RELEASES_URL}/latest/download/Urahn_macOS_universal.dmg`,
  windows: `${RELEASES_URL}/latest/download/Urahn_Windows_x64-setup.exe`,
} as const;

export type DownloadSystem = keyof typeof DOWNLOADS;

/** Urahn in the Microsoft Store (Store ID reserved in Partner Center, D-80). */
export const MICROSOFT_STORE_URL =
  "https://apps.microsoft.com/detail/9NSV9J93B25T";

/**
 * Where a system's button leads when a store has Urahn: the store signs the
 * app, so it installs without a warning. The installer stays as a link.
 */
export const STORE_LINKS: Readonly<Partial<Record<DownloadSystem, string>>> = {
  windows: MICROSOFT_STORE_URL,
};

/** What the visitor sees for each system, the same in every language. */
export const SYSTEM_NAMES: Readonly<Record<DownloadSystem, string>> = {
  mac: "macOS",
  windows: "Windows",
};

export const DOWNLOAD_SYSTEMS = ["mac", "windows"] as const;

/** Languages of the app itself (`LOCALES` in packages/core/src/locale.ts). */
export const APP_LOCALES = ["de", "en", "es", "fr", "pt"] as const;

/** The tutorials, in the order the home page shows them. */
export const VIDEO_IDS = [
  "openGedcom",
  "addRelatives",
  "views",
  "kinship",
  "backup",
] as const;
export type VideoId = (typeof VIDEO_IDS)[number];

interface Tutorial {
  /** Its id on YouTube, per language it is spoken in. */
  youtube: Readonly<Partial<Record<SiteLocale, string>>>;
  /** Its poster in `public/video`, the same picture as on YouTube. */
  poster: string;
  /** How long it runs, as YouTube counts it (the same in every language). */
  seconds: number;
}

const TUTORIALS: Readonly<Record<VideoId, Tutorial>> = {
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

/** The day the tutorials went up on YouTube. */
export const VIDEO_UPLOADED = "2026-12-05";

/** Whether a tutorial is spoken in the language of a page. */
export const hasVideo = (id: VideoId, locale: SiteLocale): boolean =>
  TUTORIALS[id].youtube[locale] !== undefined;

/** The tutorials a page in this language shows, in their order. */
export const videosIn = (locale: SiteLocale): VideoId[] =>
  VIDEO_IDS.filter((id) => hasVideo(id, locale));

/**
 * Where a tutorial is in the language of a page. A page shows its own
 * poster and loads YouTube only when the visitor clicks it (the privacy page
 * says so). English posters carry no language in their name.
 */
export const video = (id: VideoId, locale: SiteLocale) => {
  const { poster, seconds, youtube } = TUTORIALS[id];
  const spoken = youtube[locale];
  if (spoken === undefined) {
    throw new Error(`The tutorial ${id} has no version in ${locale}`);
  }
  const player = `https://www.youtube-nocookie.com/embed/${spoken}`;
  const name = locale === "en" ? poster : `${poster}-${locale}`;
  return {
    duration: `PT${Math.floor(seconds / 60)}M${seconds % 60}S`,
    embed: `${player}?autoplay=1&rel=0&cc_load_policy=1`,
    player,
    poster: `/video/${name}`,
    watch: `https://www.youtube.com/watch?v=${spoken}`,
  } as const;
};
