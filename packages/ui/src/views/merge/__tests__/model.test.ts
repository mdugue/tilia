import { describe, expect, test } from "bun:test";

import { readIncoming } from "@urahn/core";
import type { IncomingTree, TreeSnapshot } from "@urahn/core";

import { NO_ANSWERS } from "../../../state/merging";
import type { MergeAnswers } from "../../../state/merging";
import { mergeModelOf, readingOf } from "../model";

const read = async (...lines: string[]): Promise<IncomingTree> =>
  await readIncoming(
    null,
    new TextEncoder().encode(
      ["0 HEAD", "1 GEDC", "2 VERS 5.5.1", ...lines, "0 TRLR", ""].join("\n")
    ),
    { now: 1_700_000_000_000 }
  );

const person = (xref: string, name: string, birth: string): string[] => [
  `0 @${xref}@ INDI`,
  `1 NAME ${name}`,
  "1 BIRT",
  `2 DATE ${birth}`,
];

const idOf = ({ persons }: TreeSnapshot, xref: string): string =>
  [...persons.values()].find(({ gedcomXref }) => gedcomXref?.includes(xref))
    ?.id ?? "";

const xrefOf = ({ snapshot }: IncomingTree, xref: string): string =>
  snapshot.persons.get(idOf(snapshot, xref))?.gedcomXref ?? "";

const modelOf = (
  here: TreeSnapshot,
  incoming: IncomingTree,
  given: Partial<MergeAnswers>
) => {
  const answers = { ...NO_ANSWERS, ...given };
  const first = readingOf(here, incoming, NO_ANSWERS, null);
  const now = readingOf(here, incoming, answers, null);
  return mergeModelOf(
    here,
    { answers, citeFile: false, incoming },
    null,
    { first, now },
    { text: "", title: "" }
  );
};

describe("what the import page shows after an answer", () => {
  test("an open question no longer offers someone who is taken", async () => {
    const { snapshot: here } = await read(
      ...person("H1", "Anna /Wolf/", "1850"),
      ...person("H2", "Anna /Wolf/", "1851"),
      ...person("H3", "Anna /Wolf/", "1850")
    );
    const file = await read(
      ...person("I1", "Anna /Wolf/", "1850"),
      ...person("I2", "Berta /Wolf/", "1850")
    );
    const before = modelOf(here, file, {});
    expect(before.questions.map(({ hereIds }) => hereIds.length)).toEqual([3]);

    const taken = idOf(here, "H1");
    const { questions } = modelOf(here, file, {
      same: new Map([[xrefOf(file, "I2"), taken]]),
    });
    expect(questions.map(({ isOpen }) => isOpen)).toEqual([true]);
    expect(questions[0]?.hereIds.toSorted()).toEqual(
      [idOf(here, "H2"), idOf(here, "H3")].toSorted()
    );
  });

  test("someone found through an answer and set apart keeps the way back", async () => {
    const FAMILY = ["0 @F1@ FAM", "1 HUSB @P1@", "1 CHIL @P2@"];
    const { snapshot: here } = await read(
      ...person("P1", "Karl /Wolf/", "ABT 1850"),
      ...person("P2", "Sabine /Wolf/", "1880"),
      ...FAMILY
    );
    const file = await read(
      ...person("P1", "Karl /Lang/", "1849"),
      ...person("P2", "Sabine /Lang/", "1890"),
      ...FAMILY
    );
    const same = new Map([[xrefOf(file, "P2"), idOf(here, "P2")]]);
    const father = idOf(here, "P1");
    const listed = (given: Partial<MergeAnswers>) => {
      const { known, same: unchanged } = modelOf(here, file, given);
      return [...known, ...unchanged].some(
        ({ pair }) => pair.hereId === father
      );
    };
    expect(listed({})).toBe(false);
    expect(listed({ same })).toBe(true);
    expect(listed({ apart: new Set([xrefOf(file, "P1")]), same })).toBe(true);
  });
});
