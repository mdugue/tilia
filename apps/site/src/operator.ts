import type { SiteLocale } from "./content/types";

/** Who runs the site. Legal notice and privacy policy are built from this. */
export interface Operator {
  city: string;
  country: Readonly<Record<SiteLocale, string>>;
  email: string;
  name: string;
  street: string;
  /** VAT identification number; empty when there is none. */
  vatId: string;
}

export const OPERATOR: Operator = {
  city: "01099 Dresden",
  country: {
    de: "Deutschland",
    en: "Germany",
    es: "Alemania",
    fr: "Allemagne",
    pt: "Alemanha",
  },
  email: "hello@urahn.app",
  name: "Manuel Dugué",
  street: "Görlitzer Straße 23",
  vatId: "DE272030502",
};

/** What a legal notice cannot do without; the build refuses a gap. */
export const missingOperatorFields = (operator: Operator): string[] =>
  (["name", "street", "city", "email"] as const).filter(
    (field) => operator[field].trim() === ""
  );
