import { describe, expect, test } from "bun:test";

import { kinshipTerm } from "..";
import type { Kinship } from "..";
import type { Sex } from "../../schema";
import { ordinal } from "../terms-en";

const kin = (
  up: number,
  down: number,
  extra: Partial<Kinship> = {}
): Kinship => ({
  commonAncestorIds: [],
  down,
  half: false,
  kind: "blood",
  nonBiological: false,
  partnerFamilyType: null,
  path: [],
  up,
  viaPartnerOfA: false,
  viaPartnerOfB: false,
  ...extra,
});

type Row = [up: number, down: number, sex: Sex, de: string, en: string];

const check = (rows: Row[], extra: Partial<Kinship> = {}) => {
  for (const [up, down, sex, de, en] of rows) {
    const kinship = kin(up, down, extra);
    expect([up, down, sex, kinshipTerm(kinship, { sex }, "de")]).toEqual([
      up,
      down,
      sex,
      de,
    ]);
    expect([up, down, sex, kinshipTerm(kinship, { sex }, "en")]).toEqual([
      up,
      down,
      sex,
      en,
    ]);
  }
};

const via = (relation: "adopted" | "foster" | "guardian") => ({
  nonBiological: true,
  path: [{ direction: "up", familyId: "f", personId: "x", relation } as const],
});

