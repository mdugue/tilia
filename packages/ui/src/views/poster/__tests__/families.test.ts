import { beforeAll, expect, test } from "bun:test";

import { importGedcom, loadSnapshot, openTreeStore } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { degreesFrom, reachTree } from "../cut";
import {
  canStand,
  familiesAround,
  familiesBehind,
  goneBy,
  levelOf,
  NOTHING_LEFT_OUT,
  withBranch,
  withLevel,
  withoutPersons,
} from "../families";
import type { LeftOut, MarriedFamily } from "../families";
import { layoutPoster } from "../layout";
import type { PosterKind, PosterOptions } from "../layout";
import { WORDS } from "./words";

/** A couple, or a parent alone, and their children. */
const FAMILIES: readonly [partners: string[], children: string[]][] = [
  [["Heinrich"], ["Dieter"]],
  [
    ["Dieter", "Monika"],
    ["Thomas", "Katrin"],
  ],
  [["Markus", "Katrin"], ["Paul"]],
  [["Karl", "Rosa"], ["Markus"]],
  [["Thomas", "Anna"], ["Lena"]],
  [["Rolf", "Helga"], ["Anna"]],
  [
    ["Thomas", "Britta"],
    ["Mila", "Theo"],
  ],
  [
    ["Georg", "Maria"],
    ["Britta", "Sven"],
  ],
  [["Alois"], ["Georg"]],
  [["Jan", "Mila"], ["Ida"]],
  // Someone else's family, with no tie to the others.
  [["Fremd", "Fremde"], ["Kind"]],
  // Brothers and sisters whose parents are not in the tree.
  [[], ["Rosa", "Hedwig"]],
  [[], ["Heinrich", "Otto"]],
];

const gedcomOf = (): string => {
  const names = [...new Set(FAMILIES.flat().flat())];
  return [
    "0 HEAD",
    "1 GEDC",
    "2 VERS 5.5.1",
    "1 CHAR UTF-8",
    ...names.flatMap((name) => [
      `0 @${name}@ INDI`,
      `1 NAME ${name}`,
      "1 BIRT",
      "2 DATE 1950",
      ...FAMILIES.flatMap(([partners, children], index) => [
        ...(children.includes(name) ? [`1 FAMC @F${index}@`] : []),
        ...(partners.includes(name) ? [`1 FAMS @F${index}@`] : []),
      ]),
    ]),
    ...FAMILIES.flatMap(([[first, second], children], index) => [
      `0 @F${index}@ FAM`,
      ...(first ? [`1 HUSB @${first}@`] : []),
      ...(second ? [`1 WIFE @${second}@`] : []),
      ...children.map((child) => `1 CHIL @${child}@`),
    ]),
    "0 TRLR",
  ].join("\n");
};

let snapshot: TreeSnapshot;
const ids = new Map<string, string>();
const names = new Map<string, string>();

beforeAll(async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await importGedcom({ store }, new TextEncoder().encode(gedcomOf()));
  snapshot = await loadSnapshot(store.db);
  for (const id of snapshot.persons.keys()) {
    const name = snapshot.namesByPerson.get(id)?.[0]?.given ?? "";
    ids.set(name, id);
    names.set(id, name);
  }
});

const idOf = (name: string): string => ids.get(name) ?? "";
const named = (persons: Iterable<string>): string[] =>
  [...persons].map((id) => names.get(id) ?? "?").toSorted();
const around = () => familiesAround(snapshot, idOf("Thomas"));
const familyOf = (partner: string): MarriedFamily => {
  const found = around().married.find((family) =>
    family.partners.includes(idOf(partner))
  );
  if (!found) {
    throw new Error(`${partner} married into no family`);
  }
  return found;
};
const goneWith = (left: LeftOut): string[] =>
  named(goneBy(snapshot, idOf("Thomas"), around(), left));

test("the way to a blood relative never goes up again from a child", () => {
  const degrees = degreesFrom(snapshot, idOf("Thomas"));
  expect(named(degrees.keys())).toEqual(
    [
      "Dieter",
      "Heinrich",
      "Ida",
      "Katrin",
      "Lena",
      "Mila",
      "Monika",
      "Paul",
      "Theo",
      "Thomas",
    ].toSorted()
  );
  expect(degrees.get(idOf("Katrin"))).toBe(2);
  expect(degrees.get(idOf("Paul"))).toBe(3);
  // Partners stay beside whom they married, their parents do not.
  const near = reachTree(snapshot, idOf("Thomas"), 3).snapshot.persons;
  expect(near.has(idOf("Britta"))).toBe(true);
  expect(near.has(idOf("Georg"))).toBe(false);
});

