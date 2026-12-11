import { dateToColumns, fromGedcom } from "../../dates";
import { CITATION_SOURCE_KINDS, INFORMANT_KINDS } from "../../schema";
import type {
  CitationSourceKind,
  citations,
  GedcomExtensionNode,
  InformantKind,
  repositories,
  sources,
} from "../../schema";
import { toExtension } from "../shared/extensions.ts";
import {
  decodeSourceType,
  decodeTranscriptionStatus,
  encodeSourceType,
} from "../shared/vocabulary.ts";
import { childValue, findChild, pathValue } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";
import {
  dispatch,
  newId,
  orNull,
  preserve,
  preserveShell,
  readAndKept,
  shellNode,
  stampField,
  uidField,
  warn,
} from "./context.ts";
import type {
  Handler,
  Handlers,
  ImportContext,
  Row,
  Target,
} from "./context.ts";
import { attachMedia } from "./media.ts";
import { attachNote, plainNoteText } from "./notes.ts";

const UNKNOWN_SOURCE_TITLE = "Unbekannte Quelle";
const UNTITLED_SOURCE = "Ohne Titel";
const UNNAMED_REPOSITORY = "Unbenanntes Archiv";
const ADDRESS_SEPARATOR = ", ";
const MAX_QUALITY = 3;
const VOID_POINTER = "@VOID@";

interface RecordState<R> {
  row: R;
  target: Target;
  extensions: GedcomExtensionNode[];
}

/** A handler that copies a plain value into an empty text column. */
const textField =
  <R>(set: (row: R, value: string) => boolean): Handler<RecordState<R>> =>
  (_ctx, state, field) =>
    field.value !== undefined &&
    field.pointer === undefined &&
    field.children.length === 0 &&
    set(state.row, field.value);

const WORD_SEPARATOR = /[\s,]+/u;

const wordsOf = (text: string): string[] =>
  text.split(WORD_SEPARATOR).filter(Boolean);

/** Address as one string; the structured parts stay as a shell. */
export const readAddress = (
  ctx: ImportContext,
  addr: GedcomNode
): { address: string | null; extensions: GedcomExtensionNode[] } => {
  const parts = addr.children
    .map((child) => child.value)
    .filter((value) => value !== undefined);
  const address = addr.value ?? (parts.join(ADDRESS_SEPARATOR) || null);
  // The parts stay as written so export gives them back; those the address
  // text already shows word for word (a city, a postal code) are read.
  const shown = new Set(wordsOf(address ?? ""));
  readAndKept(
    ctx,
    addr.children.filter((child) => {
      const words = wordsOf(child.value ?? "");
      return (
        child.children.length === 0 &&
        words.length > 0 &&
        words.every((word) => shown.has(word))
      );
    })
  );
  return { address, extensions: preserveShell(ctx, addr, addr.children) };
};

const noteField =
  <R extends { note?: string | null }>(): Handler<RecordState<R>> =>
  (ctx, state, note) => {
    const text = plainNoteText(note);
    if (text !== undefined && !state.row.note) {
      state.row.note = text;
      return true;
    }
    return attachNote(ctx, state.target, note);
  };

// --- Repositories ----------------------------------------------------------

type RepositoryRow = Row<typeof repositories>;

const setOnce = <R, K extends keyof R>(
  row: R,
  key: K,
  value: R[K]
): boolean => {
  if (row[key]) {
    return false;
  }
  row[key] = value;
  return true;
};

const emailField = textField<RepositoryRow>((row, value) =>
  setOnce(row, "email", value)
);
const urlField = textField<RepositoryRow>((row, value) =>
  setOnce(row, "url", value)
);

const REPOSITORY_HANDLERS: Handlers<RecordState<RepositoryRow>> = new Map([
  [
    "NAME",
    textField<RepositoryRow>((row, value) => setOnce(row, "name", value)),
  ],
  [
    "ADDR",
    (ctx, state, addr) => {
      if (state.row.address) {
        return false;
      }
      const { address, extensions } = readAddress(ctx, addr);
      state.row.address = address;
      state.extensions.push(...extensions);
      return true;
    },
  ],
  [
    "PHON",
    textField<RepositoryRow>((row, value) => setOnce(row, "phone", value)),
  ],
  ["EMAIL", emailField],
  ["EMAI", emailField],
  ["_EMAIL", emailField],
  ["WWW", urlField],
  ["URL", urlField],
  ["_URL", urlField],
  ["_WWW", urlField],
  ["NOTE", noteField<RepositoryRow>()],
  ["SNOTE", (ctx, state, note) => attachNote(ctx, state.target, note)],
  ["UID", uidField],
  ["CHAN", stampField],
  ["CREA", stampField],
]);

