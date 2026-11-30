import { createLocalStorage } from "@ui-sdk/core";
import { createInstance } from "i18next";
import type { i18n as I18n } from "i18next";
import { initReactI18next, useTranslation } from "react-i18next";

import { de } from "./locales/de";
import { en } from "./locales/en";

export const LOCALES = ["de", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export const resources = { de, en } as const;
export const NAMESPACES: string[] = Object.keys(de);

const savedLocale = createLocalStorage("tilia.locale");

export const isLocale = (value: unknown): value is Locale =>
  LOCALES.some((locale) => locale === value);

/** Saved choice, else the system language, else German. */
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
  return "de";
};

export const i18n: I18n = createInstance();

let ready: Promise<unknown> | undefined;

export const initI18n = async (
  locale: Locale = detectLocale()
): Promise<I18n> => {
  ready ??= i18n.use(initReactI18next).init({
    defaultNS: "common",
    fallbackLng: "de",
    interpolation: { escapeValue: false },
    lng: locale,
    ns: NAMESPACES,
    resources,
    returnNull: false,
  });
  await ready;
  globalThis.document?.documentElement.setAttribute("lang", i18n.language);
  return i18n;
};

export const setLocale = async (locale: Locale): Promise<void> => {
  savedLocale.set(locale);
  await i18n.changeLanguage(locale);
  globalThis.document?.documentElement.setAttribute("lang", locale);
};

/** Current UI language as a core locale (`de` | `en`); re-renders on change. */
export const useLocale = (): Locale => {
  const { i18n: instance } = useTranslation();
  return isLocale(instance.language) ? instance.language : "de";
};

export { useTranslation } from "react-i18next";
