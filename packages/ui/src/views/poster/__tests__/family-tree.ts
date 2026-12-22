import { importGedcom, loadSnapshot, openTreeStore } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

/** A couple, or a parent alone, or no one known, and their children; "foster" where they are not theirs by birth. */
export type TestFamily = readonly [
  partners: string[],
  children: string[],
  tie?: "foster",
];

/** A tree in which everyone is called by their name alone and born in 1950, or when `born` says. */
export const treeOf = async (
  families: readonly TestFamily[],
  born: Readonly<Record<string, number>> = {}
): Promise<TreeSnapshot> => {
  const names = [
    ...new Set(
      families.flatMap(([partners, children]) => [...partners, ...children])
    ),
  ];
  const gedcom = [
    "0 HEAD",
    "1 GEDC",
    "2 VERS 5.5.1",
    "1 CHAR UTF-8",
    ...names.flatMap((name) => [
      `0 @${name}@ INDI`,
      `1 NAME ${name}`,
      "1 BIRT",
      `2 DATE ${born[name] ?? 1950}`,
      ...families.flatMap(([partners, children, tie], index) => [
        ...(children.includes(name)
          ? [`1 FAMC @F${index}@`, ...(tie ? [`2 PEDI ${tie}`] : [])]
          : []),
        ...(partners.includes(name) ? [`1 FAMS @F${index}@`] : []),
      ]),
    ]),
    ...families.flatMap(([[first, second], children], index) => [
      `0 @F${index}@ FAM`,
      ...(first ? [`1 HUSB @${first}@`] : []),
      ...(second ? [`1 WIFE @${second}@`] : []),
      ...children.map((child) => `1 CHIL @${child}@`),
    ]),
    "0 TRLR",
  ].join("\n");
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await importGedcom({ store }, new TextEncoder().encode(gedcom));
  return await loadSnapshot(store.db);
};
