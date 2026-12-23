import { describe, expect, test } from "bun:test";

import type { ResearchBrief, ResearchStep } from "@urahn/core";
import { MockLanguageModelV4 } from "ai/test";

import { createResearch } from "../../src/research.ts";
import { handleResearch } from "../handler.ts";
import { createWikiTree } from "../wikitree.ts";
import { parametersOf, PEOPLE, SEARCH } from "./family.ts";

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
  relatives: [],
};

const wikiTree = createWikiTree(async (_url, init) => {
  const parameters = await parametersOf(init);
  const action = parameters.get("action");
  return await Promise.resolve(
    Response.json(action === "getPeople" ? PEOPLE : SEARCH)
  );
});

type Turn = { tool: string; input: unknown } | { answer: unknown };

/** A model that says these turns, one after the other. */
const scripted = (turns: Turn[]) => {
  const prompts: string[] = [];
  const model = new MockLanguageModelV4({
    doGenerate: async ({ prompt }) => {
      prompts.push(JSON.stringify(prompt));
      const turn = turns[prompts.length - 1];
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
const search = async (turns: Turn[]) => {
  const { model, prompts } = scripted(turns);
  const steps: ResearchStep[] = [];
  const research = createResearch(async (url, init) => {
    const request = new Request(new URL(url, "http://localhost"), init);
    request.headers.set("sec-fetch-site", "same-origin");
    return await handleResearch(request, { model, wikiTree });
  });
  const matches = await research.findRelatives(BRIEF, {
    onStep: (step) => {
      steps.push(step);
    },
    signal: new AbortController().signal,
  });
  return { matches, prompts, steps };
};

const match = (id: string) => ({
  agrees: ["Geburtsjahr 1801 stimmt überein."],
  confidence: "likely",
  differs: [],
  id,
});

const ask = async (body: unknown, site: string) => {
  const { status } = await handleResearch(
    new Request("http://localhost/api/research", {
      body: JSON.stringify(body),
      headers: { "sec-fetch-site": site },
      method: "POST",
    })
  );
  return status;
};

describe("handleResearch", () => {
  test("searches, reads, has the match reviewed and streams the steps", async () => {
    const { matches, prompts, steps } = await search([
      { input: { birthYear: 1801, surname: "Meier" }, tool: "searchPersons" },
      { input: { id: "Meier-1" }, tool: "readEntry" },
      { answer: { matches: [match("Meier-1")] } },
      { answer: { holds: false, objections: ["Der Ort ist häufig."] } },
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
    // The relatives come from the source, all of them.
    expect(matches[0]?.record.relatives).toHaveLength(4);
    // The sceptic is not told why the researcher chose the entry.
    expect(prompts.at(-1)).not.toContain("stimmt überein");
  });

  test("an entry the source never returned does not count", async () => {
    const { matches, steps } = await search([
      { answer: { matches: [match("Meier-999")] } },
    ]);
    expect(matches).toEqual([]);
    expect(steps).toEqual([]);
  });

  test("a failing model ends as a failure, without its message", async () => {
    await expect(search([])).rejects.toThrow("ended without an answer");
  });

  test("refuses other sites and anything that is no brief", async () => {
    expect(await ask(BRIEF, "cross-site")).toBe(403);
    expect(await ask({ person: "Johann" }, "same-origin")).toBe(400);
  });
});
