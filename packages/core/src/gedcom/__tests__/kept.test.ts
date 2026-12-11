import { describe, expect, test } from "bun:test";

import { getColumns } from "drizzle-orm";

import { DOMAIN_TABLES } from "../../store/tables.ts";
import { exportGedcom, keptDetails, removeKeptDetails } from "../index.ts";
import { EXTENSION_TABLES } from "../kept.ts";
import { AHNENBLATT_GED } from "./fixtures/ahnenblatt.ts";
import { FAMILY_HISTORIAN_GED } from "./fixtures/family-historian.ts";
import { FAMILY_TREE_MAKER_GED } from "./fixtures/family-tree-maker.ts";
import { GEDCOM_SEVEN_GED } from "./fixtures/gedcom-seven.ts";
import { GRAMPS_GED } from "./fixtures/gramps.ts";
import { WEBTREES_GED } from "./fixtures/webtrees.ts";
import { fixedNow, importBytes, importText } from "./helpers.ts";

const FIXTURES: [string, string][] = [
  ["Family Historian 5.5.1", FAMILY_HISTORIAN_GED],
  ["Family Tree Maker 5.5.1", FAMILY_TREE_MAKER_GED],
  ["GEDCOM 7.0", GEDCOM_SEVEN_GED],
  ["Ahnenblatt 5.5.1", AHNENBLATT_GED],
  ["Gramps 5.5.1", GRAMPS_GED],
  ["webtrees 5.5.1", WEBTREES_GED],
];

describe("details kept without being shown", () => {
  test("every table with an extensions column is looked at", () => {
    const withExtensions = DOMAIN_TABLES.filter(
      (table) => "extensions" in getColumns(table)
    );
    expect(EXTENSION_TABLES.map(([table]) => table)).toEqual(withExtensions);
  });

  test.each(FIXTURES)(
    "%s: the project names what the import summary named",
    async (_name, text) => {
      const { report, snapshot } = await importText(text);
      expect(keptDetails(snapshot)).toEqual(report.preservedTags);
    }
  );

  test.each(FIXTURES)(
    "%s: removing them leaves what Urahn reads",
    async (_name, text) => {
      const { snapshot, store } = await importText(text);
      await store.write((tx) => {
        removeKeptDetails(tx, snapshot);
      });
      const after = await store.snapshot();
      expect(keptDetails(after)).toEqual({});
      expect(after.persons.size).toBe(snapshot.persons.size);
      expect(after.events.size).toBe(snapshot.events.size);
      // A file written now reads back with nothing kept, and nothing Urahn
      // shows got lost on the way.
      const written = exportGedcom(after, { now: fixedNow, version: "7.0" });
      const again = await importBytes(written.bytes);
      expect(again.report.preservedTags).toEqual({});
      expect(again.snapshot.persons.size).toBe(snapshot.persons.size);
    }
  );

  test("what Urahn reads and writes back as it was stays", async () => {
    const { snapshot, store } = await importText(`0 HEAD
1 GEDC
2 VERS 5.5.1
0 @I1@ INDI
1 NAME Max /Muster/
1 REFN 12
2 TYPE Ortsfamilienbuch
1 _APID 1,7602::1
1 BIRT
2 PLAC Musterstadt
3 _XYZ etwas
0 @F1@ FAM
1 HUSB @I1@
1 _STAT Partners
0 @U1@ SUBM
1 NAME Kuno Tannfeld
`);
    expect(keptDetails(snapshot)).toEqual({ _APID: 1, _XYZ: 1, SUBM: 1 });
    await store.write((tx) => {
      removeKeptDetails(tx, snapshot);
    });
    const after = await store.snapshot();
    const { text } = exportGedcom(after, { now: fixedNow, version: "5.5.1" });
    expect(text).toContain("1 REFN 12\n2 TYPE Ortsfamilienbuch\n");
    expect(text).toContain("1 _STAT Partners\n");
    expect(text).toContain("2 PLAC Musterstadt\n");
    expect(text).not.toContain("_APID");
    expect(text).not.toContain("_XYZ");
    expect(text).not.toContain("Kuno Tannfeld");
  });
});
