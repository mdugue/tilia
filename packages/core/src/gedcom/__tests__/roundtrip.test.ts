import { describe, expect, test } from "bun:test";

import { exportGedcom } from "../index.ts";
import type { GedcomVersion } from "../index.ts";
import { AHNENBLATT_GED } from "./fixtures/ahnenblatt.ts";
import { FAMILY_HISTORIAN_GED } from "./fixtures/family-historian.ts";
import { FAMILY_TREE_MAKER_GED } from "./fixtures/family-tree-maker.ts";
import { GEDCOM_SEVEN_GED } from "./fixtures/gedcom-seven.ts";
import { GRAMPS_GED } from "./fixtures/gramps.ts";
import { WEBTREES_GED } from "./fixtures/webtrees.ts";
import {
  describeTree,
  fixedNow,
  importBytes,
  importText,
  tagsOf,
  xrefsOf,
} from "./helpers.ts";

const FIXTURES: [string, string][] = [
  ["Family Historian 5.5.1", FAMILY_HISTORIAN_GED],
  ["Family Tree Maker 5.5.1", FAMILY_TREE_MAKER_GED],
  ["GEDCOM 7.0", GEDCOM_SEVEN_GED],
  ["Ahnenblatt 5.5.1", AHNENBLATT_GED],
  ["Gramps 5.5.1", GRAMPS_GED],
  ["webtrees 5.5.1", WEBTREES_GED],
];
const VERSIONS: GedcomVersion[] = ["5.5.1", "7.0"];
const CASES = FIXTURES.flatMap(([name, text]) =>
  VERSIONS.map((version): [string, GedcomVersion, string] => [
    name,
    version,
    text,
  ])
);

/** A detour through 5.5.1 adds the submitter record that version requires. */
const withoutSubmitterStub = (text: string): string =>
  text
    .replace("1 SUBM @SUBM1@\n", "")
    .replace("0 @SUBM1@ SUBM\n1 NAME Urahn\n", "");

describe("GEDCOM round trip", () => {
  test.each(CASES)(
    "%s -> %s: re-import yields the same tree",
    async (_name, version, text) => {
      const first = await importText(text);
      const exported = exportGedcom(first.snapshot, { now: fixedNow, version });
      const second = await importBytes(exported.bytes);
      expect(second.report.version).toBe(version);
      expect(describeTree(second.snapshot, xrefsOf(first.snapshot))).toEqual(
        describeTree(first.snapshot)
      );
    }
  );

  test.each(CASES)(
    "%s -> %s: export is a fixed point after one cycle",
    async (_name, version, text) => {
      const first = await importText(text);
      const exported = exportGedcom(first.snapshot, { now: fixedNow, version });
      const second = await importBytes(exported.bytes);
      const again = exportGedcom(second.snapshot, { now: fixedNow, version });
      expect(again.text).toBe(exported.text);
      expect(again.bytes).toEqual(exported.bytes);
    }
  );

  test.each(CASES)(
    "%s -> %s: every preserved extension tag is written back",
    async (_name, version, text) => {
      const first = await importText(text);
      const exported = exportGedcom(first.snapshot, { now: fixedNow, version });
      const written = tagsOf(exported.records);
      const preserved = Object.keys(first.report.preservedTags);
      expect(preserved.length).toBeGreaterThan(0);
      const missing = preserved.filter(
        (tag) => !(written.has(tag) || written.has(`_${tag}`))
      );
      expect(missing).toEqual([]);
    }
  );

  test.each(FIXTURES)(
    "%s: a cycle through the other version keeps all mapped data",
    async (_name, text) => {
      const first = await importText(text);
      const home = first.report.version;
      const other: GedcomVersion = home === "7.0" ? "5.5.1" : "7.0";
      const there = exportGedcom(first.snapshot, {
        now: fixedNow,
        version: other,
      });
      const second = await importBytes(there.bytes);
      const back = exportGedcom(second.snapshot, {
        now: fixedNow,
        version: home,
      });
      const third = await importBytes(back.bytes);
      expect(third.report.version).toBe(home);
      expect(describeTree(third.snapshot, xrefsOf(first.snapshot))).toEqual(
        describeTree(first.snapshot)
      );
      const direct = exportGedcom(first.snapshot, {
        now: fixedNow,
        version: home,
      });
      const comparable =
        home === "7.0" ? withoutSubmitterStub(back.text) : back.text;
      expect(comparable).toBe(direct.text);
    }
  );
});
