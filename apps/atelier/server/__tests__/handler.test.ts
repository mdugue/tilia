import { describe, expect, test } from "bun:test";

import { MockLanguageModelV4 } from "ai/test";

import { createResearch } from "../../src/research/client.ts";
import type { ResearchBrief, ResearchStep } from "../../src/research/types.ts";
import { createArchives } from "../archives.ts";
import { handleResearch } from "../handler.ts";
import { createNewspapers } from "../newspapers.ts";
import type { PassageSource } from "../passages.ts";
import { createWikiTree } from "../wikitree.ts";
import { parametersOf, PEOPLE, SEARCH } from "./family.ts";

const KEY = "vck_test-key";
const nothing = { date: null, place: null };
const BRIEF: ResearchBrief = {
  language: "de",
  person: {
    birth: { date: "1801", place: "Lindenau" },
    death: nothing,
    given: "Johann",
    sex: "M",
    surname: "Meier",
  },
  relatives: [
    {
      person: {
        birth: { date: "1805", place: null },
        death: nothing,
        given: "Anna",
        sex: "F",
        surname: "Schäfer",
      },
      relation: "partner",
    },
  ],
};

const wikiTree = createWikiTree(async (_url, init) => {
  const parameters = await parametersOf(init);
  const action = parameters.get("action");
  return await Promise.resolve(
    Response.json(action === "getPeople" ? PEOPLE : SEARCH)
  );
});

const PAGE_ID = "ISSUE1-ALTO1_DDB_FULLTEXT";
const NOTICE =
  "Lindenau. Geftern verschied der Bauer Johann Meier, 56 Jahre alt.";
const newspapers = createNewspapers(
  async () =>
    await Promise.resolve(
      Response.json({
        highlighting: { [PAGE_ID]: { plainpagefulltext: [NOTICE] } },
        response: {
          docs: [
            {
              id: PAGE_ID,
              pagenumber: 4,
              paper_title: "Lindenauer Bote",
              plainpagefulltext: `Getreide 3 Thlr. ${NOTICE} Zu verkaufen ein Pferd.`,
              publication_date: "1857-12-14T12:00:00Z",
            },
          ],
          numFound: 1,
        },
      })
    )
);

const FILE_ID = "FILE1";
const FILE_TEXT = "Meier, Johann, Bauer in Lindenau: Auswanderung nach Amerika";
const archives = createArchives(
  async () =>
    await Promise.resolve(
      Response.json({
        response: {
          docs: [
            {
              apd_context: "Amt Lindenau",
              apd_reference_number: ["12 Nr. 7"],
              dataprovider_fct: ["Staatsarchiv Tannberg"],
              id: FILE_ID,
              label: [FILE_TEXT],
            },
          ],
          numFound: 1,
        },
      })
    )
);

type Turn = { tool: string; input: unknown } | { answer: unknown };

/** A model that says these turns, one after the other. */
const scripted = (turns: Turn[], failure?: Error) => {
  const prompts: string[] = [];
  const model = new MockLanguageModelV4({
    doGenerate: async ({ prompt }) => {
      prompts.push(JSON.stringify(prompt));
      const turn = turns[prompts.length - 1];
      if (failure) {
        throw failure;
      }
      if (!turn) {
        throw new Error("The model was asked more often than expected.");
      }
      const isCall = "tool" in turn;
      return await Promise.resolve({
        content: [
          isCall
            ? {
                input: JSON.stringify(turn.input),
                toolCallId: `call-${prompts.length}`,
                toolName: turn.tool,
                type: "tool-call" as const,
              }
            : { text: JSON.stringify(turn.answer), type: "text" as const },
        ],
        finishReason: {
          raw: undefined,
          unified: isCall ? ("tool-calls" as const) : ("stop" as const),
        },
        usage: {
          inputTokens: {
            cacheRead: undefined,
            cacheWrite: undefined,
            noCache: 1,
            total: 1,
          },
          outputTokens: { reasoning: undefined, text: 1, total: 1 },
        },
        warnings: [],
      });
    },
  });
  return { model, prompts };
};

