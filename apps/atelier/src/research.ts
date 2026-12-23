import { ResearchRefusedError } from "@urahn/core";
import type { ResearchAdapter, ResearchMatch } from "@urahn/core";

import { isResearchLine } from "./protocol";
import type { ResearchLine } from "./protocol";

/**
 * Reads the lines of a stream.
 * @yields {ResearchLine} each line as soon as it is whole
 */
const linesOf = async function* linesOf(
  body: ReadableStream<Uint8Array>
): AsyncGenerator<ResearchLine> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let rest = "";
  while (true) {
    // oxlint-disable-next-line no-await-in-loop -- a stream is read in order
    const { done, value } = await reader.read();
    const parts = (rest + decoder.decode(value, { stream: !done })).split("\n");
    rest = done ? "" : (parts.pop() ?? "");
    for (const part of parts) {
      if (part) {
        const line: unknown = JSON.parse(part);
        if (isResearchLine(line)) {
          yield line;
        }
      }
    }
    if (done) {
      return;
    }
  }
};

/** Has the server of Urahn Atelier search (`/api/research`). */
export const createResearch = (
  request: (url: string, init: RequestInit) => Promise<Response> = fetch
): ResearchAdapter => ({
  findRelatives: async (brief, { key, onStep, signal }) => {
    const response = await request("/api/research", {
      body: JSON.stringify(brief),
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      method: "POST",
      signal,
    });
    if (!(response.ok && response.body)) {
      throw new Error(`The search answered with status ${response.status}.`);
    }
    let matches: ResearchMatch[] | null = null;
    for await (const line of linesOf(response.body)) {
      if (line.type === "step") {
        onStep(line.step);
      } else if (line.type === "matches") {
        ({ matches } = line);
      } else if (line.refusal) {
        throw new ResearchRefusedError(line.refusal);
      }
    }
    if (!matches) {
      throw new Error("The search ended without an answer.");
    }
    return matches;
  },
});
