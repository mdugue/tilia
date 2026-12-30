import type { ResearchRefusal } from "./research/refusal";
import type { ResearchResult, ResearchStep } from "./research/types";
/** One line of the answer of `/api/research`. */
export type ResearchLine =
  | { type: "step"; step: ResearchStep }
  | { type: "result"; result: ResearchResult }
  | { type: "failed"; refusal: ResearchRefusal | null };

/** Our own server, one build: a glance at the shape is enough. */
export const isResearchLine = (line: unknown): line is ResearchLine =>
  typeof line === "object" && line !== null && "type" in line;
