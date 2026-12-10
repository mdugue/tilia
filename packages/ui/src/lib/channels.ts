// Where Urahn can be found outside the app: its website and its channels.
// The names are the services' own and stay the same in every language; the
// website is named by `settings:about.website`.

export const WEBSITE_URL = "https://urahn.app/";

/**
 * The page of the website that says what changed in each version and what
 * the web app has before the desktop app. The site is German and English.
 */
export const whatsNewUrl = (locale: string): string =>
  // The addresses of `news` in `apps/site/src/routes.ts`.
  `${WEBSITE_URL}${locale === "de" ? "neu/" : "en/whats-new/"}`;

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
