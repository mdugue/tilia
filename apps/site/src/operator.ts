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
}

export const OPERATOR: Operator = {
  city: "",
  country: { de: "Deutschland", en: "Germany" },
  email: "",
  name: "Manuel Dugué",
  street: "",
};

export const missingOperatorFields = (operator: Operator): string[] =>
  (["name", "street", "city", "email"] as const).filter(
    (field) => operator[field].trim() === ""
  );