test("each partner brings a family, the person's own partners first", () => {
  const { apart, married } = around();
  expect(married.map(({ partners }) => named(partners))).toEqual([
    ["Anna"],
    ["Britta"],
    ["Markus"],
    ["Jan"],
  ]);
  const britta = familyOf("Britta");
  expect(named(britta.others)).toEqual(["Alois", "Georg", "Maria", "Sven"]);
  expect(named(britta.shared)).toEqual(["Mila", "Theo"]);
  // A sister without parents in the tree belongs to the family of hers;
  // a brother of a blood relative is no stranger either.
  expect(named(familyOf("Markus").others)).toEqual(["Hedwig", "Karl", "Rosa"]);
  expect(named(apart)).toEqual(["Fremd", "Fremde", "Kind"]);
});

test("whom a partner was with before is a family of its own", () => {
  // Seen from Anna: Thomas has children with Britta, whose parents and
  // brother can stay away while his own family and those children stay.
  const anna = idOf("Anna");
  const families = familiesAround(snapshot, anna);
  const byPartner = (name: string) =>
    families.married.find(({ partners }) => partners.includes(idOf(name)));
  const [thomas, britta] = [byPartner("Thomas"), byPartner("Britta")];
  if (!(thomas && britta)) {
    throw new Error("a family is missing");
  }
  expect(families.married.slice(0, 2)).toEqual([thomas, britta]);
  expect(thomas.behind).toBeNull();
  expect(named(thomas.others)).toEqual(
    [
      "Dieter",
      "Heinrich",
      "Ida",
      "Katrin",
      "Mila",
      "Monika",
      "Otto",
      "Paul",
      "Theo",
    ].toSorted()
  );
  expect(britta.behind).toBe(thomas);
  expect(britta.brought).toBe(4);
  // All of them but Anna's own, Lena, Thomas and the strangers.
  expect(thomas.brought).toBe(19);
  const goneFrom = (left: LeftOut) =>
    named(goneBy(snapshot, anna, families, left));
  const past = withLevel(NOTHING_LEFT_OUT, britta, "partner");
  expect(goneFrom(past)).toEqual(["Alois", "Georg", "Maria", "Sven"]);
  expect(canStand(britta, past)).toBe(true);
  expect(familiesBehind(families, thomas)).toContain(britta);
  expect(familiesBehind(families, britta)).toEqual([]);
  // Without his family, hers has nowhere to stand. His children stay with
  // him, and so do their mother and whom they are with.
  const alone = withLevel(NOTHING_LEFT_OUT, thomas, "partner");
  expect(named(thomas.line)).toEqual(["Britta", "Ida", "Jan", "Mila", "Theo"]);
  expect(goneFrom(alone)).toHaveLength(thomas.brought - thomas.line.length);
  expect(goneFrom(alone)).not.toContain("Mila");
  expect(goneFrom(alone)).toContain("Georg");
  expect(canStand(britta, alone)).toBe(false);
  // Without him, none of them has a tie to her.
  const without = withLevel(NOTHING_LEFT_OUT, thomas, "none");
  for (const name of ["Britta", "Lena", "Mila", "Thomas"]) {
    expect(goneFrom(without)).toContain(name);
  }
});

test("near relatives of everyone's poster include a partner's", () => {
  const near = reachTree(snapshot, idOf("Anna"), 2, true).snapshot.persons;
  expect(named(near.keys())).toEqual(
    [
      "Anna",
      "Britta",
      "Dieter",
      "Heinrich",
      "Helga",
      "Ida",
      "Jan",
      "Katrin",
      "Lena",
      "Markus",
      "Mila",
      "Monika",
      "Rolf",
      "Theo",
      "Thomas",
    ].toSorted()
  );
  // A poster of her own line stays with hers.
  const own = reachTree(snapshot, idOf("Anna"), 2).snapshot.persons;
  expect(named(own.keys())).toEqual(
    ["Anna", "Helga", "Lena", "Rolf", "Thomas"].toSorted()
  );
});

test("a partner's family goes and the partner stays, or all of them go", () => {
  const britta = familyOf("Britta");
  const alone = withLevel(NOTHING_LEFT_OUT, britta, "partner");
  expect(goneWith(alone)).toEqual(["Alois", "Georg", "Maria", "Sven"]);
  const without = withLevel(alone, britta, "none");
  expect(levelOf(britta, without)).toBe("none");
  // Their children go as well, and whoever is there only through them.
  expect(goneWith(without)).toEqual(
    [
      "Alois",
      "Britta",
      "Georg",
      "Ida",
      "Jan",
      "Maria",
      "Mila",
      "Sven",
      "Theo",
    ].toSorted()
  );
  expect(withLevel(without, britta, null)).toEqual(NOTHING_LEFT_OUT);
  // Of a family further off the partner always stays.
  const markus = familyOf("Markus");
  expect(goneWith(withLevel(NOTHING_LEFT_OUT, markus, "none"))).toEqual([
    "Hedwig",
    "Karl",
    "Rosa",
  ]);
});

