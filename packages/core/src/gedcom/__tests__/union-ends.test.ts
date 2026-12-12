import { describe, expect, test } from "bun:test";

import { unionEndOf, unionStartOf } from "../../snapshot/union";
import { exportGedcom } from "../index.ts";
import type { GedcomVersion } from "../index.ts";
import { fixedNow, importBytes, importText } from "./helpers.ts";

const COUPLES = `0 HEAD
1 GEDC
2 VERS 5.5.1
1 CHAR UTF-8
0 @I1@ INDI
1 NAME Anna /Berg/
0 @I2@ INDI
1 NAME Karl /Stein/
0 @I3@ INDI
1 NAME Jonas /Feld/
0 @F1@ FAM
1 HUSB @I2@
1 WIFE @I1@
1 MARR
2 DATE 1950
1 ANUL
2 DATE 1952
0 @F2@ FAM
1 HUSB @I3@
1 WIFE @I1@
1 _STAT Never Married
1 EVEN
2 TYPE Partnership
2 DATE 1960
1 EVEN
2 TYPE Separation
2 DATE 1971
0 TRLR
`;

const familyOf = (
  snapshot: Awaited<ReturnType<typeof importText>>["snapshot"],
  xref: string
): string => {
  const family = [...snapshot.families.values()].find(
    (entry) => entry.gedcomXref === xref
  );
  if (!family) {
    throw new Error(`no family ${xref}`);
  }
  return family.id;
};

const startAndEnd = (
  snapshot: Awaited<ReturnType<typeof importText>>["snapshot"],
  xref: string
) => {
  const id = familyOf(snapshot, xref);
  return [
    unionStartOf(snapshot, id)?.type,
    unionStartOf(snapshot, id)?.dateValue,
    unionEndOf(snapshot, id)?.type,
    unionEndOf(snapshot, id)?.dateValue,
  ];
};

describe("start and end of a union in GEDCOM (D-113)", () => {
  test("ANUL, a typed beginning and a typed separation are read as such", async () => {
    const { snapshot } = await importText(COUPLES);
    expect(startAndEnd(snapshot, "@F1@")).toEqual([
      "marriage",
      "1950",
      "annulment",
      "1952",
    ]);
    expect(startAndEnd(snapshot, "@F2@")).toEqual([
      "partnership",
      "1960",
      "separation",
      "1971",
    ]);
  });

  test.each<GedcomVersion>(["5.5.1", "7.0"])(
    "export to %s writes ANUL and EVEN with TYPE, and reads back the same",
    async (version) => {
      const first = await importText(COUPLES);
      const exported = exportGedcom(first.snapshot, { now: fixedNow, version });
      expect(exported.text).toContain("1 ANUL\n2 DATE 1952");
      expect(exported.text).toContain(
        "1 EVEN\n2 TYPE Partnership\n2 DATE 1960"
      );
      expect(exported.text).toContain("1 EVEN\n2 TYPE Separation\n2 DATE 1971");
      const second = await importBytes(exported.bytes);
      expect(startAndEnd(second.snapshot, "@F1@")).toEqual(
        startAndEnd(first.snapshot, "@F1@")
      );
      expect(startAndEnd(second.snapshot, "@F2@")).toEqual(
        startAndEnd(first.snapshot, "@F2@")
      );
    }
  );
});
