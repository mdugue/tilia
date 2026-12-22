import { describe, expect, test } from "bun:test";

import { identityOf } from "../../ids";
import {
  birthOf,
  displayName,
  eventsOfPerson,
  primaryName,
} from "../../snapshot";
import type { TreeSnapshot } from "../../snapshot";
import { openTreeStore } from "../../store/store";
import { createBunSqliteTestAdapter } from "../../testing";
import { branchesOf } from "../branches";
import { pairingDoubts } from "../doubts";
import { gainsOf } from "../gains";
import { readIncoming } from "../incoming";
import { pairPersons } from "../match";
import type { PairingAnswers } from "../match";
import { leadKey, planMerge, writeMerge } from "../plan";
import type { MergeOptions } from "../plan";

const NOW = 1_700_000_000_000;
const HEAD = ["0 HEAD", "1 GEDC", "2 VERS 5.5.1"];

const read = async (...lines: string[]) =>
  await readIncoming(
    null,
    new TextEncoder().encode([...HEAD, ...lines, "0 TRLR", ""].join("\n")),
    { now: NOW }
  );

const person = (
  xref: string,
  name: string,
  { birth = "", death = "", more = [] as string[] } = {}
): string[] => [
  `0 @${xref}@ INDI`,
  `1 NAME ${name}`,
  ...(birth ? ["1 BIRT", `2 DATE ${birth}`] : []),
  ...(death ? ["1 DEAT", `2 DATE ${death}`] : []),
  ...more,
];

const family = (xref: string, ...members: string[]): string[] => [
  `0 @${xref}@ FAM`,
  ...members.map((member) => `1 ${member}`),
];

/** The person of a tree by their record in the file it was read from. */
const at = (snapshot: TreeSnapshot, xref: string): string => {
  const found = [...snapshot.persons.values()].find(
    (entry) => entry.gedcomXref === `@${xref}@` || entry.gedcomXref === xref
  );
  if (!found) {
    throw new Error(`No person ${xref}`);
  }
  return found.id;
};

type Read = Awaited<ReturnType<typeof read>>;

/** The questions a file raises, as records of both files. */
const doubtsOf = (here: Read, file: Read, answers: PairingAnswers = {}) => {
  const xref = (tree: Read, id: string) =>
    tree.snapshot.persons.get(id)?.gedcomXref?.replaceAll("@", "") ?? "";
  const pairs = pairPersons(here.snapshot, file.snapshot, answers);
  return pairingDoubts(here.snapshot, file.snapshot, pairs, answers.apart).map(
    ({ hereIds, incomingId, reason }) => [
      xref(file, incomingId),
      reason,
      hereIds.map((id) => xref(here, id)),
    ]
  );
};

/** A tree in the store as a file brought it, and a file merged into it. */
const mergeInto = async (
  lines: string[],
  file: Read,
  options: (
    here: TreeSnapshot
  ) => Partial<MergeOptions> & PairingAnswers = () => ({})
) => {
  const store = await openTreeStore(createBunSqliteTestAdapter(), {
    name: "Test",
  });
  const first = await read(...lines);
  const empty = await store.snapshot();
  await store.write((tx) => {
    writeMerge(tx, planMerge(empty, first, { fileSource: null, pairs: [] }));
  });
  const here = await store.snapshot();
  const { apart, same, ...rest } = options(here);
  const plan = planMerge(here, file, {
    fileSource: null,
    pairs: pairPersons(here, file.snapshot, { apart, same }),
    ...rest,
  });
  const gains = gainsOf(here, plan);
  await store.write((tx) => {
    writeMerge(tx, plan);
  });
  return { after: await store.snapshot(), gains, here, plan };
};

const COUPLE = [
  ...person("H1", "Johann /Meier/", { birth: "1850" }),
  ...person("H2", "Anna /Vogel/", { birth: "1852" }),
  ...family("F1", "HUSB @H1@", "WIFE @H2@"),
];