describe("kinshipTerm", () => {
  test("ancestors", () => {
    check([
      [1, 0, "M", "Vater", "father"],
      [1, 0, "F", "Mutter", "mother"],
      [1, 0, "X", "Elternteil", "parent"],
      [1, 0, "U", "Elternteil", "parent"],
      [2, 0, "M", "Großvater", "grandfather"],
      [2, 0, "F", "Großmutter", "grandmother"],
      [2, 0, "U", "Großelternteil", "grandparent"],
      [3, 0, "M", "Urgroßvater", "great-grandfather"],
      [3, 0, "F", "Urgroßmutter", "great-grandmother"],
      [3, 0, "X", "Urgroßelternteil", "great-grandparent"],
      [4, 0, "M", "Ururgroßvater", "2nd great-grandfather"],
      [4, 0, "F", "Ururgroßmutter", "2nd great-grandmother"],
      [5, 0, "M", "3×-Urgroßvater", "3rd great-grandfather"],
      [6, 0, "F", "4×-Urgroßmutter", "4th great-grandmother"],
      [13, 0, "U", "11×-Urgroßelternteil", "11th great-grandparent"],
      [23, 0, "M", "21×-Urgroßvater", "21st great-grandfather"],
    ]);
  });

  test("descendants", () => {
    check([
      [0, 1, "M", "Sohn", "son"],
      [0, 1, "F", "Tochter", "daughter"],
      [0, 1, "U", "Kind", "child"],
      [0, 2, "M", "Enkel", "grandson"],
      [0, 2, "F", "Enkelin", "granddaughter"],
      [0, 2, "X", "Enkelkind", "grandchild"],
      [0, 3, "M", "Urenkel", "great-grandson"],
      [0, 3, "F", "Urenkelin", "great-granddaughter"],
      [0, 4, "M", "Ururenkel", "2nd great-grandson"],
      [0, 5, "F", "3×-Urenkelin", "3rd great-granddaughter"],
      [0, 6, "U", "4×-Urenkelkind", "4th great-grandchild"],
    ]);
  });

  test("siblings", () => {
    check([
      [1, 1, "M", "Bruder", "brother"],
      [1, 1, "F", "Schwester", "sister"],
      [1, 1, "U", "Geschwisterteil", "sibling"],
    ]);
    check(
      [
        [1, 1, "M", "Halbbruder", "half-brother"],
        [1, 1, "F", "Halbschwester", "half-sister"],
        [1, 1, "X", "Halbgeschwisterteil", "half-sibling"],
      ],
      { half: true }
    );
  });

  test("uncles, aunts and their ancestors' siblings", () => {
    check([
      [2, 1, "M", "Onkel", "uncle"],
      [2, 1, "F", "Tante", "aunt"],
      [2, 1, "U", "Onkel/Tante", "uncle/aunt"],
      [3, 1, "M", "Großonkel", "great-uncle"],
      [3, 1, "F", "Großtante", "great-aunt"],
      [3, 1, "X", "Großonkel/Großtante", "great-uncle/great-aunt"],
      [4, 1, "M", "Urgroßonkel", "great-grand-uncle"],
      [4, 1, "F", "Urgroßtante", "great-grand-aunt"],
      [5, 1, "M", "Ururgroßonkel", "2nd great-grand-uncle"],
      [6, 1, "F", "3×-Urgroßtante", "3rd great-grand-aunt"],
    ]);
  });

  test("nephews, nieces and their descendants", () => {
    check([
      [1, 2, "M", "Neffe", "nephew"],
      [1, 2, "F", "Nichte", "niece"],
      [1, 2, "U", "Neffe/Nichte", "nephew/niece"],
      [1, 3, "M", "Großneffe", "grand-nephew"],
      [1, 3, "F", "Großnichte", "grand-niece"],
      [1, 4, "M", "Urgroßneffe", "great-grand-nephew"],
      [1, 5, "F", "Ururgroßnichte", "2nd great-grand-niece"],
      [1, 6, "M", "3×-Urgroßneffe", "3rd great-grand-nephew"],
    ]);
  });

  test("cousins of the same generation", () => {
    check([
      [2, 2, "M", "Cousin", "first cousin"],
      [2, 2, "F", "Cousine", "first cousin"],
      [2, 2, "U", "Cousin/Cousine", "first cousin"],
      [3, 3, "M", "Cousin 2. Grades", "second cousin"],
      [3, 3, "F", "Cousine 2. Grades", "second cousin"],
      [3, 3, "X", "Cousin/Cousine 2. Grades", "second cousin"],
      [4, 4, "M", "Cousin 3. Grades", "third cousin"],
      [5, 5, "F", "Cousine 4. Grades", "fourth cousin"],
      [12, 12, "M", "Cousin 11. Grades", "11th cousin"],
    ]);
  });

  test("removed cousins: German Onkel / Neffe n. Grades system", () => {
    check([
      // Parent's first cousin and first cousin's child.
      [3, 2, "M", "Onkel 2. Grades", "first cousin once removed"],
      [3, 2, "F", "Tante 2. Grades", "first cousin once removed"],
      [3, 2, "U", "Onkel/Tante 2. Grades", "first cousin once removed"],
      [2, 3, "M", "Neffe 2. Grades", "first cousin once removed"],
      [2, 3, "F", "Nichte 2. Grades", "first cousin once removed"],
      // Grandparent's first cousin and first cousin's grandchild.
      [4, 2, "M", "Großonkel 2. Grades", "first cousin twice removed"],
      [2, 4, "F", "Großnichte 2. Grades", "first cousin twice removed"],
      [5, 2, "F", "Urgroßtante 2. Grades", "first cousin 3 times removed"],
      [2, 5, "M", "Urgroßneffe 2. Grades", "first cousin 3 times removed"],
      // Parent's second cousin and second cousin's child.
      [4, 3, "M", "Onkel 3. Grades", "second cousin once removed"],
      [3, 4, "F", "Nichte 3. Grades", "second cousin once removed"],
      [5, 3, "F", "Großtante 3. Grades", "second cousin twice removed"],
      [3, 5, "M", "Großneffe 3. Grades", "second cousin twice removed"],
      [7, 4, "M", "Urgroßonkel 4. Grades", "third cousin 3 times removed"],
      [4, 8, "F", "Ururgroßnichte 4. Grades", "third cousin 4 times removed"],
      [9, 2, "M", "5×-Urgroßonkel 2. Grades", "first cousin 7 times removed"],
    ]);
  });

  test("half relationships beyond siblings", () => {
    check(
      [
        [2, 1, "M", "Halbonkel", "half-uncle"],
        [2, 1, "U", "Halbonkel/Halbtante", "half-uncle/half-aunt"],
        [1, 2, "F", "Halbnichte", "half-niece"],
        [2, 2, "F", "Halbcousine", "half first cousin"],
        [3, 3, "M", "Halbcousin 2. Grades", "half second cousin"],
        [3, 2, "F", "Halbtante 2. Grades", "half first cousin once removed"],
        [7, 1, "M", "Halb-4×-Urgroßonkel", "half-4th great-grand-uncle"],
      ],
      { half: true }
    );
  });

  test("partners follow the family type", () => {
    const married = { kind: "partner", partnerFamilyType: "marriage" } as const;
    check(
      [
        [0, 0, "M", "Ehemann", "husband"],
        [0, 0, "F", "Ehefrau", "wife"],
        [0, 0, "X", "Ehepartner", "spouse"],
      ],
      married
    );
    for (const partnerFamilyType of [
      "partnership",
      "civil_union",
      "unmarried",
      "unknown",
    ] as const) {
      check(
        [
          [0, 0, "M", "Partner", "partner"],
          [0, 0, "F", "Partnerin", "partner"],
          [0, 0, "U", "Partner/Partnerin", "partner"],
        ],
        { kind: "partner", partnerFamilyType }
      );
    }
  });

  test("in-laws", () => {
    check(
      [
        [1, 0, "M", "Schwiegervater", "father-in-law"],
        [1, 0, "F", "Schwiegermutter", "mother-in-law"],
        [1, 0, "U", "Schwiegerelternteil", "parent-in-law"],
        [2, 0, "F", "Schwiegergroßmutter", "grandmother-in-law"],
        [1, 1, "M", "Schwager", "brother-in-law"],
        [1, 1, "F", "Schwägerin", "sister-in-law"],
        [1, 1, "X", "Schwager/Schwägerin", "sibling-in-law"],
        [2, 1, "M", "Onkel (angeheiratet)", "uncle by marriage"],
        [2, 2, "F", "Cousine (angeheiratet)", "first cousin by marriage"],
      ],
      { kind: "in-law", viaPartnerOfA: true }
    );
    check(
      [
        [0, 1, "M", "Schwiegersohn", "son-in-law"],
        [0, 1, "F", "Schwiegertochter", "daughter-in-law"],
        [0, 1, "U", "Schwiegerkind", "child-in-law"],
        [1, 1, "M", "Schwager", "brother-in-law"],
        [2, 1, "F", "Tante (angeheiratet)", "aunt by marriage"],
        [1, 2, "M", "Neffe (angeheiratet)", "nephew by marriage"],
      ],
      { kind: "in-law", viaPartnerOfB: true }
    );
    check(
      [
        [1, 1, "M", "Schwippschwager", "brother-in-law"],
        [1, 1, "F", "Schwippschwägerin", "sister-in-law"],
      ],
      { kind: "in-law", viaPartnerOfA: true, viaPartnerOfB: true }
    );
  });

  test("step relationships", () => {
    check(
      [
        [1, 0, "M", "Stiefvater", "stepfather"],
        [1, 0, "F", "Stiefmutter", "stepmother"],
        [1, 0, "U", "Stiefelternteil", "stepparent"],
        [2, 0, "M", "Stiefgroßvater", "step-grandfather"],
        [0, 1, "M", "Stiefsohn", "stepson"],
        [0, 1, "F", "Stieftochter", "stepdaughter"],
        [0, 1, "X", "Stiefkind", "stepchild"],
        [0, 2, "F", "Stiefenkelin", "step-granddaughter"],
        [1, 1, "M", "Stiefbruder", "stepbrother"],
        [1, 1, "F", "Stiefschwester", "stepsister"],
        [1, 1, "U", "Stiefgeschwisterteil", "stepsibling"],
        [2, 1, "M", "Onkel", "uncle"],
      ],
      { kind: "step" }
    );
  });

  test("adoptive, foster and guardian links", () => {
    check(
      [
        [1, 0, "M", "Adoptivvater", "adoptive father"],
        [1, 0, "F", "Adoptivmutter", "adoptive mother"],
        [1, 0, "U", "Adoptivelternteil", "adoptive parent"],
        [0, 1, "M", "Adoptivsohn", "adopted son"],
        [0, 1, "F", "Adoptivtochter", "adopted daughter"],
        [0, 1, "X", "Adoptivkind", "adopted child"],
        [1, 1, "M", "Adoptivbruder", "adoptive brother"],
        [1, 1, "F", "Adoptivschwester", "adoptive sister"],
        [2, 0, "M", "Großvater", "grandfather"],
        [2, 2, "F", "Cousine", "first cousin"],
      ],
      via("adopted")
    );
    check(
      [
        [1, 0, "M", "Pflegevater", "foster father"],
        [1, 0, "F", "Pflegemutter", "foster mother"],
        [1, 0, "U", "Pflegeelternteil", "foster parent"],
        [0, 1, "M", "Pflegesohn", "foster son"],
        [0, 1, "F", "Pflegetochter", "foster daughter"],
        [0, 1, "U", "Pflegekind", "foster child"],
        [1, 1, "M", "Pflegebruder", "foster brother"],
      ],
      via("foster")
    );
    check(
      [
        [1, 0, "M", "Vormund", "guardian"],
        [1, 0, "F", "Vormund", "guardian"],
        [0, 1, "F", "Mündel", "ward"],
        [1, 1, "F", "Schwester", "sister"],
      ],
      via("guardian")
    );
  });

  test("self", () => {
    check([[0, 0, "F", "dieselbe Person", "same person"]], { kind: "self" });
  });

  test("ordinal suffixes", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101, 111].map(ordinal)).toEqual(
      [
        "1st",
        "2nd",
        "3rd",
        "4th",
        "11th",
        "12th",
        "13th",
        "21st",
        "22nd",
        "23rd",
        "101st",
        "111th",
      ]
    );
  });
});