test("past a person nothing stands loose", () => {
  const georg = { personId: idOf("Georg"), way: "up" } as const;
  expect(goneWith(withBranch(NOTHING_LEFT_OUT, georg, true))).toEqual([
    "Alois",
  ]);
  const britta = { personId: idOf("Britta"), way: "up" } as const;
  const left = withBranch(NOTHING_LEFT_OUT, britta, true);
  // Her brother is there only through their parents.
  expect(goneWith(left)).toEqual(["Alois", "Georg", "Maria", "Sven"]);
  expect(withBranch(left, britta, false)).toEqual(NOTHING_LEFT_OUT);
  const mila = { personId: idOf("Mila"), way: "down" } as const;
  expect(goneWith(withBranch(NOTHING_LEFT_OUT, mila, true))).toEqual(["Ida"]);
  expect(goneWith({ ...NOTHING_LEFT_OUT, apart: true })).toEqual([
    "Fremd",
    "Fremde",
    "Kind",
  ]);
  // Someone who was deleted meanwhile leaves no one out.
  const deleted = { personId: "nobody", way: "up" } as const;
  expect(goneWith(withBranch(NOTHING_LEFT_OUT, deleted, true))).toEqual([]);
});

test("a tree without some persons keeps no link to them", () => {
  const gone = goneBy(
    snapshot,
    idOf("Thomas"),
    around(),
    withLevel(NOTHING_LEFT_OUT, familyOf("Britta"), "none")
  );
  const tree = withoutPersons(snapshot, gone);
  const linked = [
    ...[...tree.partnersByFamily.values()].flatMap((partners) =>
      partners.map((partner) => partner.personId)
    ),
    ...[...tree.childrenByFamily.values()].flatMap((children) =>
      children.map((child) => child.childId)
    ),
    ...tree.familiesByChild.keys(),
    ...tree.familiesByPartner.keys(),
  ];
  expect(linked.filter((id) => gone.has(id))).toEqual([]);
  // The union itself is over as well: no empty marriage beside Anna's.
  expect(tree.familiesByPartner.get(idOf("Thomas"))).toHaveLength(1);
  expect(withoutPersons(snapshot, new Set())).toBe(snapshot);
});

const laid = (
  kind: PosterKind,
  left: LeftOut,
  changes: Partial<PosterOptions> = {}
) => {
  const options: PosterOptions = {
    across: false,
    arrangement: "fill",
    colouring: "stem",
    descent: "father",
    emptyFields: false,
    families: false,
    fanForm: "centred",
    generations: 4,
    gone: goneBy(snapshot, idOf("Thomas"), around(), left),
    include: {
      formerPartners: true,
      infants: true,
      stepChildren: true,
      unnamed: true,
    },
    kind,
    legend: true,
    livingYears: true,
    otherParents: false,
    part: "everyone",
    period: "auto",
    reach: null,
    rootId: idOf("Thomas"),
    siblings: "none",
    treeForm: "classic",
    umfeld: false,
    words: WORDS,
    ...changes,
  };
  return layoutPoster(snapshot, options);
};

test("whoever stays keeps their colour when a family goes", () => {
  const without = withLevel(NOTHING_LEFT_OUT, familyOf("Britta"), "partner");
  for (const kind of ["stems", "timeline"] as const) {
    const all = laid(kind, NOTHING_LEFT_OUT);
    const some = laid(kind, without);
    expect(all.shown - some.shown).toBe(4);
    const before = new Map(all.groups.map((item) => [item.label, item.group]));
    for (const { group, label } of some.groups) {
      const was = before.get(label);
      // Britta alone founds a stem of her own now: a new colour.
      expect(was === undefined || was === group).toBe(true);
    }
  }
});

test("a child's branch keeps its colour when another partner goes", () => {
  // Lena is Thomas's child with Anna, Mila and Theo are Britta's.
  const without = withLevel(NOTHING_LEFT_OUT, familyOf("Anna"), "none");
  for (const kind of ["tree", "fan", "timeline"] as const) {
    const all = laid(kind, NOTHING_LEFT_OUT, { part: "descendants" });
    const some = laid(kind, without, { part: "descendants" });
    const before = new Map(all.groups.map((item) => [item.label, item.group]));
    expect(before.size).toBe(3);
    expect(some.groups).toHaveLength(2);
    for (const { group, label } of some.groups) {
      expect(before.get(label)).toBe(group);
    }
  }
});
