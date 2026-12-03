import { describe, expect, test } from "bun:test";

import {
  hasMediaFile,
  importMedia,
  supplyMissingMedia,
  waitingMedia,
} from "../../media/service";
import { runSanityChecks } from "../../sanity";
import { jdnOfDate } from "../../sanity/context";
import { isTreatedAsLiving } from "../../snapshot/living";
import { displayName, formatName, primaryName } from "../../snapshot/selectors";
import { updatePerson } from "../../store/commands";
import { setSurnamePrefixSplit } from "../../store/surname-prefixes";
import { createMemoryMediaStore } from "../../testing";
import { exportGedcom } from "../index.ts";
import {
  encode,
  fixedNow,
  importBytes,
  importText,
  lookups,
} from "./helpers.ts";

/** What a file of Family Tree Maker for Windows looks like (2026). */
const FTM = `0 HEAD
1 GEDC
2 VERS 5.5.1
2 FORM LINEAGE-LINKED
1 CHAR UTF-8
1 SOUR FTM
0 @I1@ INDI
1 NAME Carl /von Reuth/
1 SEX M
1 TITL Graf\u0000\u0000\u0000
1 BIRT
2 DATE 5 SEP 1872
2 PLAC Berlin
1 EVEN
2 TYPE Identifier Number
2 PLAC 2
1 EVEN
2 TYPE Umzug
2 DATE 1900
2 PLAC Potsdam
1 EVEN
2 TYPE Wehrdienst
2 PLAC Verdun
1 _PHOTO @M1@
1 OBJE @M1@
1 FAMC @F1@
0 @I2@ INDI
1 NAME Werner /von der Reuth/
1 SEX M
1 FAMS @F1@
1 FAMC @F2@
0 @I3@ INDI
1 NAME Anna /De Jong/
1 SEX F
1 FAMS @F1@
0 @I4@ INDI
1 NAME Ernst /von Reuth/
2 SURN von Reuth
1 FAMS @F2@
0 @F1@ FAM
1 HUSB @I2@
1 WIFE @I3@
1 CHIL @I1@
0 @F2@ FAM
1 HUSB @I4@
1 CHIL @I2@
0 @M1@ OBJE
1 FILE I:\\Bilder\\Carl 1890.JPG
2 FORM jpg
2 TITL Carl um 1890
0 TRLR
`;

