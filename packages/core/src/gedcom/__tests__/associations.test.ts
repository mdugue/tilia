import { describe, expect, test } from "bun:test";

import { exportGedcom } from "../index.ts";
import type { GedcomVersion } from "../index.ts";
import {
  describeTree,
  fixedNow,
  importBytes,
  importText,
  lookups,
  xrefsOf,
} from "./helpers.ts";

const HEADER = "0 HEAD\n1 GEDC\n2 VERS 5.5.1\n1 CHAR UTF-8\n";
const HEADER_7 = "0 HEAD\n1 GEDC\n2 VERS 7.0\n";
const VERSIONS: GedcomVersion[] = ["5.5.1", "7.0"];

const expectStable = async (text: string): Promise<void> => {
  const first = await importText(text);
  for (const version of VERSIONS) {
    const exported = exportGedcom(first.snapshot, { now: fixedNow, version });
    const second = await importBytes(exported.bytes);
    expect(describeTree(second.snapshot, xrefsOf(first.snapshot))).toEqual(
      describeTree(first.snapshot)
    );
    const again = exportGedcom(second.snapshot, { now: fixedNow, version });
    expect(again.text).toBe(exported.text);
  }
};

/** Ties as "Der Ahnenforscher" and similar programs write them. */
const TIES_551 = `${HEADER}0 @I1@ INDI
1 NAME Anna /Berger/
1 ASSO @I2@
2 RELA Pate
1 ASSO @I3@
2 RELA Pflegekind
2 NOTE seit 1921 im Haus
1 ASSO @I9@
2 RELA Freund
0 @I2@ INDI
1 NAME Karl /Vogt/
0 @I3@ INDI
1 NAME Emil /Roth/
0 TRLR
`;

const TIES_7 = `${HEADER_7}0 @I1@ INDI
1 NAME Anna /Berger/
1 ASSO @I2@
2 ROLE GODP
1 ASSO @I3@
2 ROLE OTHER
3 PHRASE Vormund
1 ASSO @VOID@
2 PHRASE Frau Lehmann
2 ROLE NGHBR
0 @I2@ INDI
1 NAME Karl /Vogt/
0 @I3@ INDI
1 NAME Emil /Roth/
0 TRLR
`;

describe("ties between persons (INDI.ASSO)", () => {
  test("5.5.1: RELA in the file's words, other substructures kept", async () => {
    const { snapshot } = await importText(TIES_551);
    const tree = lookups(snapshot);
    const anna = tree.person("@I1@");
    expect(snapshot.associationsByPerson.get(anna.id)).toMatchObject([
      {
        associateId: tree.person("@I2@").id,
        extensions: null,
        role: "godparent",
        roleDetail: "Pate",
        sortOrder: 0,
      },
      {
        associateId: tree.person("@I3@").id,
        extensions: [{ tag: "NOTE", value: "seit 1921 im Haus" }],
        role: "other",
        roleDetail: "Pflegekind",
        sortOrder: 1,
      },
    ]);
    expect(
      snapshot.associationsByAssociate.get(tree.person("@I3@").id)
    ).toHaveLength(1);
    // A pointer to no person stays as the file wrote it.
    expect(anna.extensions).toEqual([
      {
        children: [{ tag: "RELA", value: "Freund" }],
        pointer: "@I9@",
        tag: "ASSO",
      },
    ]);
  });

  test("a godparent without a baptism is a tie, with one it joins it", async () => {
    const { snapshot } = await importText(
      TIES_551.replace("1 ASSO @I2@", "1 BAPM\n2 DATE 1900\n1 ASSO @I2@")
    );
    const tree = lookups(snapshot);
    const ties = snapshot.associationsByPerson.get(tree.person("@I1@").id);
    expect(ties?.map((tie) => tie.roleDetail)).toEqual(["Pflegekind"]);
  });

  test("7.0: ROLE with PHRASE, a void pointer is kept", async () => {
    const { snapshot } = await importText(TIES_7);
    const tree = lookups(snapshot);
    const anna = tree.person("@I1@");
    expect(snapshot.associationsByPerson.get(anna.id)).toMatchObject([
      { role: "godparent", roleDetail: null },
      { role: "other", roleDetail: "Vormund" },
    ]);
    expect(anna.extensions).toHaveLength(1);
  });

  test("a RELA beside a ROLE is kept, the ROLE gives the role", async () => {
    const { snapshot } = await importText(`${HEADER_7}0 @I1@ INDI
1 NAME Anna /Berger/
1 ASSO @I2@
2 RELA Nachbarin
2 ROLE FRIEND
0 @I2@ INDI
1 NAME Karl /Vogt/
0 TRLR
`);
    const anna = lookups(snapshot).person("@I1@");
    expect(snapshot.associationsByPerson.get(anna.id)).toMatchObject([
      { extensions: [{ tag: "RELA", value: "Nachbarin" }], role: "friend" },
    ]);
  });

  test("both versions write the ties", async () => {
    const { snapshot } = await importText(TIES_551);
    const old = exportGedcom(snapshot, { now: fixedNow, version: "5.5.1" });
    expect(old.text).toContain("1 ASSO @I2@\n2 RELA Pate\n");
    expect(old.text).toContain(
      "1 ASSO @I3@\n2 RELA Pflegekind\n2 NOTE seit 1921 im Haus\n"
    );
    const modern = exportGedcom(snapshot, { now: fixedNow, version: "7.0" });
    expect(modern.text).toContain("1 ASSO @I2@\n2 ROLE GODP\n3 PHRASE Pate\n");
    expect(modern.text).toContain(
      "1 ASSO @I3@\n2 ROLE OTHER\n3 PHRASE Pflegekind\n"
    );
  });

  test("round trip", async () => {
    await expectStable(TIES_551);
    await expectStable(TIES_7);
  });
});