describe("persons only the user can tell (D-140)", () => {
  test("a pair whose death differs is a question, with its answer it is a pair", async () => {
    const here = await read(
      ...person("H1", "Emilie /Lindner/", { birth: "1822", death: "1897" })
    );
    const file = await read(
      ...person("I1", "Emilie /Lindner/", { birth: "1822", death: "1903" })
    );
    expect(pairPersons(here.snapshot, file.snapshot)).toEqual([]);
    expect(doubtsOf(here, file)).toEqual([["I1", "death", ["H1"]]]);

    const same = new Map([[at(file.snapshot, "I1"), at(here.snapshot, "H1")]]);
    expect(
      pairPersons(here.snapshot, file.snapshot, { same }).map(
        (pair) => pair.basis
      )
    ).toEqual(["chosen"]);
    expect(doubtsOf(here, file, { same })).toEqual([]);
    const apart = new Set([at(file.snapshot, "I1")]);
    expect(doubtsOf(here, file, { apart })).toEqual([]);
  });

  test("two of the file who fit one person here are both asked about", async () => {
    const here = await read(
      ...person("H1", "Georg /Richter/", { birth: "1728" })
    );
    const file = await read(
      ...person("I1", "Georg /Richter/", { birth: "1728" }),
      ...person("I2", "Georg /Richter/", { birth: "1729" })
    );
    expect(pairPersons(here.snapshot, file.snapshot)).toEqual([]);
    expect(doubtsOf(here, file)).toEqual([
      ["I1", "rival", ["H1"]],
      ["I2", "rival", ["H1"]],
    ]);
  });

  test("another partner does not speak against it, other parents do", async () => {
    const here = await read(
      ...person("H1", "Clara /Winter/"),
      ...person("H2", "Paul /Sommer/"),
      ...person("H3", "Ida /Sommer/"),
      ...family("F1", "HUSB @H2@", "WIFE @H1@", "CHIL @H3@")
    );
    const family2 = [
      ...person("I2", "Max /Herbst/"),
      ...person("I3", "Otto /Winter/"),
      ...person("I4", "Emma /Lenz/"),
      ...family("F1", "HUSB @I2@", "WIFE @I1@"),
      ...family("F2", "HUSB @I3@", "WIFE @I4@", "CHIL @I1@"),
    ];
    const file = await read(
      ...person("I1", "Clara /Winter/", { birth: "24 FEB 1903" }),
      ...family2
    );
    expect(doubtsOf(here, file)).toEqual([["I1", "name", ["H1"]]]);
    expect(doubtsOf(file, here)).toEqual([["H1", "name", ["I1"]]]);

    const withParents = await read(
      ...person("H1", "Clara /Winter/"),
      ...person("H2", "Hugo /Winter/"),
      ...person("H3", "Rosa /Kern/"),
      ...family("F1", "HUSB @H2@", "WIFE @H3@", "CHIL @H1@")
    );
    expect(doubtsOf(withParents, file)).toEqual([]);
  });

  test("the only namesake with a birth a few years off is asked about", async () => {
    const here = await read(
      ...person("H1", "Clara /Winter/", { birth: "1903" })
    );
    const off = async (birth: string) =>
      doubtsOf(here, await read(...person("I1", "Clara /Winter/", { birth })));
    expect(await off("1909")).toEqual([["I1", "birth", ["H1"]]]);
    expect(await off("1930")).toEqual([]);
  });

  test("a second given name and another surname are asked about where a date agrees", async () => {
    const here = await read(
      ...person("H1", "Johannes Karl /Winter/", { birth: "1903" }),
      ...person("H2", "Clara /Winter/", { birth: "24 FEB 1905" })
    );
    const file = await read(
      ...person("I1", "Karl /Winter/", { birth: "1903" }),
      ...person("I2", "Clara /Lenz/", { birth: "24 FEB 1905" }),
      // The name they share is one of two that differ: another person.
      ...person("I3", "Emil Karl /Winter/", { birth: "1903" }),
      // Without the day itself, the surname would have to be the same.
      ...person("I4", "Clara /Kern/", { birth: "1905" })
    );
    expect(doubtsOf(here, file)).toEqual([
      ["I1", "givenName", ["H1"]],
      ["I2", "surname", ["H2"]],
    ]);
  });

  test("one of the file who fits two persons here can be either", async () => {
    const here = await read(
      ...person("H1", "Georg /Richter/", { birth: "1728" }),
      ...person("H2", "Georg /Richter/", { birth: "1729" })
    );
    const file = await read(
      ...person("I1", "Georg /Richter/", { birth: "1728" })
    );
    expect(doubtsOf(here, file)).toEqual([["I1", "several", ["H1", "H2"]]]);
  });

  test("a brother whose dates say more takes the pair of a namesake", async () => {
    const here = await read(
      ...person("H1", "Johann /Meier/", { birth: "1850" }),
      ...person("H2", "Maria /Meier/", { birth: "1880" }),
      ...family("F1", "HUSB @H1@", "CHIL @H2@")
    );
    const file = await read(
      ...person("I1", "Johann /Meier/", { birth: "1850" }),
      ...person("I2", "Maria /Meier/"),
      ...person("I3", "Maria /Meier/", { birth: "1880" }),
      ...family("F1", "HUSB @I1@", "CHIL @I2@", "CHIL @I3@")
    );
    const pairs = pairPersons(here.snapshot, file.snapshot);
    expect(pairs.map((pair) => pair.incomingId).toSorted()).toEqual(
      [at(file.snapshot, "I1"), at(file.snapshot, "I3")].toSorted()
    );
  });

  test("a common name with other parents is no question", async () => {
    const here = await read(
      ...person("H1", "Anna /Schmidt/"),
      ...person("H2", "Karl /Schmidt/", { birth: "1800" }),
      ...family("F1", "HUSB @H2@", "CHIL @H1@")
    );
    const file = await read(
      ...person("I1", "Anna /Schmidt/"),
      ...person("I2", "Otto /Schmidt/", { birth: "1900" }),
      ...family("F1", "HUSB @I2@", "CHIL @I1@")
    );
    expect(doubtsOf(here, file)).toEqual([]);
  });

  test("only the name in common is asked about once in both trees", async () => {
    const here = await read(...person("H1", "Kunigunde /Seidel/"));
    const file = await read(
      ...person("I1", "Kunigunde /Seidel/", { birth: "1801" })
    );
    expect(doubtsOf(here, file)).toEqual([["I1", "name", ["H1"]]]);
  });
});

