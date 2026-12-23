// Where Urahn can be found outside the app: its website and its channels.
// The names are the services' own and stay the same in every language; the
// website is named by `settings:about.website`.

import type { Locale } from "@urahn/core";

const WEBSITE_URL = "https://urahn.app";

/** The pages of the website that the app leads to. */
type WebsitePage = "glossary" | "home" | "news";

/**
 * Where they are in each language: the addresses in
 * `apps/site/src/routes.ts` (`__tests__/glossary.test.ts` compares them).
 */
const WEBSITE_PATHS: Readonly<
  Record<WebsitePage, Readonly<Record<Locale, string>>>
> = {
  glossary: {
    de: "/lexikon/",
    en: "/en/glossary/",
    es: "/es/glosario/",
    fr: "/fr/glossaire/",
    pt: "/pt/glossario/",
  },
  home: { de: "/", en: "/en/", es: "/es/", fr: "/fr/", pt: "/pt/" },
  // What changed in each version and what the web app has before the
  // desktop app.
  news: {
    de: "/neu/",
    en: "/en/whats-new/",
    es: "/es/novedades/",
    fr: "/fr/nouveautes/",
    pt: "/pt/novidades/",
  },
};

/** The address of a page of the website in the language of the app. */
export const websiteUrl = (page: WebsitePage, locale: Locale): string =>
  `${WEBSITE_URL}${WEBSITE_PATHS[page][locale]}`;

/** Where questions and what someone noticed go. */
export const CONTACT_ADDRESS = "hello@urahn.app";

/**
 * Where someone who likes Urahn can buy us a coffee. A plain link: the app
 * loads nothing from Ko-fi and sends nothing there.
 */
export const SUPPORT_URL = "https://ko-fi.com/el_manu";

/** Urahn's channels, in the order the website's footer shows them too. */
export const CHANNELS = [
  { name: "YouTube", url: "https://www.youtube.com/@urahn-app" },
  { name: "Bluesky", url: "https://bsky.app/profile/urahn.app" },
  { name: "X", url: "https://x.com/urahnapp" },
  { name: "Instagram", url: "https://www.instagram.com/urahn.app/" },
] as const;
