/**
 * Languages the domain layer can speak: date wording, kinship terms and
 * sanity messages. The UI offers exactly these; adding one here makes the
 * compiler point at every table that still lacks it.
 */
export const LOCALES = ["de", "en", "es", "fr", "pt"] as const;

export type Locale = (typeof LOCALES)[number];

export const isLocale = (value: unknown): value is Locale =>
  LOCALES.some((locale) => locale === value);
