import { describe, expect, test } from "bun:test";

import { kinshipTerm } from "..";
import type { Kinship } from "..";
import type { Sex } from "../../schema";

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

type Row = [
  up: number,
  down: number,
  sex: Sex,
  es: string,
  fr: string,
  pt: string,
];

const check = (rows: Row[], extra: Partial<Kinship> = {}) => {
  for (const [up, down, sex, es, fr, pt] of rows) {
    const kinship = kin(up, down, extra);
    expect([
      up,
      down,
      sex,
      kinshipTerm(kinship, { sex }, "es"),
      kinshipTerm(kinship, { sex }, "fr"),
      kinshipTerm(kinship, { sex }, "pt"),
    ]).toEqual([up, down, sex, es, fr, pt]);
  }
};

const via = (relation: "adopted" | "foster" | "guardian") => ({
  nonBiological: true,
  path: [{ direction: "up", familyId: "f", personId: "x", relation } as const],
});

describe("kinshipTerm in Spanish, French and Portuguese", () => {
  test("ancestors", () => {
    check([
      [1, 0, "M", "padre", "père", "pai"],
      [1, 0, "F", "madre", "mère", "mãe"],
      [1, 0, "U", "padre/madre", "parent", "pai/mãe"],
      [2, 0, "F", "abuela", "grand-mère", "avó"],
      [2, 0, "X", "abuelo/abuela", "grand-parent", "avô/avó"],
      [3, 0, "M", "bisabuelo", "arrière-grand-père", "bisavô"],
      [4, 0, "F", "tatarabuela", "arrière-arrière-grand-mère", "trisavó"],
      [5, 0, "M", "trastatarabuelo", "3× arrière-grand-père", "tetravô"],
      [6, 0, "M", "5.º abuelo", "4× arrière-grand-père", "pentavô"],
      [6, 0, "F", "5.ª abuela", "4× arrière-grand-mère", "pentavó"],
      [12, 0, "M", "11.º abuelo", "10× arrière-grand-père", "11.º avô"],
    ]);
  });

  test("descendants", () => {
    check([
      [0, 1, "M", "hijo", "fils", "filho"],
      [0, 1, "F", "hija", "fille", "filha"],
      [0, 1, "U", "hijo/hija", "enfant", "filho/filha"],
      [0, 2, "F", "nieta", "petite-fille", "neta"],
      [0, 2, "U", "nieto/nieta", "petit-enfant", "neto/neta"],
      [0, 3, "M", "bisnieto", "arrière-petit-fils", "bisneto"],
      [0, 4, "M", "tataranieto", "arrière-arrière-petit-fils", "trineto"],
      [0, 6, "F", "5.ª nieta", "4× arrière-petite-fille", "pentaneta"],
    ]);
  });

  test("siblings, uncles and nephews", () => {
    check([
      [1, 1, "M", "hermano", "frère", "irmão"],
      [1, 1, "F", "hermana", "sœur", "irmã"],
      [1, 1, "U", "hermano/hermana", "frère/sœur", "irmão/irmã"],
      [2, 1, "M", "tío", "oncle", "tio"],
      [2, 1, "F", "tía", "tante", "tia"],
      [3, 1, "F", "tía abuela", "grand-tante", "tia-avó"],
      [4, 1, "M", "tío bisabuelo", "arrière-grand-oncle", "tio-bisavô"],
      [1, 2, "F", "sobrina", "nièce", "sobrinha"],
      [1, 3, "M", "sobrino nieto", "petit-neveu", "sobrinho-neto"],
      [
        1,
        4,
        "F",
        "sobrina bisnieta",
        "arrière-petite-nièce",
        "sobrinha-bisneta",
      ],
    ]);
  });

  test("cousins and their generations", () => {
    check([
      [2, 2, "M", "primo", "cousin germain", "primo"],
      [2, 2, "F", "prima", "cousine germaine", "prima"],
      [
        2,
        2,
        "U",
        "primo/prima",
        "cousin germain/cousine germaine",
        "primo/prima",
      ],
      [
        3,
        3,
        "F",
        "prima segunda",
        "cousine issue de germains",
        "prima de 2.º grau",
      ],
      [4, 4, "M", "primo tercero", "cousin au 3e degré", "primo de 3.º grau"],
      [3, 2, "M", "tío segundo", "oncle au 2e degré", "tio de 2.º grau"],
      [
        2,
        3,
        "F",
        "sobrina segunda",
        "nièce au 2e degré",
        "sobrinha de 2.º grau",
      ],
      [
        4,
        2,
        "F",
        "tía abuela segunda",
        "grand-tante au 2e degré",
        "tia-avó de 2.º grau",
      ],
      [13, 13, "M", "primo 12.º", "cousin au 12e degré", "primo de 12.º grau"],
    ]);
  });

  test("half, adoptive and foster relatives", () => {
    check(
      [
        [1, 1, "M", "medio hermano", "demi-frère", "meio-irmão"],
        [1, 1, "F", "media hermana", "demi-sœur", "meia-irmã"],
      ],
      { half: true }
    );
    check(
      [
        [1, 0, "F", "madre adoptiva", "mère adoptive", "mãe adotiva"],
        [0, 1, "M", "hijo adoptivo", "fils adoptif", "filho adotivo"],
        [
          0,
          1,
          "U",
          "hijo adoptivo/hija adoptiva",
          "enfant adoptif",
          "filho adotivo/filha adotiva",
        ],
      ],
      via("adopted")
    );
    check(
      [[1, 0, "M", "padre de acogida", "père d’accueil", "pai de criação"]],
      via("foster")
    );
    check(
      [[1, 0, "M", "tutor/tutora", "tuteur/tutrice", "tutor/tutora"]],
      via("guardian")
    );
  });

  test("step relatives", () => {
    check(
      [
        [1, 0, "M", "padrastro", "beau-père", "padrasto"],
        [1, 0, "F", "madrastra", "belle-mère", "madrasta"],
        [0, 1, "F", "hijastra", "belle-fille", "enteada"],
        [1, 1, "M", "hermanastro", "quasi-frère", "irmão por afinidade"],
        [
          2,
          0,
          "F",
          "abuelastra",
          "grand-mère par alliance",
          "avó por afinidade",
        ],
        [
          3,
          0,
          "M",
          "bisabuelo político",
          "arrière-grand-père par alliance",
          "bisavô por afinidade",
        ],
      ],
      { kind: "step" }
    );
  });

  test("in-laws and partners", () => {
    check(
      [
        [1, 0, "F", "suegra", "belle-mère", "sogra"],
        [0, 1, "M", "yerno", "gendre", "genro"],
        [0, 1, "F", "nuera", "belle-fille", "nora"],
        [1, 1, "M", "cuñado", "beau-frère", "cunhado"],
        [
          2,
          0,
          "M",
          "abuelo político",
          "grand-père par alliance",
          "avô por afinidade",
        ],
        [2, 1, "F", "tía política", "tante par alliance", "tia por afinidade"],
        [
          2,
          1,
          "U",
          "tío/tía por afinidad",
          "oncle/tante par alliance",
          "tio/tia por afinidade",
        ],
      ],
      { kind: "in-law" }
    );
    check([[1, 1, "F", "concuñada", "belle-sœur", "concunhada"]], {
      kind: "in-law",
      viaPartnerOfA: true,
      viaPartnerOfB: true,
    });
    check(
      [
        [0, 0, "M", "esposo", "époux", "marido"],
        [0, 0, "F", "esposa", "épouse", "esposa"],
        [0, 0, "U", "cónyuge", "époux/épouse", "cônjuge"],
      ],
      { kind: "partner", partnerFamilyType: "marriage" }
    );
    check([[0, 0, "F", "pareja", "compagne", "companheira"]], {
      kind: "partner",
      partnerFamilyType: "partnership",
    });
  });
});
