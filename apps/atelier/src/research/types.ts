import type { Locale, Sex } from "@urahn/core";
/*
 * What a research run is asked and what it brings back. Plain JSON, because
 * it travels between the app and the server that searches (Atelier ADR 001).
 */

/** One dated and placed fact, as it stands in the tree or in a record. */
export interface ResearchFact {
  /** Canonical string of a `HistoricalDate`. */
  date: string | null;
  /** "Lindenau, Kreis Tannberg, Sachsen". */
  place: string | null;
}

export interface ResearchPerson {
  given: string | null;
  /** The surname at birth, as far as it is known. */
  surname: string | null;
  sex: Sex;
  birth: ResearchFact;
  death: ResearchFact;
}

export const RESEARCH_RELATIONS = [
  "parent",
  "partner",
  "child",
  "sibling",
] as const;
export type ResearchRelation = (typeof RESEARCH_RELATIONS)[number];

/** Whom to look for, with the relatives that tell them from a namesake. */
export interface ResearchBrief {
  person: ResearchPerson;
  relatives: { relation: ResearchRelation; person: ResearchPerson }[];
  /** The language the reasons are written in. */
  language: Locale;
}

/** A person as a source holds them. */
export interface RecordPerson extends ResearchPerson {
  /** The entry's name at the source, e.g. `Lindner-42`. */
  id: string;
  url: string;
}

export interface RecordRelative {
  relation: ResearchRelation;
  person: RecordPerson;
  /** For a child: the entry of its other parent, where the source has one. */
  coParentId: string | null;
}

/** An entry about one person at a source, with the relatives it names. */
export interface ResearchRecord {
  /** Title and kind of the source, as it is cited: "WikiTree". */
  site: string;
  person: RecordPerson;
  relatives: RecordRelative[];
}

/**
 * An entry that may be about the person sought. The entry comes from the
 * source as it is; only the judgement about it is the agents'.
 */
export interface ResearchMatch {
  record: ResearchRecord;
  confidence: "likely" | "possible";
  agrees: string[];
  differs: string[];
  /** What the second look found against it. */
  objections: string[];
  /** What the notices found in newspapers and archives say about it. */
  witnesses: ResearchWitness[];
}

/**
 * A text that names somebody: a passage on a page of a newspaper as a
 * machine read it, or what an archive's finding aid says of a file.
 */
export interface Passage {
  kind: "newspaper" | "archive";
  /** The page or file at the portal. */
  id: string;
  url: string;
  /** The newspaper, or the fonds the file belongs to. */
  title: string;
  /** The archive that keeps the file. */
  archive: string | null;
  /** The day of the issue or the years of the file, as a canonical date. */
  date: string | null;
  /** The page, or the file's reference number. */
  page: string | null;
  text: string;
}

/** A passage that may be about the person sought. */
export interface ResearchNotice {
  /** The portal the passage comes from. */
  site: string;
  passage: Passage;
  /** Whom it names: a place in the brief's relatives, `null` the person. */
  about: number | null;
  confidence: "likely" | "possible";
  agrees: string[];
  differs: string[];
  objections: string[];
  /** What would settle whether it is them, in one sentence. */
  check: string | null;
}

/** One notice held against one entry of another source. */
export interface ResearchWitness {
  /** The `passage.id` of the notice. */
  passageId: string;
  verdict: "supports" | "contradicts";
  reason: string;
}

/** What a run brings back, each source by itself. */
export interface ResearchResult {
  matches: ResearchMatch[];
  notices: ResearchNotice[];
  /** Sources that did not answer: nothing found there means nothing. */
  unreachable: string[];
}

export type ResearchStep =
  | { kind: "search"; site: string; what: string }
  | { kind: "read"; site: string; what: string }
  | { kind: "review" };

export interface ResearchOptions {
  /** The user's own key for the model: they pay for their searches. */
  key: string;
  onStep: (step: ResearchStep) => void;
  signal: AbortSignal;
}

/** Searches public sources for a person; absent where nothing is asked. */
export interface ResearchAdapter {
  /** Rejects with `ResearchRefusedError` where the key was turned away. */
  findRelatives: (
    brief: ResearchBrief,
    options: ResearchOptions
  ) => Promise<ResearchResult>;
}
