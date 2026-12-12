import type { EventType } from "../schema";
import type { SanityCode } from "./types";

export interface SanityMessage {
  title: string;
  detail: string;
}

/** Everything a template may use. */
export interface MessageArgs {
  /** Display names of `personIds`, in order. */
  names: string[];
  /** Numeric params; missing ones read as 0. */
  num: (key: string) => number;
  /** Text params, such as a span of years ("1883/85"); missing ones read as "". */
  text: (key: string) => string;
  /** Localised label of `params.eventType`. */
  event: string;
}

export type Template = (args: MessageArgs) => SanityMessage;

/** All sanity wording of one language. */
export interface SanityTexts {
  /** Short label of a code, e.g. for filter chips. */
  codes: Record<SanityCode, string>;
  events: Record<EventType, string>;
  templates: Record<SanityCode, Template>;
  unnamed: string;
}

export const name = (args: MessageArgs, index: number): string =>
  args.names[index] ?? "?";

export const plural = (count: number, one: string, many: string): string =>
  `${count} ${count === 1 ? one : many}`;
