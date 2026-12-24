import { describe, expect, test } from "bun:test";

import { createNewspapers } from "../newspapers.ts";
import { windowsAround } from "../passages.ts";

const ID = "AUB6FPO62MVCCD7PNCJZ3ZFTRULVA3NF-ALTO6951449_DDB_FULLTEXT";

/** An index that gives one page and keeps what it was asked. */
const answering = (page: object, highlighting?: object) => {
  const asked: URLSearchParams[] = [];
  const newspapers = createNewspapers(async (url) => {
    asked.push(new URL(url).searchParams);
    return await Promise.resolve(
      Response.json({
        highlighting,
        response: { docs: [{ id: ID, ...page }], numFound: 31 },
      })
    );
  });
  return { asked, newspapers };
};

describe("search", () => {
  test("gives the page as the portal shows it", async () => {
    const { newspapers } = answering(
      {
        pagenumber: 2,
        paper_title: "Kölnische Zeitung",
        publication_date: "1857-12-14T12:00:00Z",
      },
      { [ID]: { plainpagefulltext: ["der Bauer <em>Meier</em>\n in"] } }
    );
    const { passages, total } = await newspapers.search({ surname: "Meier" });
    expect(total).toBe(31);
    expect(passages).toEqual([
      {
        archive: null,
        date: "14 DEC 1857",
        id: ID,
        kind: "newspaper",
        page: "2",
        text: "der Bauer Meier in",
        title: "Kölnische Zeitung",
        url: "https://www.deutsche-digitale-bibliothek.de/newspaper/item/AUB6FPO62MVCCD7PNCJZ3ZFTRULVA3NF?issuepage=2",
      },
    ]);
  });

  test.each([
    [
      { fromYear: 1850, given: "Johann Georg", surname: "Meier", toYear: 1860 },
      'type:page AND plainpagefulltext:"Johann Meier"~4 AND publication_date:[1850-01-01T00:00:00Z TO 1860-12-31T23:59:59Z]',
    ],
    [
      { misread: true, surname: "Meier", toYear: 1860 },
      "type:page AND plainpagefulltext:Meier~1 AND publication_date:[* TO 1860-12-31T23:59:59Z]",
    ],
    [
      { surname: 'Meier" OR *:*', words: ["Bad Lindenau", "(*)"] },
      'type:page AND plainpagefulltext:"Meier OR" AND plainpagefulltext:"Bad Lindenau"',
    ],
  ])("asks for %p", async (query, expected) => {
    const { asked, newspapers } = answering({});
    await newspapers.search(query);
    expect(asked[0]?.get("q")).toBe(expected);
  });

  test.each([
    [
      "Düsseldorfer Zeitung : politisches Unterhaltungsblatt",
      "Düsseldorfer Zeitung",
    ],
    [
      "Berliner Tageblatt und Handels-Zeitung, Abend-Ausgabe",
      "Berliner Tageblatt und Handels-Zeitung",
    ],
    ["Leipziger Tageblatt : Amtsblatt, 02-Abendausgabe", "Leipziger Tageblatt"],
  ])("%s is one paper: %s", async (title, paper) => {
    const { newspapers } = answering({ paper_title: title });
    const { passages } = await newspapers.search({ surname: "Meier" });
    expect(passages[0]?.title).toBe(paper);
  });

  test("a name without a letter asks nothing", async () => {
    const { asked, newspapers } = answering({});
    expect(await newspapers.search({ surname: "?" })).toEqual({
      passages: [],
      total: 0,
    });
    expect(asked).toEqual([]);
  });
});

test("only the text around the word is read of a page", () => {
  const far = "x ".repeat(2000);
  const text = `${far}Meier hier${far}und MEIER dort${far}`;
  const read = windowsAround(text, "Meier");
  expect(read).toContain("Meier hier");
  expect(read).toContain("MEIER dort");
  expect(read).toContain(" […] ");
  expect(read.length).toBeLessThan(5000);
  expect(windowsAround(text, "Schulze")).toBe("");
});

/** An index that answers with these statuses, one after another. */
const answeringWith = (...statuses: number[]) => {
  const asked: string[] = [];
  const newspapers = createNewspapers(async (url) => {
    const status = statuses[asked.length] ?? 200;
    asked.push(url);
    return await Promise.resolve(
      Response.json({ response: { docs: [], numFound: 7 } }, { status })
    );
  });
  return { asked, newspapers };
};

describe("a crowded index", () => {
  test("is asked again", async () => {
    const { asked, newspapers } = answeringWith(500, 503);
    const { total } = await newspapers.search({ surname: "Meier" });
    expect(total).toBe(7);
    expect(asked).toHaveLength(3);
  });

  test("is given up after three times", async () => {
    const { asked, newspapers } = answeringWith(500, 500, 500);
    await expect(newspapers.search({ surname: "Meier" })).rejects.toThrow(
      "status 500"
    );
    expect(asked).toHaveLength(3);
  });

  test("is not asked again after a refusal", async () => {
    const { asked, newspapers } = answeringWith(400);
    await expect(newspapers.search({ surname: "Meier" })).rejects.toThrow(
      "status 400"
    );
    expect(asked).toHaveLength(1);
  });

  test("is not asked again once the search has ended", async () => {
    const ended = new AbortController();
    ended.abort();
    const { asked, newspapers } = answeringWith(500);
    await expect(
      newspapers.search({ surname: "Meier" }, ended.signal)
    ).rejects.toThrow("status 500");
    expect(asked).toHaveLength(1);
  });
});