export const mapRepository = (
  ctx: ImportContext,
  record: GedcomNode,
  id: string
): void => {
  const state: RecordState<RepositoryRow> = {
    extensions: [],
    row: { gedcomXref: record.xref ?? null, id, name: "" },
    target: { id, kind: "repository" },
  };
  const leftover = dispatch(ctx, state, record.children, REPOSITORY_HANDLERS);
  state.row.name ||= record.xref ?? UNNAMED_REPOSITORY;
  state.row.extensions = orNull([
    ...state.extensions,
    ...preserve(ctx, leftover),
  ]);
  ctx.rows.repositories.push(state.row);
};

// --- Sources ---------------------------------------------------------------

type SourceRow = Row<typeof sources>;

/** GEDCOM 7 `REPO @VOID@` with a CALN: a shelf mark without an archive. */
const readShelfMark: Handler<RecordState<SourceRow>> = (ctx, state, repo) => {
  const caln = findChild(repo, "CALN");
  if (!caln?.value || state.row.callNumber || state.row.repositoryId) {
    return false;
  }
  state.row.callNumber = caln.value;
  const inner = [
    ...preserve(
      ctx,
      repo.children.filter((child) => child !== caln)
    ),
    ...preserveShell(ctx, caln, caln.children),
  ];
  if (inner.length > 0) {
    state.extensions.push(
      shellNode({ pointer: VOID_POINTER, tag: "REPO" }, inner)
    );
  }
  return true;
};

const readRepository: Handler<RecordState<SourceRow>> = (ctx, state, repo) => {
  if (repo.pointer === VOID_POINTER) {
    return readShelfMark(ctx, state, repo);
  }
  const repositoryId = ctx.repositoryIds.get(repo.pointer ?? "");
  if (!repositoryId || state.row.repositoryId) {
    if (repo.pointer !== undefined && !repositoryId) {
      warn(ctx, `Repository ${repo.pointer} does not exist; kept as is`);
    }
    return false;
  }
  state.row.repositoryId = repositoryId;
  const caln = findChild(repo, "CALN");
  const others = repo.children.filter((child) => child !== caln);
  const inner = preserve(ctx, others);
  if (caln?.value) {
    state.row.callNumber = caln.value;
    inner.push(...preserveShell(ctx, caln, caln.children));
  } else if (caln) {
    inner.push(...preserve(ctx, [caln]));
  }
  if (inner.length > 0 && repo.pointer !== undefined) {
    state.extensions.push(shellNode(repo, inner));
  }
  return true;
};

const SOURCE_HANDLERS: Handlers<RecordState<SourceRow>> = new Map([
  ["TITL", textField<SourceRow>((row, value) => setOnce(row, "title", value))],
  [
    "ABBR",
    textField<SourceRow>((row, value) => setOnce(row, "abbreviation", value)),
  ],
  ["AUTH", textField<SourceRow>((row, value) => setOnce(row, "author", value))],
  [
    "PUBL",
    textField<SourceRow>((row, value) => setOnce(row, "publication", value)),
  ],
  ["TEXT", textField<SourceRow>((row, value) => setOnce(row, "text", value))],
  [
    "_CALN",
    textField<SourceRow>((row, value) => setOnce(row, "callNumber", value)),
  ],
  ["REPO", readRepository],
  ["NOTE", noteField<SourceRow>()],
  ["SNOTE", (ctx, state, note) => attachNote(ctx, state.target, note)],
  ["OBJE", (ctx, state, object) => attachMedia(ctx, state.target, object)],
  ["UID", uidField],
  ["CHAN", stampField],
  ["CREA", stampField],
]);

export const mapSource = (
  ctx: ImportContext,
  record: GedcomNode,
  id: string
): void => {
  const state: RecordState<SourceRow> = {
    extensions: [],
    row: { gedcomXref: record.xref ?? null, id, title: "" },
    target: { id, kind: "source" },
  };
  const hint = findChild(record, "_TYPE");
  const hinted = decodeSourceType(hint?.value);
  // A hint in Urahn's own spelling is the type itself, not vendor data.
  const isOwnHint =
    hinted !== undefined &&
    hint?.value === encodeSourceType(hinted) &&
    hint.children.length === 0;
  const children = record.children.filter(
    (child) => !(isOwnHint && child === hint)
  );
  const leftover = dispatch(ctx, state, children, SOURCE_HANDLERS);
  const { row } = state;
  row.title ||= row.abbreviation || record.xref || UNTITLED_SOURCE;
  row.type =
    hinted ??
    decodeSourceType(pathValue(record, "REPO", "CALN", "MEDI")) ??
    "other";
  row.extensions = orNull([...state.extensions, ...preserve(ctx, leftover)]);
  ctx.rows.sources.push(row);
};