/** The app's side and the server's side, without a network between them. */
const search = async (
  turns: Turn[],
  {
    digging = [{ answer: { notices: [] } }],
    failure,
    portal = newspapers,
    reading = [{ answer: { notices: [] } }],
  }: {
    digging?: Turn[];
    failure?: Error;
    portal?: PassageSource;
    reading?: Turn[];
  } = {}
) => {
  const { model, prompts } = scripted(turns, failure);
  const reader = scripted(reading, failure);
  const archivist = scripted(digging, failure);
  const keys: string[] = [];
  const steps: ResearchStep[] = [];
  const research = createResearch(async (url, init) => {
    const request = new Request(new URL(url, "http://localhost"), init);
    request.headers.set("sec-fetch-site", "same-origin");
    return await handleResearch(request, {
      archives,
      modelsOf: (key) => {
        keys.push(key);
        return {
          archivist: archivist.model,
          reader: reader.model,
          researcher: model,
          sceptic: model,
        };
      },
      newspapers: portal,
      wikiTree,
    });
  });
  const result = await research.findRelatives(BRIEF, {
    key: KEY,
    onStep: (step) => {
      steps.push(step);
    },
    signal: new AbortController().signal,
  });
  return { ...result, keys, prompts, steps };
};

const match = (id: string) => ({
  agrees: ["Geburtsjahr 1801 stimmt überein."],
  confidence: "likely",
  differs: [],
  id,
});

const ask = async (
  body: unknown,
  site: string,
  authorization = `Bearer ${KEY}`
) => {
  const { status } = await handleResearch(
    new Request("http://localhost/api/research", {
      body: JSON.stringify(body),
      headers: { authorization, "sec-fetch-site": site },
      method: "POST",
    })
  );
  return status;
};

const readMeier: Turn[] = [
  { input: { id: "Meier-1" }, tool: "readEntry" },
  { answer: { matches: [match("Meier-1")] } },
];
/** Reads the page and quotes it, about the relative with this number. */
const quoting = (quote: string, about = 0): Turn[] => [
  { input: { id: PAGE_ID, word: "Meier" }, tool: "readText" },
  {
    answer: {
      notices: [
        {
          about,
          check: "Der Sterbeeintrag.",
          agrees: ["Der Ort stimmt überein."],
          confidence: "likely",
          differs: [],
          id: PAGE_ID,
          quote,
        },
      ],
    },
  },
];

