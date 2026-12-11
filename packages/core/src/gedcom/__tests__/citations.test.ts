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

const VERSIONS: GedcomVersion[] = ["5.5.1", "7.0"];

/** A baptism entry used for the birth (first-hand) and the parentage. */
const ASSESSED = `0 HEAD
1 GEDC
2 VERS 7.0
0 @I1@ INDI
1 NAME Johann Gottlieb /Lindner/
1 BIRT
2 DATE 12 MAR 1758
2 SOUR @S1@
3 PAGE S. 112, Nr. 9
3 QUAY 3
3 _KIND ORIGINAL
3 _INFO PRIMARY
1 DEAT
2 DATE 30 AUG 1825
2 SOUR @S1@
3 PAGE S. 112, Nr. 9
3 QUAY 1
3 _KIND ORIGINAL
3 _INFO SECONDARY
1 FAMC @F1@
2 _SOUR @S1@
3 PAGE S. 112, Nr. 9
3 QUAY 2
3 _KIND ORIGINAL
0 @I2@ INDI
1 NAME Johann Gottfried /Lindner/
1 FAMS @F1@
0 @F1@ FAM
1 HUSB @I2@
1 CHIL @I1@
0 @S1@ SOUR
1 TITL Kirchenbuch Lindenthal, Taufen 1720–1790
0 TRLR
`;

describe("assessed citations", () => {
  test("uses of one entry share a citation, each with its informant", async () => {
    const { snapshot } = await importText(ASSESSED);
    expect(snapshot.citations.size).toBe(1);
    const [citation] = snapshot.citations.values();
    expect(citation).toMatchObject({ quality: null, sourceKind: "original" });
    const links = snapshot.citationLinksByCitation.get(citation?.id ?? "");
    expect(
      links?.map((link) => [link.targetKind, link.informant]).toSorted()
    ).toEqual([
      ["event", "primary"],
      ["event", "secondary"],
      ["family_child", null],
    ]);
    const tree = lookups(snapshot);
    const child = snapshot.childrenByFamily.get(tree.family("@F1@").id)?.[0];
    expect(child?.extensions).toBeNull();
  });

  test("survive export and import again", async () => {
    const first = await importText(ASSESSED);
    for (const version of VERSIONS) {
      const exported = exportGedcom(first.snapshot, { now: fixedNow, version });
      expect(exported.text).toContain("2 _SOUR @");
      expect(exported.text).toContain("3 QUAY 3");
      const second = await importBytes(exported.bytes);
      expect(describeTree(second.snapshot, xrefsOf(first.snapshot))).toEqual(
        describeTree(first.snapshot)
      );
    }
  });

  test("a plain SOUR under FAMC becomes a citation of the parentage", async () => {
    const { snapshot } = await importText(
      ASSESSED.replace("2 _SOUR @S1@", "2 SOUR @S1@")
    );
    const parentage = [...snapshot.citationLinksByCitation.values()]
      .flat()
      .filter((link) => link.targetKind === "family_child");
    expect(parentage).toHaveLength(1);
  });

  test("the QUAY of a file stays where nothing is answered", async () => {
    const { snapshot } = await importText(
      ASSESSED.replaceAll(/^3 _(?:KIND|INFO) .*\n/gmu, "")
    );
    expect(
      [...snapshot.citations.values()]
        .map((row) => row.quality ?? -1)
        .toSorted((a, b) => a - b)
    ).toEqual([1, 2, 3]);
  });

  test("an informant on one use keeps the file's QUAY for the others", async () => {
    // The birth is answered first (its QUAY worked out); death and
    // parentage still carry the file's QUAY 2 and join its citation.
    const { snapshot } = await importText(
      ASSESSED.replaceAll(/^3 _KIND .*\n/gmu, "").replace(
        "3 QUAY 1\n3 _INFO SECONDARY\n",
        "3 QUAY 2\n"
      )
    );
    expect([...snapshot.citations.values()].map((row) => row.quality)).toEqual([
      2,
    ]);
    const links = [...snapshot.citationLinksByCitation.values()].flat();
    expect(links.filter((link) => link.informant === "primary")).toHaveLength(
      1
    );
    expect(links).toHaveLength(3);
  });

  test("a _KIND Urahn does not know leaves the QUAY of the file", async () => {
    const { snapshot } = await importText(
      ASSESSED.replaceAll("_KIND ORIGINAL", "_KIND TRANSCRIPT").replaceAll(
        /^3 _INFO .*\n/gmu,
        ""
      )
    );
    expect(
      [...snapshot.citations.values()]
        .map((row) => row.quality ?? -1)
        .toSorted((a, b) => a - b)
    ).toEqual([1, 2, 3]);
  });
});