/** A source standing in for a 5.5.1 citation that is only free text. */
const inlineSource = (ctx: ImportContext, text: string): string => {
  const existing = ctx.inlineSourceIds.get(text);
  if (existing) {
    return existing;
  }
  const [firstLine = ""] = text.split("\n");
  const title = firstLine.trim() || UNKNOWN_SOURCE_TITLE;
  const id = newId();
  ctx.rows.sources.push({
    gedcomXref: null,
    id,
    text: title === text ? null : text || null,
    title,
    type: "other",
  });
  ctx.inlineSourceIds.set(text, id);
  return id;
};

// --- Citations -------------------------------------------------------------

type CitationRow = Row<typeof citations>;
type CitationState = RecordState<CitationRow>;

/** TEXT, optionally with Urahn's `_TSTAT` (ai_draft / verified) below it. */
const readTranscription: Handler<CitationState> = (_ctx, state, text) => {
  const [flag, ...others] = text.children;
  const status = decodeTranscriptionStatus(flag?.value);
  const isFlagged = flag?.tag === "_TSTAT" && status && others.length === 0;
  const isPlain = text.children.length === 0 || isFlagged;
  if (state.row.transcription || !text.value || !isPlain) {
    return false;
  }
  state.row.transcription = text.value;
  state.row.transcriptionStatus = status ?? "manual";
  return true;
};

const DATA_HANDLERS: Handlers<CitationState> = new Map([
  [
    "DATE",
    (_ctx, state, date) => {
      const parsed = fromGedcom(date.value ?? "", childValue(date, "PHRASE"));
      const isPlain = date.children.every((child) => child.tag === "PHRASE");
      if (state.row.dateValue || !isPlain || !parsed) {
        return false;
      }
      Object.assign(state.row, dateToColumns(parsed));
      return true;
    },
  ],
  ["TEXT", readTranscription],
]);

const readQuality: Handler<CitationState> = (_ctx, state, quay) => {
  const quality = Number(quay.value?.trim() || Number.NaN);
  const isValid =
    Number.isInteger(quality) && quality >= 0 && quality <= MAX_QUALITY;
  const isFree = state.row.quality === null || state.row.quality === undefined;
  if (!(isValid && isFree) || quay.children.length > 0) {
    return false;
  }
  state.row.quality = quality;
  return true;
};

const readSourceKind: Handler<CitationState> = (_ctx, state, kind) => {
  const value = kind.value?.trim().toLowerCase();
  const known = CITATION_SOURCE_KINDS.find((entry) => entry === value);
  if (!known || state.row.sourceKind || kind.children.length > 0) {
    return false;
  }
  state.row.sourceKind = known satisfies CitationSourceKind;
  return true;
};

const CITATION_HANDLERS: Handlers<CitationState> = new Map([
  ["PAGE", textField<CitationRow>((row, value) => setOnce(row, "page", value))],
  [
    "DATA",
    (ctx, state, data) => {
      const leftover = dispatch(ctx, state, data.children, DATA_HANDLERS);
      state.extensions.push(...preserveShell(ctx, data, leftover));
      return true;
    },
  ],
  ["TEXT", readTranscription],
  ["QUAY", readQuality],
  ["_KIND", readSourceKind],
  ["_URL", textField<CitationRow>((row, value) => setOnce(row, "url", value))],
  ["NOTE", noteField<CitationRow>()],
  ["SNOTE", (ctx, state, note) => attachNote(ctx, state.target, note)],
  ["OBJE", (ctx, state, object) => attachMedia(ctx, state.target, object)],
]);

const createCitation = (
  ctx: ImportContext,
  sourceId: string,
  citation: GedcomNode
): string => {
  const id = newId();
  const state: CitationState = {
    extensions: [],
    row: { id, sourceId },
    target: { id, kind: "citation" },
  };
  const leftover = dispatch(ctx, state, citation.children, CITATION_HANDLERS);
  state.row.extensions = orNull([
    ...state.extensions,
    ...preserve(ctx, leftover),
  ]);
  ctx.rows.citations.push(state.row);
  return id;
};

