import type { AddedTexts } from "@urahn/ui/extension";

/** What only Atelier says; `t("atelier:find.title")`. */
export const texts: AddedTexts = {
  load: {
    de: async () => {
      const { de } = await import("./locales/de");
      return de;
    },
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
  },
  namespace: "atelier",
};
