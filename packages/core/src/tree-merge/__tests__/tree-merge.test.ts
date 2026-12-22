import { describe, expect, test } from "bun:test";

import { parseDate } from "../../dates";
import { exportGedcom } from "../../gedcom";
import { readGedcom, writeRows } from "../../gedcom/import/index.ts";
import {
  birthOf,
  childrenOf,
  citationsFor,
  eventsOfPerson,
} from "../../snapshot";
import type { TreeSnapshot } from "../../snapshot";
import {
  addChild,
  addCitation,
  addEvent,
  addFamily,
  addPerson,
  addPlace,
  addSource,
} from "../../store/commands";
import { openTreeStore } from "../../store/store";
import type { TreeStore } from "../../store/store";
import { createBunSqliteTestAdapter } from "../../testing";
import { readIncoming } from "../incoming";
import { pairPersons } from "../match";
import { planMerge, writeMerge } from "../plan";
import type { FileSourceInput } from "../plan";

const NOW = 1_700_000_000_000;
const encoder = new TextEncoder();

const openStore = async (): Promise<TreeStore> => {
  let clock = NOW;
  return await openTreeStore(createBunSqliteTestAdapter(), {
    name: "Test",
    now: () => {
      clock += 1000;
      return clock;
    },
  });
};

/** A small family: Johann and Anna Meier with their son Karl. */
const family = async () => {
  const store = await openStore();
  const ids = await store.write((tx) => {
    const johann = addPerson(tx, {
      name: { given: "Johann", surname: "Meier" },
      sex: "M",
    });
    const anna = addPerson(tx, {
      name: { given: "Anna", surname: "Meier" },
      sex: "F",
    });
    const karl = addPerson(tx, {
      name: { given: "Karl", surname: "Meier" },
      sex: "M",
    });
    const marriage = addFamily(tx, { partner1Id: johann, partner2Id: anna });
    addChild(tx, marriage, karl);
    addEvent(tx, {
      date: parseDate("1850"),
      principalId: johann,
      type: "birth",
    });
    addEvent(tx, { date: parseDate("1852"), principalId: anna, type: "birth" });
    addEvent(tx, { date: parseDate("1880"), principalId: karl, type: "birth" });
    const register = addSource(tx, { title: "Kirchenbuch Lindenau" });
    addCitation(tx, {
      page: "S. 12",
      sourceId: register,
      targets: [{ id: karl, kind: "person" }],
    });
    return { anna, johann, karl, marriage, register };
  });
  return { ids, store };
};

/** One woman born in 1822, with a date of death. */
const emilieWhoDied = async (death: string): Promise<TreeStore> => {
  const store = await openStore();
  await store.write((tx) => {
    const emilie = addPerson(tx, {
      name: { given: "Emilie", surname: "Lindner" },
      sex: "F",
    });
    addEvent(tx, {
      date: parseDate("30 OCT 1822"),
      principalId: emilie,
      type: "birth",
    });
    addEvent(tx, {
      date: parseDate(death),
      principalId: emilie,
      type: "death",
    });
  });
  return store;
};

/** How the two are found to be one person, if they are. */
const basisFor = async (here: string, there: string) => {
  const [ours, theirs] = await Promise.all([
    emilieWhoDied(here),
    emilieWhoDied(there),
  ]);
  return pairPersons(await ours.snapshot(), await theirs.snapshot()).map(
    (pair) => pair.basis
  );
};

const born = (date: string) => `1 BIRT\n2 DATE ${date}\n`;
const died = (date: string) => `1 DEAT\n2 DATE ${date}\n`;

/** A father and his daughter, with what the file says about each. */
const familyFile = ([father = "", daughter = ""]: string[]): Uint8Array =>
  encoder.encode(
    `0 HEAD\n1 GEDC\n2 VERS 5.5.1\n0 @I1@ INDI\n1 NAME Johann /Meier/\n1 SEX M\n${father}0 @I2@ INDI\n1 NAME Anna /Meier/\n1 SEX F\n${daughter}0 @F1@ FAM\n1 HUSB @I1@\n1 CHIL @I2@\n0 TRLR\n`
  );

