import type { ResearchBrief } from "@urahn/core";
import { z } from "zod";

import type { ResearchLine } from "../src/protocol.ts";
import { DEFAULT_MODEL, findRelatives } from "./agents.ts";
import type { ResearchDeps } from "./agents.ts";
import { createWikiTree } from "./wikitree.ts";

const MAX_TEXT = 300;
const MAX_RELATIVES = 40;

const text = z.string().max(MAX_TEXT).nullable();
const fact = z.object({ date: text, place: text });
const person = z.object({
  birth: fact,
  death: fact,
  given: text,
  sex: z.enum(["M", "F", "X", "U"]),
  surname: text,
});
const briefSchema: z.ZodType<ResearchBrief> = z.object({
  language: z.enum(["de", "en", "es", "fr", "pt"]),
  person,
  relatives: z
    .array(
      z.object({
        person,
        relation: z.enum(["parent", "partner", "child", "sibling"]),
      })
    )
    .max(MAX_RELATIVES),
});

/** A page of another site must not spend our budget through a visitor. */
const isFromOurPage = (request: Request): boolean =>
  request.headers.get("sec-fetch-site") === "same-origin";

const briefOf = async (request: Request): Promise<ResearchBrief | null> => {
  try {
    return briefSchema.safeParse(await request.json()).data ?? null;
  } catch {
    return null;
  }
};

export type HandlerDeps = Partial<Pick<ResearchDeps, "model" | "wikiTree">>;

/**
 * Answers a brief with one JSON object per line: every step as it happens,
 * then the matches, or that the search failed.
 */
export const handleResearch = async (
  request: Request,
  {
    model = process.env.ATELIER_MODEL || DEFAULT_MODEL,
    wikiTree = createWikiTree(),
  }: HandlerDeps = {}
): Promise<Response> => {
  if (!isFromOurPage(request)) {
    return new Response(null, { status: 403 });
  }
  const brief = await briefOf(request);
  if (!brief) {
    return new Response(null, { status: 400 });
  }
  const gone = new AbortController();
  const signal = AbortSignal.any([gone.signal, request.signal]);
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    cancel: () => {
      gone.abort();
    },
    start: async (controller) => {
      const say = (line: ResearchLine) => {
        if (!signal.aborted) {
          controller.enqueue(encoder.encode(`${JSON.stringify(line)}\n`));
        }
      };
      try {
        const matches = await findRelatives(brief, {
          model,
          onStep: (step) => {
            say({ step, type: "step" });
          },
          signal,
          wikiTree,
        });
        say({ matches, type: "matches" });
      } catch (error) {
        if (!signal.aborted) {
          // The name says enough; the message may quote what was searched.
          console.error(
            "research failed:",
            error instanceof Error ? error.name : "unknown"
          );
        }
        say({ type: "failed" });
      }
      if (!signal.aborted) {
        controller.close();
      }
    },
  });
  return new Response(body, {
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "application/x-ndjson; charset=utf-8",
    },
  });
};