const sourceOfCitation = (
  ctx: ImportContext,
  citation: GedcomNode
): string | undefined => {
  if (citation.pointer === undefined) {
    return inlineSource(ctx, citation.value ?? "");
  }
  const sourceId = ctx.sourceIds.get(citation.pointer);
  if (!sourceId) {
    warn(ctx, `Source ${citation.pointer} does not exist; kept as is`);
  }
  return sourceId;
};

/** Urahn's `_INFO`: the node read and who knew what this use says. */
const informantOf = (
  citation: GedcomNode
): { node: GedcomNode; informant: InformantKind } | undefined => {
  const node = findChild(citation, "_INFO");
  const value = node?.value?.trim().toLowerCase();
  const informant =
    node?.children.length === 0
      ? INFORMANT_KINDS.find((entry) => entry === value)
      : undefined;
  return node && informant ? { informant, node } : undefined;
};

/** Whether the citation carries a `_KIND` that is read as its source kind. */
const hasSourceKind = (citation: GedcomNode): boolean => {
  const node = findChild(citation, "_KIND");
  const value = node?.value?.trim().toLowerCase();
  return (
    node?.children.length === 0 &&
    CITATION_SOURCE_KINDS.some((entry) => entry === value)
  );
};

/** The QUAY of a citation when it is the only one and plain, else nothing. */
const plainQuality = (citation: GedcomNode): number | null | undefined => {
  const quays = citation.children.filter((child) => child.tag === "QUAY");
  if (quays.length === 0) {
    return null;
  }
  const [quay] = quays;
  const quality = Number(quay?.value?.trim() || Number.NaN);
  return quays.length === 1 &&
    quay?.children.length === 0 &&
    Number.isInteger(quality) &&
    quality >= 0 &&
    quality <= MAX_QUALITY
    ? quality
    : undefined;
};

const keyOf = (citation: GedcomNode): string =>
  JSON.stringify(toExtension({ ...citation, tag: "SOUR" }));

/**
 * Links a source citation to its owner. Citations with an identical
 * structure (same source, page, text, quality, ...) share one row.
 *
 * What belongs to one use of a citation is left out of that structure:
 * the `_INFO` that was read, and where the use was answered (`_KIND` or
 * `_INFO`), the QUAY Urahn worked out from the answers. Such a use joins
 * the row of the same citation without QUAY; a use that keeps the file's
 * QUAY gives it to a row that an answered use made without one.
 */
export const attachCitation = (
  ctx: ImportContext,
  target: Target,
  citation: GedcomNode
): boolean => {
  const sourceId = sourceOfCitation(ctx, citation);
  if (!sourceId) {
    return false;
  }
  const info = informantOf(citation);
  const withoutInfo = info
    ? {
        ...citation,
        children: citation.children.filter((child) => child !== info.node),
      }
    : citation;
  const base = {
    ...withoutInfo,
    children: withoutInfo.children.filter((child) => child.tag !== "QUAY"),
  };
  const baseKey = `base:${keyOf(base)}`;
  const assessed = info !== undefined || hasSourceKind(citation);
  const fileQuality = plainQuality(withoutInfo);
  const key = assessed ? baseKey : keyOf(withoutInfo);
  let citationId = ctx.citationIds.get(key);
  if (!citationId) {
    const joined = ctx.citationIds.get(baseKey);
    const row =
      joined === undefined
        ? undefined
        : ctx.rows.citations.find((entry) => entry.id === joined);
    if (assessed && joined) {
      citationId = joined;
    } else if (
      row &&
      !assessed &&
      ctx.citationIds.get(`answered:${baseKey}`) === row.id &&
      (row.quality ?? null) === null &&
      fileQuality !== undefined
    ) {
      citationId = row.id;
      row.quality = fileQuality;
    } else {
      citationId = createCitation(ctx, sourceId, assessed ? base : withoutInfo);
      if (!joined) {
        ctx.citationIds.set(baseKey, citationId);
      }
      if (assessed) {
        // Its QUAY was worked out from the answers: a use that kept the
        // file's QUAY may still bring it.
        ctx.citationIds.set(`answered:${baseKey}`, citationId);
      }
    }
    ctx.citationIds.set(key, citationId);
  }
  ctx.rows.citationLinks.push({
    citationId,
    id: newId(),
    informant: info?.informant ?? null,
    targetId: target.id,
    targetKind: target.kind,
  });
  return true;
};
