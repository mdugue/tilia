import { family, person } from "./dsl";
import type { ShowcaseModule } from "./dsl";

/*
 * Same-sex couples with and without children, and persons whose sex is
 * recorded as X (diverse) or U (unknown).
 */

const L = "leipzig";
const S = "stuttgart";
const B = "berlin";

export const couples: ShowcaseModule = {
  cases: [
    {
      demonstrates:
        "Registered civil union of two women. Lea is Petra's biological daughter and was adopted by Andrea (relations biological / adopted).",
      family: "ssCivil",
      id: "civil-union-child",
      kinship: [
        { from: "petra", term: "Lebenspartnerin", to: "andreaSo" },
        { from: "leaHa", term: "Adoptivmutter", to: "andreaSo" },
        { from: "clara", term: "Cousine", to: "leaHa" },
      ],
      lookAt: "Person Petra Hartmann → Familie; Stammbaum (zwei Mütter)",
      persons: ["petra", "andreaSo", "leaHa"],
      title: "Civil union with one biological parent",
    },
    {
      demonstrates:
        "Marriage of two men with a jointly adopted child (relation „adopted“ to both partners).",
      family: "ssMarriage",
      id: "marriage-adopted-child",
      kinship: [
        { from: "danielK", term: "Ehemann", to: "miguelSa" },
        { from: "noahK", term: "Adoptivvater", to: "danielK" },
      ],
      lookAt: "Person Daniel Keller → Familie",
      persons: ["danielK", "miguelSa", "noahK"],
      title: "Same-sex marriage with an adopted child",
    },
    {
      demonstrates:
        "Two women who shared a household for forty years: a partnership without children and without a marriage event.",
      family: "ssHistoric",
      id: "partnership-no-children",
      kinship: [{ from: "elisabethRo", term: "Partnerin", to: "hannaVo" }],
      lookAt: "Person Dr. Elisabeth Roth → Familie",
      persons: ["elisabethRo", "hannaVo"],
      title: "Same-sex partnership without children",
    },
    {
      demonstrates:
        "A person whose sex is recorded as X (diverse), in a partnership. Kinship terms fall back to neutral forms.",
      family: "ssDiverse",
      id: "sex-x",
      lookAt: "Person Alex Keller; Verwandtschaft Clara ↔ Alex",
      persons: ["alexK", "robinMa"],
      title: "Partner with sex X",
    },
  ],
  families: [
    family("kl2", "andreasK", "monikaSch", "8.9.1984", ["danielK", "alexK"], {
      at: S,
    }),
    family(
      "ssCivil",
      "petra",
      "andreaSo",
      "3.9.2004",
      [{ key: "leaHa", r2: "adopted" }],
      { at: L, type: "civil_union" }
    ),
    family(
      "ssMarriage",
      "danielK",
      "miguelSa",
      "25.5.2019",
      [{ key: "noahK", r1: "adopted", r2: "adopted" }],
      { at: B }
    ),
    family("ssHistoric", "elisabethRo", "hannaVo", null, [], {
      type: "partnership",
    }),
    family("ssDiverse", "alexK", "robinMa", null, [], { type: "partnership" }),
  ],
  home: L,
  persons: [
    person("andreaSo", "F", "Andrea", "Sommer", "12.10.1963", undefined, {
      living: true,
      occ: "Buchhändlerin",
    }),
    person("leaHa", "F", "Lea", "Hartmann", "23.2.1995", undefined, {
      living: true,
    }),
    person("monikaSch", "F", "Monika", "Schulz", "4.4.1960", undefined, {
      at: S,
      living: true,
    }),
    person("danielK", "M", "Daniel", "Keller", "19.6.1985", undefined, {
      at: S,
      living: true,
      occ: "Softwareentwickler",
    }),
    person("alexK", "X", "Alex", "Keller", "7.1.1990", undefined, {
      at: S,
      living: true,
    }),
    person("robinMa", "F", "Robin", "Maier", "15.3.1989", undefined, {
      at: S,
      living: true,
    }),
    person("miguelSa", "M", "Miguel", "Santos", "2.8.1987", undefined, {
      at: "portoAlegre",
      culture: "br",
      living: true,
      occ: "Arzt",
    }),
    person("noahK", "M", "Noah", "Keller", "11.11.2020", undefined, {
      at: B,
      living: true,
      priv: true,
    }),
    person("elisabethRo", "F", "Elisabeth", "Roth", "3.3.1890", "9.9.1971", {
      occ: "Kinderärztin",
      prefix: "Dr.",
    }),
    person("hannaVo", "F", "Hanna", "Voigt", "21.12.1893", "2.6.1968", {
      occ: "Fotografin",
    }),
  ],
  topic: "couples",
};
