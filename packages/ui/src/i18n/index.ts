import { createLocalStorage } from "@ui-sdk/core";
import { isLocale, LOCALES } from "@urahn/core";
import type { Locale } from "@urahn/core";
import { createInstance } from "i18next";
import type { i18n as I18n } from "i18next";
import { initReactI18next, useTranslation } from "react-i18next";

import { STORAGE_KEYS } from "../state/storage-keys";
import { de } from "./locales/de";

export { isLocale, LOCALES } from "@urahn/core";
export type { Locale } from "@urahn/core";

/** German is the source language: bundled, and the fallback for a gap. */
export const SOURCE_LOCALE: Locale = "de";

/** What an unsupported system language gets. */
const DEFAULT_LOCALE: Locale = "en";

/**
 * Each language in its own words, so a reader finds theirs whatever the
 * current UI language is. Never translated.
 */
export const LOCALE_NAMES: Record<Locale, string> = {
  de: "Deutsch",
  en: "English",
  es: "Español",
  fr: "Français",
  pt: "Português",
};

/** One namespace: nested keys down to the texts. */
export interface Messages {
  readonly [key: string]: string | Messages;
}

export type Bundle = Record<keyof typeof de, Messages>;

/**
 * Every language but the source one is a chunk of its own, fetched when it
 * is first used, so the app start does not grow with each language.
 */
const LOADERS: Record<Locale, () => Promise<Bundle>> = {
  de: async () => await Promise.resolve(de),
  en: async () => {
    const { en } = await import("./locales/en");
    return en;
  },
  es: async () => {
    const { es } = await import("./locales/es");
    return es;
  },
  fr: async () => {
    const { fr } = await import("./locales/fr");
    return fr;
  },
  pt: async () => {
    const { pt } = await import("./locales/pt");
    return pt;
  },
};

export const loadBundle = async (locale: Locale): Promise<Bundle> =>
  await LOADERS[locale]();

export const NAMESPACES: string[] = Object.keys(de);

/** The texts of an app built on Urahn, in a namespace of their own. */
export interface AddedTexts {
  namespace: string;
  load: Record<Locale, () => Promise<Messages>>;
}

let addedTexts: AddedTexts | null = null;

/** Before the first `initI18n`: a language already loaded stays as it is. */
export const addTexts = (texts: AddedTexts): void => {
  addedTexts = texts;
};

const savedLocale = createLocalStorage(STORAGE_KEYS.locale);

/** Saved choice, else the first system language Urahn speaks, else English. */
export const detectLocale = (): Locale => {
  const saved = savedLocale.get();
  if (isLocale(saved)) {
    return saved;
  }
  const languages = globalThis.navigator?.languages ?? [];
  for (const language of languages) {
    const [base] = language.toLowerCase().split("-");
    if (isLocale(base)) {
      return base;
    }
  }
  return DEFAULT_LOCALE;
};

export const i18n: I18n = createInstance();

const addBundle = (locale: Locale, bundle: Bundle): void => {
  for (const [namespace, messages] of Object.entries(bundle)) {
    i18n.addResourceBundle(locale, namespace, messages, true, true);
  }
};

/** The language asked for last: one that loads longer must not win over it. */
let wanted: Locale = SOURCE_LOCALE;

const applyLocale = async (locale: Locale): Promise<void> => {
  wanted = locale;
  if (!i18n.hasResourceBundle(locale, "common")) {
    addBundle(locale, await loadBundle(locale));
  }
  if (addedTexts && !i18n.hasResourceBundle(locale, addedTexts.namespace)) {
    const { load, namespace } = addedTexts;
    i18n.addResourceBundle(locale, namespace, await load[locale]());
  }
  if (wanted !== locale) {
    return;
  }
  await i18n.changeLanguage(locale);
  globalThis.document?.documentElement.setAttribute("lang", locale);
};

let ready: Promise<unknown> | undefined;

export const initI18n = async (
  locale: Locale = detectLocale()
): Promise<I18n> => {
  ready ??= i18n.use(initReactI18next).init({
    defaultNS: "common",
    fallbackLng: SOURCE_LOCALE,
    interpolation: { escapeValue: false },
    lng: SOURCE_LOCALE,
    ns: NAMESPACES,
    resources: { [SOURCE_LOCALE]: de },
    returnNull: false,
    supportedLngs: [...LOCALES],
  });
  await ready;
  await applyLocale(locale);
  return i18n;
};

export const setLocale = async (locale: Locale): Promise<void> => {
  savedLocale.set(locale);
  await applyLocale(locale);
};

/** Current UI language as a core locale, outside React. */
export const currentLocale = (): Locale =>
  isLocale(i18n.language) ? i18n.language : SOURCE_LOCALE;

/** Current UI language as a core locale; re-renders on change. */
export const useLocale = (): Locale => {
  const { i18n: instance } = useTranslation();
  return isLocale(instance.language) ? instance.language : SOURCE_LOCALE;
};

export { useTranslation } from "react-i18next";
