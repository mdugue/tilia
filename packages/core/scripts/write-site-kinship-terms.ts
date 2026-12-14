/**
 * Writes the kinship terms of the site's calculators in Spanish, French and
 * Portuguese (`apps/site/src/kinship-terms.ts`) from tree-utile, the same
 * terminologies the app uses. The site has no dependencies, so it gets a
 * table instead of the library. Dev-time only:
 *
 *   bun packages/core/scripts/write-site-kinship-terms.ts
 */
import path from "node:path";

import { term } from "tree-utile/terms";
import { es } from "tree-utile/terms/es";
import { fr } from "tree-utile/terms/fr";
import { pt } from "tree-utile/terms/pt";
import { parse } from "tree-utile/type";

const TERMINOLOGIES = { es, fr, pt } as const;
/** The calculators go up and down at most this many generations. */
const MOST = 8;
/** The generations back of the "great-grandparents" calculator. */
const MOST_BACK = 12;
const STYLE = { generations: "count" } as const;

/**
 * The path from one person to the other, `up` generations to the shared
 * ancestors and `down` from them, ending in a man (`M`) or a woman (`F`).
 */
const pathOf = (up: number, down: number, sex: "F" | "M"): string => {
  const male = sex === "M";
  if (up === 0) {
    return `${"C".repeat(down - 1)}${male ? "S" : "D"}`;
  }
  if (down === 0) {
    return `${"P".repeat(up - 1)}${male ? "F" : "M"}`;
  }
  if (down === 1) {
    return `${"P".repeat(up - 1)}${male ? "B" : "Z"}`;
  }
  return `${"P".repeat(up - 1)}B${"C".repeat(down - 2)}${male ? "S" : "D"}`;
};

/** The parents of a generation, in the plural: "bisabuelos". */
const PLURALS = {
  es: (word: string) => `${word}s`,
  fr: (word: string) =>
    word
      .replace(/grand-père$/u, "grands-parents")
      .replace(/^père$/u, "parents"),
  pt: (word: string) => `${word}s`,
} as const;

const LOCALES = ["es", "fr", "pt"] as const;

const terms = Object.fromEntries(
  LOCALES.map((locale) => {
    const terminology = TERMINOLOGIES[locale];
    const kin: Record<string, string> = {};
    for (let up = 0; up <= MOST; up += 1) {
      for (let down = 0; down <= MOST; down += 1) {
        if (up + down > 0) {
          for (const sex of ["M", "F"] as const) {
            kin[`${up}.${down}.${sex}`] = term(
              parse(pathOf(up, down, sex)),
              terminology,
              STYLE
            ).text;
          }
        }
      }
    }
    const back = Array.from({ length: MOST_BACK }, (_, index) =>
      PLURALS[locale](
        term(parse(`${"P".repeat(index)}F`), terminology, STYLE).text
      )
    );
    return [locale, { back, kin }];
  })
);

const target = path.join(
  import.meta.dir,
  "..",
  "..",
  "..",
  "apps/site/src/kinship-terms.ts"
);
const source = `/**
 * Kinship terms in Spanish, French and Portuguese for the calculators of the
 * lexicon, written from tree-utile by
 * \`packages/core/scripts/write-site-kinship-terms.ts\`. Do not edit by hand.
 *
 * \`kin\` is keyed \`<up>.<down>.<M|F>\`: generations up to the shared
 * ancestors, down from them, and the sex of the other person. \`back[n]\` names
 * the parents n + 1 generations back, in the plural.
 */
export const KINSHIP_TERMS: Readonly<
  Record<
    "es" | "fr" | "pt",
    { back: readonly string[]; kin: Readonly<Record<string, string>> }
  >
> = ${JSON.stringify(terms, null, 2)};
`;
await Bun.write(target, source);
console.info("Wrote apps/site/src/kinship-terms.ts");