/** How the two of one file are paired with those of the other. */
const pairsOf = async (here: string[], there: string[]) => {
  const [ours, theirs] = await Promise.all([
    readIncoming(null, familyFile(here), { now: NOW }),
    readIncoming(null, familyFile(there), { now: NOW }),
  ]);
  return pairPersons(ours.snapshot, theirs.snapshot).map((pair) => pair.basis);
};

const fileOf = (snapshot: TreeSnapshot): Uint8Array =>
  exportGedcom(snapshot, { now: () => new Date(NOW), version: "7.0" }).bytes;

const PETER: FileSourceInput = {
  text: "Von Peter, geschrieben mit Urahn",
  title: "peter.ged",
};

const merge = async (
  store: TreeStore,
  bytes: Uint8Array,
  fileSource: FileSourceInput | null = PETER
) => {
  const here = await store.snapshot();
  const incoming = await readIncoming(null, bytes, { now: NOW });
  const pairs = pairPersons(here, incoming.snapshot);
  const plan = planMerge(here, incoming, { fileSource, pairs });
  await store.write((tx) => {
    writeMerge(tx, plan);
  });
  return { after: await store.snapshot(), incoming, pairs, plan };
};

const counts = (snapshot: TreeSnapshot) => ({
  citations: snapshot.citations.size,
  events: snapshot.events.size,
  families: snapshot.families.size,
  names: snapshot.names.size,
  persons: snapshot.persons.size,
  sources: snapshot.sources.size,
});