describe("handleResearch", () => {
  test("searches, reads, has the match reviewed and streams the steps", async () => {
    const { keys, matches, prompts, steps } = await search([
      { input: { birthYear: 1801, surname: "Meier" }, tool: "searchPersons" },
      { input: { id: "Meier-1" }, tool: "readEntry" },
      { answer: { matches: [match("Meier-1")] } },
      {
        answer: {
          holds: false,
          notices: [],
          objections: ["Der Ort ist häufig."],
        },
      },
    ]);
    expect(steps).toEqual([
      { kind: "search", site: "WikiTree", what: "Meier 1801" },
      { kind: "read", site: "WikiTree", what: "Meier-1" },
      { kind: "review" },
    ]);
    expect(matches).toHaveLength(1);
    expect(matches[0]).toMatchObject({
      confidence: "possible",
      objections: ["Der Ort ist häufig."],
      record: { person: { id: "Meier-1" }, site: "WikiTree" },
    });
    // It runs on the key that came with the request.
    expect(keys).toEqual([KEY]);
    // The relatives come from the source, all of them.
    expect(matches[0]?.record.relatives).toHaveLength(4);
    // The sceptic is not told why the researcher chose the entry.
    expect(prompts.at(-1)).not.toContain("stimmt überein");
  });

  test("an entry judged by the hit alone is read for its relatives", async () => {
    const { matches } = await search([
      { input: { birthYear: 1801, surname: "Meier" }, tool: "searchPersons" },
      { answer: { matches: [match("Meier-1")] } },
      { answer: { holds: true, notices: [], objections: [] } },
    ]);
    expect(matches[0]?.record.relatives).toHaveLength(4);
  });

  test("an entry the source never returned does not count", async () => {
    const { matches, steps } = await search([
      { answer: { matches: [match("Meier-999")] } },
    ]);
    expect(matches).toEqual([]);
    expect(steps).toEqual([]);
  });

  test("holds a notice from a newspaper against the entry", async () => {
    // Asked at the same time, so in either order: one answer fits both.
    const verdict = {
      answer: {
        holds: true,
        notices: [
          { number: 1, reason: "Beide in Lindenau.", verdict: "supports" },
          { number: 9, reason: "Gibt es nicht.", verdict: "contradicts" },
        ],
        objections: [],
      },
    };
    const { matches, notices, prompts, unreachable } = await search(
      [...readMeier, verdict, verdict],
      { reading: quoting(NOTICE) }
    );
    expect(notices).toMatchObject([
      {
        confidence: "likely",
        passage: {
          date: "14 DEC 1857",
          page: "4",
          title: "Lindenauer Bote",
          text: NOTICE,
        },
      },
    ]);
    expect(matches[0]?.witnesses).toEqual([
      { passageId: PAGE_ID, reason: "Beide in Lindenau.", verdict: "supports" },
    ]);
    expect(unreachable).toEqual([]);
    // Neither is told why the other source's find was chosen.
    expect(prompts.join("")).not.toContain("Der Ort stimmt überein");
  });

  test("a notice about a relative is held against them", async () => {
    const turns: Turn[] = [
      { answer: { matches: [] } },
      { answer: { holds: true, objections: [] } },
    ];
    const ofRelative = await search(turns, { reading: quoting(NOTICE, 1) });
    expect(ofRelative.notices[0]?.about).toBe(0);
    expect(ofRelative.prompts.at(-1)).toContain("about a relative");
    // A number the brief does not have is nobody: the person themselves.
    const ofNobody = await search(turns, { reading: quoting(NOTICE, 99) });
    expect(ofNobody.notices[0]?.about).toBeNull();
    expect(ofNobody.prompts.at(-1)).not.toContain("about a relative");
  });

  test("a notice can be quoted from the hit that showed it", async () => {
    const [, answer] = quoting(NOTICE);
    const { notices } = await search(
      [
        { answer: { matches: [] } },
        { answer: { holds: true, objections: [] } },
      ],
      {
        reading: [
          { input: { surname: "Meier" }, tool: "searchTexts" },
          ...(answer ? [answer] : []),
        ],
      }
    );
    expect(notices.map(({ passage }) => passage.text)).toEqual([NOTICE]);
  });

  test("a notice that does not stand on the page does not count", async () => {
    const { notices } = await search([{ answer: { matches: [] } }], {
      reading: quoting("Geftern verschied der Bauer Hans Meier aus Lindenau."),
    });
    expect(notices).toEqual([]);
  });

  test("a file in an archive is found and held against the entry", async () => {
    const verdict = {
      answer: {
        holds: true,
        notices: [
          { number: 1, reason: "Beide in Lindenau.", verdict: "supports" },
        ],
        objections: [],
      },
    };
    const { matches, notices, prompts, steps } = await search(
      [...readMeier, verdict, verdict],
      {
        digging: [
          {
            input: { surname: "Meier", words: ["Auswanderung"] },
            tool: "searchTexts",
          },
          {
            answer: {
              notices: [
                {
                  about: 0,
                  check: "Der Sterbeeintrag.",
                  agrees: [],
                  confidence: "likely",
                  differs: [],
                  id: FILE_ID,
                  quote: FILE_TEXT,
                },
              ],
            },
          },
        ],
      }
    );
    expect(steps).toContainEqual({
      kind: "search",
      site: "Deutsche Digitale Bibliothek",
      what: "Meier Auswanderung",
    });
    expect(notices).toMatchObject([
      {
        passage: {
          archive: "Staatsarchiv Tannberg",
          kind: "archive",
          text: FILE_TEXT,
        },
        site: "Deutsche Digitale Bibliothek",
      },
    ]);
    expect(matches[0]?.witnesses).toHaveLength(1);
    expect(prompts.join("")).toContain("file 12 Nr. 7");
  });

  test("a source that does not answer is named, the other still counts", async () => {
    const { matches, unreachable } = await search(
      [...readMeier, { answer: { holds: true, notices: [], objections: [] } }],
      {
        portal: createNewspapers(
          async () => await Promise.resolve(new Response(null, { status: 503 }))
        ),
        reading: [
          { input: { surname: "Meier" }, tool: "searchTexts" },
          { answer: { notices: [] } },
        ],
      }
    );
    expect(matches).toHaveLength(1);
    expect(unreachable).toEqual(["DDB-Zeitungsportal"]);
  });

  test("a failing model ends as a failure, without its message", async () => {
    await expect(search([])).rejects.toThrow("ended without an answer");
  });

  test("refuses other sites and anything that is no brief", async () => {
    expect(await ask(BRIEF, "cross-site")).toBe(403);
    expect(await ask({ person: "Johann" }, "same-origin")).toBe(400);
  });

  test("asks nothing without a key of the user's own", async () => {
    expect(await ask(BRIEF, "same-origin", "")).toBe(401);
    expect(await ask(BRIEF, "same-origin", "Bearer ")).toBe(401);
  });

  test.each([
    [401, "key"],
    [402, "credit"],
  ] as const)(
    "a provider answering %d says it is the %s",
    async (statusCode, refusal) => {
      const failure = Object.assign(new Error("no"), { statusCode });
      await expect(search([], { failure })).rejects.toMatchObject({ refusal });
    }
  );
});
