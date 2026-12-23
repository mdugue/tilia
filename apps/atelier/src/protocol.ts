import type { ResearchMatch, ResearchStep } from "@urahn/core";

/** One line of the answer of `/api/research`. */
export type ResearchLine =
  | { type: "step"; step: ResearchStep }
  | { type: "matches"; matches: ResearchMatch[] }
  | { type: "failed" };

/** Our own server, one build: a glance at the shape is enough. */
export const isResearchLine = (line: unknown): line is ResearchLine =>
  typeof line === "object" && line !== null && "type" in line;
