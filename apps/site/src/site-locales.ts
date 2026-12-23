/** The languages the site is written in. */
export const SITE_LOCALES = ["de", "en", "es", "fr", "pt"] as const;
export type SiteLocale = (typeof SITE_LOCALES)[number];
