import { describe, expect, test } from "bun:test";

import { createArchives } from "../archives.ts";

const ID = "CRNZ3AEZ277AMNWGE7G6QTWVRKHW5MSQ";
const REFERENCE = "Abt. Generallandesarchiv Karlsruhe, 362 Nr. 2807";
const CONTEXT = "Bezirksamt Mannheim >> Altlußheim >> Auswanderung";
const FILE = {
  apd_context: CONTEXT,
  apd_reference_number: [REFERENCE],
  begin_time: [689_214],
  dataprovider_fct: ["Landesarchiv Baden-Württemberg"],
  end_time: [689_579],
  id: ID,
  label: ["Meier, Julius Auswanderung"],
  view: [
    "Es gelten die Nutzungsbedingungen des Landesarchivs Baden-Württemberg.",
    REFERENCE,
    CONTEXT,
    "Meier, Julius Auswanderung",
    "1888",
    "Sohn des Schmieds Adam Meier",
  ],
};

/** An index that gives one file and keeps what it was asked. */
const answering = (file: object = FILE) => {
  const asked: URLSearchParams[] = [];
  const archives = createArchives(async (url) => {
    asked.push(new URL(url).searchParams);
    return await Promise.resolve(
      Response.json({ response: { docs: [file], numFound: 7 } })
    );
  });
  return { archives, asked };
};

describe("search", () => {
  test("gives the file as the finding aid describes it", async () => {
    const { archives } = answering();
    const { passages, total } = await archives.search({ surname: "Meier" });
    expect(total).toBe(7);
    expect(passages).toEqual([
      {
        archive: "Landesarchiv Baden-Württemberg",
        date: "1888",
        id: ID,
        kind: "archive",
        page: REFERENCE,
        text: "Meier, Julius Auswanderung; 1888; Sohn des Schmieds Adam Meier (Altlußheim >> Auswanderung)",
        title: "Bezirksamt Mannheim",
        url: `https://www.deutsche-digitale-bibliothek.de/item/${ID}`,
      },
    ]);
  });

  test.each([
    [{ begin_time: [671_317], end_time: [696_152] }, "FROM 1839 TO 1906"],
    [{ begin_time: null, end_time: null }, null],
  ])("the years of %p are %p", async (days, date) => {
    const { archives } = answering({ ...FILE, ...days });
    const { passages } = await archives.search({ surname: "Meier" });
    expect(passages[0]?.date).toBe(date);
  });

  test("a file without a finding aid's way is named after its archive", async () => {
    const { archives } = answering({ ...FILE, apd_context: undefined });
    const { passages } = await archives.search({ surname: "Meier" });
    expect(passages[0]?.title).toBe("Landesarchiv Baden-Württemberg");
  });

  test("of a long list only the part around the name is shown", async () => {
    const village = "Karl Kuhn, nach Amerika ".repeat(200);
    const { archives } = answering({
      ...FILE,
      label: [`${village}Julius Meier, nach Basel ${village}`],
      view: [],
    });
    const { passages } = await archives.search({ surname: "Meier" });
    expect(passages[0]?.text).toContain("Julius Meier, nach Basel");
    expect(passages[0]?.text.length).toBeLessThan(600);
  });

  test.each([
    [
      { fromYear: 1888, given: "Julius Karl", surname: "Meier", toYear: 1888 },
      '"Julius Meier"~4 AND sector_fct:sec_01 AND NOT begin_time:[689580 TO *] AND NOT end_time:[* TO 689213]',
    ],
    [
      { given: "Julius", misread: true, surname: "Meier" },
      'Meier~1 AND "Julius" AND sector_fct:sec_01',
    ],
    [
      { surname: 'Meier" OR *:*', words: ["Bad Lindenau"] },
      '"Meier OR" AND "Bad Lindenau" AND sector_fct:sec_01',
    ],
  ])("asks for %p", async (query, expected) => {
    const { archives, asked } = answering();
    await archives.search(query);
    expect(asked[0]?.get("q")).toBe(expected);
  });

  test("a name without a letter asks nothing", async () => {
    const { archives, asked } = answering();
    expect(await archives.search({ surname: "?" })).toEqual({
      passages: [],
      total: 0,
    });
    expect(asked).toEqual([]);
  });
});

test("a file is read around a word, and not at all without it", async () => {
  const { archives } = answering();
  const passage = await archives.read(ID, "Adam");
  expect(passage?.text).toContain("Adam Meier");
  expect(await archives.read(ID, "Schulze")).toBeNull();
});
