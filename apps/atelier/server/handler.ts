import { createGateway } from "ai";
import { z } from "zod";

import type { ResearchLine } from "../src/protocol.ts";
import type { ResearchRefusal } from "../src/research/refusal.ts";
import type { ResearchBrief } from "../src/research/types.ts";
import { findRelatives } from "./agents.ts";
import type { AgentModels } from "./agents.ts";
import { createArchives } from "./archives.ts";
import { createNewspapers } from "./newspapers.ts";
import type { PassageSource } from "./passages.ts";
import { createWikiTree } from "./wikitree.ts";
import type { WikiTree } from "./wikitree.ts";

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

/** Only our own page may use this server, not another site's. */
const isFromOurPage = (request: Request): boolean =>
  request.headers.get("sec-fetch-site") === "same-origin";

const briefOf = async (request: Request): Promise<ResearchBrief | null> => {
  try {
    return briefSchema.safeParse(await request.json()).data ?? null;
  } catch {
    return null;
  }
};

const BEARER = /^Bearer (?<key>[\w.-]{8,512})$/u;

/**
 * The user's own key. There is no other: without it nothing is asked, so a
 * search is never paid for by whoever runs this server. It is used for this
 * one request, neither kept nor logged.
 */
const keyOf = (request: Request): string | null =>
  BEARER.exec(request.headers.get("authorization") ?? "")?.groups?.key ?? null;

const REFUSALS: Partial<Record<number, ResearchRefusal>> = {
  401: "key",
  402: "credit",
  403: "key",
};

/** The gateway's errors carry the status it answered with. */
const refusalOf = (error: unknown): ResearchRefusal | null => {
  if (
    error instanceof Error &&
    "statusCode" in error &&
    typeof error.statusCode === "number"
  ) {
    return REFUSALS[error.statusCode] ?? null;
  }
  return null;
};

const DEFAULT_MODEL = "anthropic/claude-sonnet-5.6";

const modelsFor = (key: string): AgentModels => {
  const gateway = createGateway({ apiKey: key });
  const {
    ATELIER_ARCHIVIST_MODEL,
    ATELIER_READER_MODEL,
    ATELIER_RESEARCHER_MODEL,
    ATELIER_SCEPTIC_MODEL,
  } = process.env;
  return {
    archivist: gateway(ATELIER_ARCHIVIST_MODEL || DEFAULT_MODEL),
    reader: gateway(ATELIER_READER_MODEL || DEFAULT_MODEL),
    researcher: gateway(ATELIER_RESEARCHER_MODEL || DEFAULT_MODEL),
    sceptic: gateway(ATELIER_SCEPTIC_MODEL || DEFAULT_MODEL),
  };
};

export interface HandlerDeps {
  archives?: PassageSource;
  modelsOf?: (key: string) => AgentModels;
  newspapers?: PassageSource;
  wikiTree?: WikiTree;
}

/**
 * Answers a brief with one JSON object per line: every step as it happens,
 * then the result, or that the search failed.
 */
export const handleResearch = async (
  request: Request,
  {
    archives = createArchives(),
    modelsOf = modelsFor,
    newspapers = createNewspapers(),
    wikiTree = createWikiTree(),
  }: HandlerDeps = {}
): Promise<Response> => {
  if (!isFromOurPage(request)) {
    return new Response(null, { status: 403 });
  }
  const key = keyOf(request);
  if (!key) {
    return new Response(null, { status: 401 });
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
        const result = await findRelatives(brief, {
          archives,
          models: modelsOf(key),
          newspapers,
          onStep: (step) => {
            say({ step, type: "step" });
          },
          signal,
          wikiTree,
        });
        say({ result, type: "result" });
      } catch (error) {
        if (!signal.aborted) {
          // The name says enough; the message may quote what was searched.
          console.error(
            "research failed:",
            error instanceof Error ? error.name : "unknown"
          );
        }
        say({ refusal: refusalOf(error), type: "failed" });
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