describe("merging a file into the open tree (D-106)", () => {
  test("a file that came from here and back adds nothing", async () => {
    const { store } = await family();
    const before = await store.snapshot();
    const { after, pairs, plan } = await merge(store, fileOf(before));
    expect(pairs.map((pair) => pair.basis)).toEqual([
      "identity",
      "identity",
      "identity",
    ]);
    expect(plan.rows.persons).toHaveLength(0);
    expect(counts(after)).toEqual(counts(before));
  });

  test("a copy someone kept working on brings only what is new", async () => {
    const { ids, store } = await family();
    const copy = await openStore();
    const reading = await readGedcom(null, fileOf(await store.snapshot()));
    await copy.write((tx) => {
      writeRows(tx, reading);
    });
    const theirs = await copy.snapshot();
    const karlThere = [...theirs.persons.values()].find(
      (person) => person.uid === ids.karl
    );
    const [marriageThere] = theirs.families.values();
    await copy.write((tx) => {
      const grete = addPerson(tx, {
        name: { given: "Grete", surname: "Meier" },
        sex: "F",
      });
      addChild(tx, marriageThere?.id ?? "", grete);
      // Peter read the register differently.
      addEvent(tx, {
        date: parseDate("1881"),
        principalId: karlThere?.id ?? "",
        type: "birth",
      });
    });

    const { after, plan } = await merge(store, fileOf(await copy.snapshot()));
    expect(after.persons.size).toBe(4);
    const children = childrenOf(after, ids.johann).map((link) => link.childId);
    expect(children).toHaveLength(2);
    // Both births of Karl stay; the one here is still the preferred one.
    const births = eventsOfPerson(after, ids.karl).filter(
      ({ event }) => event.type === "birth"
    );
    expect(
      births
        .map(({ event }) => event.dateValue ?? "")
        .toSorted((a, b) => a.localeCompare(b))
    ).toEqual(["1880", "1881"]);
    expect(birthOf(after, ids.karl)?.dateValue).toBe("1880");
    expect(plan.addedTo.get(ids.karl)?.events).toHaveLength(1);

    // What came in is cited with the file; what was here is not.
    const fileSource = [...after.sources.values()].find(
      (source) => source.title === "peter.ged"
    );
    expect(fileSource?.text).toBe(PETER.text);
    const added = births.find(({ event }) => event.dateValue === "1881");
    const citedBy = (kind: "event" | "person", id: string) =>
      citationsFor(after, kind, id).map((citation) => citation.sourceId);
    expect(citedBy("event", added?.event.id ?? "")).toEqual([
      fileSource?.id ?? "",
    ]);
    const kept = births.find(({ event }) => event.dateValue === "1880");
    expect(citedBy("event", kept?.event.id ?? "")).toEqual([]);
    // The register is still one source, cited once on Karl.
    expect(citedBy("person", ids.karl)).toEqual([ids.register]);
  });

  test("is one step to undo", async () => {
    const { store } = await family();
    const before = await store.snapshot();
    const foreign = encoder.encode(
      "0 HEAD\n1 GEDC\n2 VERS 5.5.1\n0 @I1@ INDI\n1 NAME Paul /Krause/\n1 BIRT\n2 DATE 1900\n0 TRLR\n"
    );
    const { after } = await merge(store, foreign);
    expect(after.persons.size).toBe(before.persons.size + 1);
    expect(await store.undo()).toBe(true);
    expect(counts(await store.snapshot())).toEqual(counts(before));
  });

  test("a stranger's file is paired by names, dates and family", async () => {
    const { ids, store } = await family();
    // Peter's own research: other ids, his own source, a wife not called
    // Meier, and a date that differs.
    const foreign = encoder.encode(
      [
        "0 HEAD",
        "1 GEDC",
        "2 VERS 5.5.1",
        "0 @S1@ SOUR",
        "1 TITL Kirchenbuch Lindenau",
        "0 @S2@ SOUR",
        "1 TITL Standesamt Lindenau, Geburten",
        "0 @I1@ INDI",
        "1 NAME Johann /Meyer/",
        "1 SEX M",
        "1 BIRT",
        "2 DATE ABT 1850",
        "1 FAMS @F1@",
        "0 @I2@ INDI",
        "1 NAME Anna /Schulz/",
        "1 SEX F",
        "1 FAMS @F1@",
        "0 @I3@ INDI",
        "1 NAME Karl /Meier/",
        "1 BIRT",
        "2 DATE 12 MAR 1880",
        "2 SOUR @S2@",
        "3 PAGE Nr. 41",
        "2 SOUR @S1@",
        "3 PAGE S. 12",
        "1 FAMC @F1@",
        "0 @F1@ FAM",
        "1 HUSB @I1@",
        "1 WIFE @I2@",
        "1 CHIL @I3@",
        "0 TRLR",
        "",
      ].join("\n")
    );
    const { after, pairs } = await merge(store, foreign);
    const basis = new Map(pairs.map((pair) => [pair.hereId, pair.basis]));
    expect(basis.get(ids.johann)).toBe("similar");
    expect(basis.get(ids.karl)).toBe("family");
    expect(basis.get(ids.anna)).toBe("family");
    expect(after.persons.size).toBe(3);
    expect(after.families.size).toBe(1);
    // Anna keeps her name and gains the one in Peter's file.
    const annaNames = (after.namesByPerson.get(ids.anna) ?? []).map(
      (name) => name.surname
    );
    expect(annaNames).toEqual(["Meier", "Schulz"]);
    // Peter's sources: the register is the one here, the registry office
    // is new, and his citation of the register is the one here.
    const titles = [...after.sources.values()].map((source) => source.title);
    expect(titles.toSorted((a, b) => a.localeCompare(b))).toEqual([
      "Kirchenbuch Lindenau",
      "peter.ged",
      "Standesamt Lindenau, Geburten",
    ]);
    const register = after.citationsBySource.get(ids.register) ?? [];
    expect(register.map((citation) => citation.page)).toEqual(["S. 12"]);
  });

  test("an event with fewer details is the one here", async () => {
    const store = await openStore();
    const karl = await store.write((tx) => {
      const person = addPerson(tx, {
        name: { given: "Karl", surname: "Meier" },
        sex: "M",
      });
      const lindenau = addPlace(tx, { name: "Lindenau" });
      addEvent(tx, {
        date: parseDate("1880"),
        placeId: lindenau,
        principalId: person,
        type: "birth",
      });
      return person;
    });
    // The same birth without its place, then a birth on another date.
    const foreign = encoder.encode(
      [
        "0 HEAD",
        "1 GEDC",
        "2 VERS 5.5.1",
        "0 @I1@ INDI",
        "1 NAME Karl /Meier/",
        "1 BIRT",
        "2 DATE 1880",
        "1 BIRT",
        "2 DATE 1881",
        "0 TRLR",
        "",
      ].join("\n")
    );
    const { after, plan } = await merge(store, foreign, null);
    expect(plan.addedTo.get(karl)?.events).toHaveLength(1);
    const births = eventsOfPerson(after, karl)
      .filter(({ event }) => event.type === "birth")
      .map(({ event }) => event.dateValue ?? "");
    expect(births.toSorted()).toEqual(["1880", "1881"]);
  });

  test("a family the file knows by one parent is the couple's here", async () => {
    const { ids, store } = await family();
    const foreign = encoder.encode(
      [
        "0 HEAD",
        "1 GEDC",
        "2 VERS 5.5.1",
        "0 @I1@ INDI",
        "1 NAME Anna /Meier/",
        "1 SEX F",
        "1 BIRT",
        "2 DATE 1852",
        "1 FAMS @F1@",
        "0 @I2@ INDI",
        "1 NAME Grete /Meier/",
        "1 SEX F",
        "1 FAMC @F1@",
        "0 @F1@ FAM",
        "1 WIFE @I1@",
        "1 CHIL @I2@",
        "0 TRLR",
        "",
      ].join("\n")
    );
    const { after } = await merge(store, foreign, null);
    expect(after.families.size).toBe(1);
    const children = (after.childrenByFamily.get(ids.marriage) ?? []).map(
      (link) => after.persons.get(link.childId)?.id
    );
    expect(children).toHaveLength(2);
    expect(children).toContain(ids.karl);
  });

  test("a person set apart takes the relatives found through them along", async () => {
    const { ids, store } = await family();
    const foreign = encoder.encode(
      [
        "0 HEAD",
        "1 GEDC",
        "2 VERS 5.5.1",
        "0 @I1@ INDI",
        "1 NAME Johann /Meier/",
        "1 SEX M",
        "1 BIRT",
        "2 DATE 1850",
        "1 FAMS @F1@",
        "0 @I2@ INDI",
        "1 NAME Anna /Schulz/",
        "1 SEX F",
        "1 FAMS @F1@",
        "0 @F1@ FAM",
        "1 HUSB @I1@",
        "1 WIFE @I2@",
        "0 TRLR",
        "",
      ].join("\n")
    );
    const here = await store.snapshot();
    const incoming = await readIncoming(null, foreign, { now: NOW });
    const pairs = pairPersons(here, incoming.snapshot);
    expect(pairs.map((pair) => pair.hereId).toSorted()).toEqual(
      [ids.anna, ids.johann].toSorted()
    );
    const johann = pairs.find((pair) => pair.hereId === ids.johann);
    // Anna was found only through Johann: without him she is no one here.
    expect(
      pairPersons(here, incoming.snapshot, {
        apart: new Set([johann?.incomingId ?? ""]),
      })
    ).toEqual([]);
  });

  test("open dates do not keep the same person from being found", async () => {
    expect(await basisFor("AFT 1900", "AFT 1900")).toEqual(["similar"]);
    expect(await basisFor("AFT 1900", "1905")).toEqual(["similar"]);
    expect(await basisFor("BEF 1900", "AFT 1910")).toEqual([]);
    expect(await basisFor("1900", "1905")).toEqual([]);
  });

  test("without a birth a relative of the same name is needed", async () => {
    const { store } = await family();
    const here = await store.snapshot();
    const pairsWith = async (wife: string) => {
      const incoming = await readIncoming(
        null,
        encoder.encode(
          `0 HEAD\n1 GEDC\n2 VERS 5.5.1\n0 @I1@ INDI\n1 NAME Johann /Meier/\n1 SEX M\n0 @I2@ INDI\n1 NAME ${wife} /Meier/\n1 SEX F\n0 @F1@ FAM\n1 HUSB @I1@\n1 WIFE @I2@\n0 TRLR\n`
        ),
        { now: NOW }
      );
      return pairPersons(here, incoming.snapshot).map((pair) => pair.basis);
    };
    expect(await pairsWith("Anna")).toEqual(["similar", "family"]);
    expect(await pairsWith("Berta")).toEqual([]);
  });

  test("a relative of the same name counts only if the dates fit", async () => {
    expect(await pairsOf([born("1700"), born("1730")], [""])).toEqual([
      "similar",
      "family",
    ]);
    expect(
      await pairsOf([born("1700"), born("1730")], ["", born("1900")])
    ).toEqual([]);
    // A baptism counts where the birth names no date.
    expect(
      await pairsOf([born("1850")], ["1 BIRT\n1 BAPM\n2 DATE 1 JAN 1750\n"])
    ).toEqual([]);
  });

  test("an open death says neither yes nor no", async () => {
    const known = "1 BIRT\n2 DATE 1822\n";
    expect(
      await pairsOf([known + died("AFT 1900")], [known + died("1930")])
    ).toContain("similar");
    // Without relatives nothing but the open date is left.
    const alone = encoder.encode(
      `0 HEAD\n1 GEDC\n2 VERS 5.5.1\n0 @I1@ INDI\n1 NAME Johann /Meier/\n${died("AFT 1900")}0 TRLR\n`
    );
    const [first, second] = await Promise.all([
      readIncoming(null, alone, { now: NOW }),
      readIncoming(null, alone, { now: NOW }),
    ]);
    expect(pairPersons(first.snapshot, second.snapshot)).toEqual([]);
  });

  test("two persons that fit as well leave the person unpaired", async () => {
    const { store } = await family();
    await store.write((tx) => {
      const second = addPerson(tx, {
        name: { given: "Karl", surname: "Meier" },
        sex: "M",
      });
      addEvent(tx, {
        date: parseDate("1881"),
        principalId: second,
        type: "birth",
      });
    });
    const foreign = encoder.encode(
      "0 HEAD\n1 GEDC\n2 VERS 5.5.1\n0 @I1@ INDI\n1 NAME Karl /Meier/\n1 BIRT\n2 DATE 1880\n0 TRLR\n"
    );
    const here = await store.snapshot();
    const incoming = await readIncoming(null, foreign, { now: NOW });
    expect(pairPersons(here, incoming.snapshot)).toEqual([]);
  });

  test("a name gains the forms of every same name in the file", async () => {
    const { ids, store } = await family();
    const text = new TextDecoder()
      .decode(fileOf(await store.snapshot()))
      .replace(
        "1 NAME Karl /Meier/\n",
        [
          "1 NAME Karl /Meier/",
          "2 TRAN Карл /Майер/",
          "3 LANG ru",
          "1 NAME Karl /Meier/",
          "2 TRAN カール /マイヤー/",
          "3 LANG ja",
          "",
        ].join("\n")
      );
    const { after } = await merge(store, encoder.encode(text));
    const [name] = after.namesByPerson.get(ids.karl) ?? [];
    expect(name?.forms?.map((form) => form.language)).toEqual(["ru", "ja"]);
  });
});