const VISITORS = [
  ...person("I1", "Johann /Meier/", { birth: "1850" }),
  ...person("I2", "Anna /Vogel/", { birth: "1852" }),
  ...person("I3", "Karl /Meier/", { birth: "1880" }),
  ...person("I4", "Emma /Kunz/", { birth: "1884" }),
  ...person("I5", "Otto /Seidel/", { birth: "1700" }),
  ...family("F1", "HUSB @I1@", "WIFE @I2@", "CHIL @I3@"),
  ...family("F2", "HUSB @I3@", "WIFE @I4@", "MARR", "2 PLAC Freiberg"),
];

describe("new persons in branches", () => {
  test("a branch hangs on the couple it comes from, a stranger on nobody", async () => {
    const { snapshot } = await read(...VISITORS);
    const ids = ["I3", "I4", "I5"].map((xref) => at(snapshot, xref));
    expect(branchesOf(snapshot, new Set(ids))).toEqual([
      {
        ids: ids.slice(0, 2),
        tie: {
          relation: "child",
          to: [at(snapshot, "I1"), at(snapshot, "I2")],
        },
      },
      { ids: ids.slice(2), tie: null },
    ]);
  });

  test("what is left out brings neither its family nor its place", async () => {
    const file = await read(...VISITORS);
    const leave = new Set(["I4", "I5"].map((xref) => at(file.snapshot, xref)));
    const { after, plan } = await mergeInto(COUPLE, file, () => ({ leave }));
    expect(plan.rows.persons.map((row) => displayName(after, row.id))).toEqual([
      "Karl Meier",
    ]);
    expect(after.families.size).toBe(1);
    expect(after.places.size).toBe(0);
    expect([...after.events.values()].map((event) => event.type)).toEqual([
      "birth",
      "birth",
      "birth",
    ]);
  });
});

describe("what goes with a person left out", () => {
  test("a source takes its note, its scan and its archive along", async () => {
    const file = await read(
      ...person("I1", "Karl /Meier/", { more: ["1 SOUR @S1@"] }),
      ...person("I2", "Emma /Kunz/", { more: ["1 SOUR @S2@"] }),
      "0 @S1@ SOUR",
      "1 TITL Taufbuch",
      "1 NOTE Schwer lesbar.",
      "1 OBJE @O1@",
      "1 REPO @R1@",
      "0 @S2@ SOUR",
      "1 TITL Traubuch",
      "1 REPO @R2@",
      "0 @R1@ REPO",
      "1 NAME Pfarrarchiv",
      "0 @R2@ REPO",
      "1 NAME Stadtarchiv",
      "0 @O1@ OBJE",
      "1 FILE seite.jpg",
      "2 FORM jpg"
    );
    expect(file.reading.rows.mediaLinks).toHaveLength(1);
    const leave = new Set([at(file.snapshot, "I1")]);
    const { plan } = await mergeInto(COUPLE, file, () => ({ leave }));
    const { rows } = plan;
    expect(rows.sources.map(({ title }) => title)).toEqual(["Traubuch"]);
    expect(rows.repositories.map(({ name }) => name)).toEqual(["Stadtarchiv"]);
    expect(rows.notes).toEqual([]);
    expect(rows.mediaLinks).toEqual([]);
    expect(plan.media).toEqual([]);
  });

  test("a place that stays keeps the place it lies in", async () => {
    const file = await read(
      ...person("I1", "Karl /Meier/", {
        more: ["1 BIRT", "2 PLAC Sachsen", "3 _LOC @L1@"],
      }),
      "0 @L1@ _LOC",
      "1 NAME Sachsen",
      "0 @L2@ _LOC",
      "1 NAME Neustadt",
      "1 _LOC @L1@"
    );
    const leave = new Set([at(file.snapshot, "I1")]);
    const { plan } = await mergeInto(COUPLE, file, () => ({ leave }));
    const ids = new Set(plan.rows.places.map(({ id }) => id));
    expect(ids.size).toBe(2);
    expect(
      plan.rows.places.every(({ parentId }) => !parentId || ids.has(parentId))
    ).toBe(true);
  });
});