describe("import: habits of Family Tree Maker", () => {
  test("padding of NUL bytes is removed", async () => {
    const { report, snapshot } = await importText(FTM);
    const title = [...snapshot.events.values()].find(
      (event) => event.type === "title"
    );
    expect(title?.value).toBe("Graf");
    expect(report.warnings).toEqual([
      { line: 1, message: "3 control character(s) were removed" },
    ]);
    const { text } = exportGedcom(snapshot, {
      now: fixedNow,
      version: "5.5.1",
    });
    expect(text).not.toContain("\u0000");
  });

  test("the PLAC of an undated fact is what the fact says", async () => {
    const { snapshot } = await importText(FTM);
    const tree = lookups(snapshot);
    const events = tree.eventsOf("@I1@");
    const number = events.find(
      (event) => event.customLabel === "Identifier Number"
    );
    const move = events.find((event) => event.customLabel === "Umzug");
    expect(number).toMatchObject({
      customLabel: "Identifier Number",
      placeId: null,
      value: "2",
    });
    expect(snapshot.places.get(move?.placeId ?? "")?.name).toBe("Potsdam");
    expect([...snapshot.places.values()].map((place) => place.name)).toEqual([
      "Berlin",
      "Potsdam",
      "Verdun",
    ]);
  });

  test("another program's undated place stays a place", async () => {
    const { snapshot } = await importText(FTM.replace("1 SOUR FTM\n", ""));
    expect([...snapshot.places.values()].map((place) => place.name)).toContain(
      "2"
    );
  });

  test("particles are split from the surname, unless told otherwise", async () => {
    const { report, snapshot, store } = await importText(FTM);
    const tree = lookups(snapshot);
    const nameOf = (xref: string) => {
      const name = primaryName(snapshot, tree.person(xref).id);
      return [name?.surnamePrefix ?? null, name?.surname ?? null];
    };
    expect(nameOf("@I1@")).toEqual(["von", "Reuth"]);
    expect(nameOf("@I2@")).toEqual(["von der", "Reuth"]);
    // A capital makes the word part of the name; pieces the file names win.
    expect(nameOf("@I3@")).toEqual([null, "De Jong"]);
    expect(nameOf("@I4@")).toEqual([null, "von Reuth"]);
    expect(displayName(snapshot, tree.person("@I1@").id)).toBe(
      "Carl von Reuth"
    );
    expect(displayName(snapshot, tree.person("@I1@").id, "surname-first")).toBe(
      "Reuth, Carl von"
    );
    expect(report.splitSurnameIds).toHaveLength(2);

    await setSurnamePrefixSplit(store, report.splitSurnameIds, false);
    const joined = await store.snapshot();
    expect(primaryName(joined, tree.person("@I2@").id)).toMatchObject({
      surname: "von der Reuth",
      surnamePrefix: null,
    });
    await setSurnamePrefixSplit(store, report.splitSurnameIds, true);
    const again = await store.snapshot();
    expect(primaryName(again, tree.person("@I2@").id)).toMatchObject({
      soundexSurname: primaryName(snapshot, tree.person("@I2@").id)
        ?.soundexSurname,
      surname: "Reuth",
      surnamePrefix: "von der",
    });

    const kept = await importText(FTM, { splitSurnamePrefixes: false });
    expect(kept.report.splitSurnameIds).toEqual([]);
    expect(
      primaryName(kept.snapshot, lookups(kept.snapshot).person("@I1@").id)
        ?.surname
    ).toBe("von Reuth");
  });

  test("without a home person, the one with the most relatives is it", async () => {
    const { report, snapshot } = await importText(FTM);
    // Carl has three ancestors; his father has one and one descendant.
    expect(report.homePersonId).toBe(lookups(snapshot).person("@I1@").id);
  });

  test("a file that did not come along is handed in by its name", async () => {
    const files = createMemoryMediaStore();
    const { report, snapshot, store } = await importBytes(encode(FTM));
    const [item] = [...snapshot.media.values()];
    expect(report.missingMediaFiles).toBe(1);
    expect(runSanityChecks(snapshot).map((issue) => issue.code)).toContain(
      "media_files_missing"
    );
    const services = { files, store };
    const waiting = await waitingMedia(store);
    expect(
      await supplyMissingMedia(
        services,
        {
          bytes: Uint8Array.from([1]),
          name: "other.jpg",
        },
        waiting
      )
    ).toBeNull();
    expect(
      await supplyMissingMedia(
        services,
        {
          bytes: Uint8Array.from([1, 2, 3]),
          name: "carl 1890.jpg",
        },
        waiting
      )
    ).toBe(item?.id ?? "");
    const filled = await store.snapshot();
    const now = filled.media.get(item?.id ?? "");
    expect(now && hasMediaFile(now)).toBe(true);
    expect(now).toMatchObject({
      byteSize: 3,
      originalName: "carl 1890.jpg",
      title: "Carl um 1890",
    });
    expect(runSanityChecks(filled).map((issue) => issue.code)).not.toContain(
      "media_files_missing"
    );
  });

  test("a place of one word stays a place", async () => {
    const { snapshot } = await importText(FTM);
    const names = [...snapshot.places.values()].map((place) => place.name);
    expect(names).toContain("Verdun");
    expect(names).not.toContain("2");
  });

  test("bytes the project has already fill no waiting item", async () => {
    const files = createMemoryMediaStore();
    const { store } = await importBytes(encode(FTM));
    const services = { files, store };
    const bytes = Uint8Array.from([4, 5, 6]);
    await importMedia(services, { bytes, name: "anders.jpg" });
    const waiting = await waitingMedia(store);
    expect(
      await supplyMissingMedia(
        services,
        { bytes, name: "Carl 1890.JPG" },
        waiting
      )
    ).toBeNull();
    expect(waiting.get("carl 1890.jpg")).toHaveLength(1);
  });

  test("a negated death is no death", async () => {
    const { snapshot } = await importText(`0 HEAD
1 GEDC
2 VERS 7.0
0 @I1@ INDI
1 NAME Ida /Brand/
1 BIRT
2 DATE 1 JAN 1990
1 NO DEAT
0 TRLR
`);
    const { id } = lookups(snapshot).person("@I1@");
    expect(isTreatedAsLiving(snapshot, id, jdnOfDate(fixedNow()))).toBe(true);
  });

  test("a particle without a surname keeps the given name in lists", async () => {
    const { snapshot } = await importText(`0 HEAD
1 GEDC
2 VERS 5.5.1
0 @I1@ INDI
1 NAME Jean //
2 GIVN Jean
2 SPFX de
0 TRLR
`);
    const { id } = lookups(snapshot).person("@I1@");
    expect(formatName(primaryName(snapshot, id), "surname-first")).toBe(
      "Jean de"
    );
  });

  test("a backslash marks where the surname begins", async () => {
    const { snapshot } = await importText(`0 HEAD
1 SOUR FTM
1 GEDC
2 VERS 5.5.1
0 @I1@ INDI
1 NAME Kraft \\zu /Hohenau/
0 @I2@ INDI
1 NAME Cosima Anna\\Biron /von Kurau/
0 TRLR
`);
    const tree = lookups(snapshot);
    expect(primaryName(snapshot, tree.person("@I1@").id)).toMatchObject({
      given: "Kraft",
      surname: "Hohenau",
      surnamePrefix: "zu",
    });
    expect(primaryName(snapshot, tree.person("@I2@").id)).toMatchObject({
      given: "Cosima Anna",
      surname: "Biron von Kurau",
      surnamePrefix: null,
    });
  });

  test("a record without a change date gets none until it is changed", async () => {
    const { snapshot, store } = await importText(FTM);
    expect(exportGedcom(snapshot, { version: "5.5.1" }).text).not.toContain(
      "CHAN"
    );
    await Bun.sleep(2);
    await store.write((tx) => {
      updatePerson(tx, lookups(snapshot).person("@I3@").id, { sex: "X" });
    });
    const changed = exportGedcom(await store.snapshot(), { version: "5.5.1" });
    expect(changed.text.match(/1 CHAN/gu)).toHaveLength(1);
    expect(changed.text).toContain("1 FAMS @F1@\n1 _CREA\n");
  });
});
