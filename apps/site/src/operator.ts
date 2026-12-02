/**
 * Who runs the site. The legal notice and the privacy policy are built from
 * this; a field left empty shows as a visible gap and the build warns.
 */
export interface Operator {
  city: string;
  country: { de: string; en: string };
  email: string;
  name: string;
  street: string;
  /** VAT identification number; empty when there is none. */
  vatId: string;
}

export const OPERATOR: Operator = {
  city: "01099 Dresden",
  country: { de: "Deutschland", en: "Germany" },
  email: "mail@manuel.fyi",
  name: "Manuel Dugué",
  street: "Görlitzer Straße 23",
  vatId: "DE272030502",
};

export const missingOperatorFields = (operator: Operator): string[] =>
  (["name", "street", "city", "email"] as const).filter(
    (field) => operator[field].trim() === ""
  );