describe("a person set apart", () => {
  test("does not share the identity of the one here", async () => {
    const UID = "1 UID 0193aaaa-0000-7000-8000-000000000001";
    const lines = person("H1", "Johann /Meier/", { more: [UID] });
    const file = await read(...lines);
    const { after } = await mergeInto(lines, file, () => ({
      apart: new Set([at(file.snapshot, "H1")]),
    }));
    const identities = [...after.persons.values()].map(identityOf);
    expect(identities).toHaveLength(2);
    expect(new Set(identities).size).toBe(2);
  });
});

describe("what a known person gets", () => {
  const OTHER = [
    ...person("I1", "Johann /Meier/", {
      birth: "3 MAR 1851",
      more: ["1 OCCU Müller", "1 NOTE Kam aus Freiberg."],
    }),
    ...person("I2", "Anna /Vogel/", { birth: "1852" }),
    ...family("F1", "HUSB @I1@", "WIFE @I2@", "MARR", "2 DATE 1875"),
  ];

  test("events and notes count, a wedding for both", async () => {
    const { gains, here } = await mergeInto(COUPLE, await read(...OTHER));
    const johann = gains.get(at(here, "H1"));
    expect(johann?.events).toHaveLength(3);
    expect(johann?.notes).toBe(1);
    expect(gains.get(at(here, "H2"))?.events).toHaveLength(1);
  });

  test("a godparent and a citation of the parentage count", async () => {
    const TRIO = [
      ...COUPLE.slice(0, -3),
      ...person("H3", "Karl /Meier/", { birth: "1880" }),
      ...family("F1", "HUSB @H1@", "WIFE @H2@", "CHIL @H3@"),
      ...person("H4", "Otto /Seidel/", { birth: "1848" }),
    ];
    const file = await read(
      ...COUPLE.slice(0, -3),
      ...person("H3", "Karl /Meier/", {
        birth: "1880",
        more: ["1 ASSO @H4@", "2 RELA godparent"],
      }),
      ...family("F1", "HUSB @H1@", "WIFE @H2@", "CHIL @H3@"),
      ...person("H4", "Otto /Seidel/", { birth: "1848" })
    );
    const { gains, here, plan } = await mergeInto(TRIO, file);
    expect(plan.rows.associations).toHaveLength(1);
    expect([...gains.keys()].toSorted()).toEqual(
      [at(here, "H3"), at(here, "H4")].toSorted()
    );
  });

  test("a file that says the same gives nobody anything", async () => {
    const { gains } = await mergeInto(COUPLE, await read(...COUPLE));
    expect(gains.size).toBe(0);
  });

  test("two known persons who become a family are each other's gain", async () => {
    const { gains, here } = await mergeInto(
      COUPLE.slice(0, -3),
      await read(...COUPLE)
    );
    expect(gains.get(at(here, "H1"))?.relatives).toEqual([at(here, "H2")]);
    expect(gains.get(at(here, "H2"))?.relatives).toEqual([at(here, "H1")]);
  });

  test("the value here comes first, or the file's, and both stay", async () => {
    const file = await read(...OTHER);
    const kept = await mergeInto(COUPLE, file);
    const id = at(kept.here, "H1");
    expect(birthOf(kept.after, id)?.dateValue).toBe("1850");

    const swapped = await mergeInto(COUPLE, file, (here) => ({
      lead: new Set([leadKey(at(here, "H1"), "birth")]),
    }));
    const johann = at(swapped.here, "H1");
    expect(birthOf(swapped.after, johann)?.dateValue).toContain("1851");
    expect(
      eventsOfPerson(swapped.after, johann).filter(
        ({ event }) => event.type === "birth"
      )
    ).toHaveLength(2);
  });

  test("the file's name can come first, too", async () => {
    const file = await read(
      ...person("I1", "Johannes Karl /Meyer/", { birth: "1850" })
    );
    const { after, here } = await mergeInto(COUPLE, file, (tree) => ({
      lead: new Set([leadKey(at(tree, "H1"), "name")]),
      same: new Map([[at(file.snapshot, "I1"), at(tree, "H1")]]),
    }));
    const id = at(here, "H1");
    expect(primaryName(after, id)?.surname).toBe("Meyer");
    expect(
      (after.namesByPerson.get(id) ?? []).filter((name) => name.isPrimary)
    ).toHaveLength(1);
  });
});
