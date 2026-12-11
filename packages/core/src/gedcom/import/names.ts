import { fromGedcom, toCanonical } from "../../dates";
import type { GedcomExtensionNode, NameType, personNames } from "../../schema";
import { phoneticColumns } from "../../store/commands";
import { foldLabel } from "../shared/extensions.ts";
import {
  extractCallName,
  joinMarkedSurname,
  parseNameValue,
  splitSurnamePrefix,
} from "../shared/names.ts";
import { decodeNameType } from "../shared/vocabulary.ts";
import { childValue } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";
import {
  dispatch,
  isFamilyTreeMaker,
  newId,
  orNull,
  preserve,
  preserveShell,
  readExtension,
} from "./context.ts";
import type {
  Handler,
  Handlers,
  ImportContext,
  PersonState,
  Row,
  Target,
} from "./context.ts";
import { attachNote } from "./notes.ts";
import { attachCitation } from "./sources.ts";

type NameRow = Row<typeof personNames>;

interface NameState {
  row: NameRow;
  target: Target;
  person: PersonState;
  extensions: GedcomExtensionNode[];
  /** Name pieces given as substructures; they win over the NAME value. */
  pieces: Partial<Pick<NameRow, "given" | "surname" | "suffix">>;
  variants: { node: GedcomNode; type: NameType }[];
}

type PieceKey =
  | "prefix"
  | "given"
  | "nickname"
  | "surnamePrefix"
  | "surname"
  | "suffix"
  | "callName"
  | "language";

const isPlainValue = (candidate: GedcomNode): boolean =>
  candidate.value !== undefined && candidate.children.length === 0;

const piece =
  (key: PieceKey): Handler<NameState> =>
  (_ctx, state, part) => {
    if (!isPlainValue(part) || state.row[key]) {
      return false;
    }
    state.row[key] = part.value?.trim();
    if (key === "given" || key === "surname" || key === "suffix") {
      state.pieces[key] = state.row[key];
    }
    return true;
  };

const variant =
  (type: NameType): Handler<NameState> =>
  (_ctx, state, node) => {
    if (!isPlainValue(node)) {
      return false;
    }
    state.variants.push({ node, type });
    return true;
  };

const readType: Handler<NameState> = (ctx, state, type) => {
  const phrase = childValue(type, "PHRASE");
  const isOther = type.value?.toUpperCase() === "OTHER";
  const text = isOther && phrase ? phrase : type.value;
  if (!text) {
    return false;
  }
  const known = decodeNameType(text);
  state.row.type = known ?? "other";
  if (foldLabel(text) !== known) {
    state.extensions.push(readExtension("TYPE", text));
  }
  const leftover = type.children.filter(
    (child) => !(isOther && child.tag === "PHRASE")
  );
  state.extensions.push(...preserveShell(ctx, type, leftover));
  return true;
};

const readDate: Handler<NameState> = (_ctx, state, date) => {
  const parsed = fromGedcom(date.value ?? "");
  if (!parsed || state.row.dateValue || date.children.length > 0) {
    return false;
  }
  state.row.dateValue = toCanonical(parsed);
  return true;
};

const NAME_HANDLERS: Handlers<NameState> = new Map([
  ["NPFX", piece("prefix")],
  ["GIVN", piece("given")],
  ["NICK", piece("nickname")],
  ["SPFX", piece("surnamePrefix")],
  ["SURN", piece("surname")],
  ["NSFX", piece("suffix")],
  ["_RUFNAME", piece("callName")],
  ["_USED", piece("callName")],
  ["_LANG", piece("language")],
  ["_DATE", readDate],
  ["TYPE", readType],
  ["_MARNM", variant("married")],
  ["_AKA", variant("aka")],
  ["NOTE", (ctx, state, note) => attachNote(ctx, state.target, note)],
  ["SNOTE", (ctx, state, note) => attachNote(ctx, state.target, note)],
  ["SOUR", (ctx, state, source) => attachCitation(ctx, state.target, source)],
]);

const pushName = (
  ctx: ImportContext,
  person: PersonState,
  row: NameRow
): void => {
  row.isPrimary = person.nameCount === 0;
  row.sortOrder = person.nameCount;
  Object.assign(row, phoneticColumns(row));
  person.nameCount += 1;
  person.firstName ??= row;
  ctx.rows.names.push(row);
};

const stripParticle = (row: NameRow): void => {
  const prefix = row.surnamePrefix ? `${row.surnamePrefix} ` : "";
  if (prefix && row.surname?.startsWith(prefix)) {
    row.surname = row.surname.slice(prefix.length);
  }
};

/**
 * "von Siemens" in the surname alone becomes particle and name, unless the
 * import was told to leave names be.
 */
const splitParticle = (
  ctx: ImportContext,
  row: { id: string; surname?: string | null; surnamePrefix?: string | null }
): void => {
  const split =
    ctx.splitSurnamePrefixes && !row.surnamePrefix
      ? splitSurnamePrefix(row.surname)
      : null;
  if (split) {
    Object.assign(row, split);
    ctx.splitNameIds.push(row.id);
  }
};

const applyValue = (
  ctx: ImportContext,
  state: NameState,
  value: string
): void => {
  const written = parseNameValue(value);
  const parsed = isFamilyTreeMaker(ctx) ? joinMarkedSurname(written) : written;
  const { pieces, row } = state;
  row.given = pieces.given ?? parsed.given;
  row.surname = pieces.surname ?? parsed.surname;
  row.suffix = pieces.suffix ?? parsed.suffix;
  // Not when the file names the pieces itself.
  if (pieces.surname === undefined) {
    stripParticle(row);
    splitParticle(ctx, row);
  }
  const marked = extractCallName(row.given ?? null);
  row.given = marked.given;
  row.callName ||= marked.callName;
};

/**
 * `_MARNM Schmidt` / `_AKA Hans /Meier/`: a further name of the person. A
 * bare married name is a surname and keeps the given names of the base.
 */
export const addNameVariant = (
  ctx: ImportContext,
  person: PersonState,
  node: GedcomNode,
  type: NameType
): boolean => {
  const value = node.value ?? "";
  if (value === "" || node.children.length > 0) {
    return false;
  }
  const isBareSurname = type === "married" && !value.includes("/");
  const parsed = isBareSurname
    ? { given: person.firstName?.given ?? null, suffix: null, surname: value }
    : parseNameValue(value);
  const row = { ...parsed, id: newId(), personId: person.target.id, type };
  splitParticle(ctx, row);
  pushName(ctx, person, row);
  return true;
};

const isEmptyName = (row: NameRow): boolean =>
  !(row.given || row.surname || row.prefix || row.suffix || row.nickname);

/** Maps one NAME structure; the first name of a person is the primary. */
export const mapName = (
  ctx: ImportContext,
  person: PersonState,
  name: GedcomNode
): boolean => {
  const id = newId();
  const state: NameState = {
    extensions: [],
    person,
    pieces: {},
    row: { id, personId: person.target.id, type: "birth" },
    target: { id, kind: "name" },
    variants: [],
  };
  const attachedBefore = ctx.rows.notes.length + ctx.rows.citationLinks.length;
  const leftover = dispatch(ctx, state, name.children, NAME_HANDLERS);
  applyValue(ctx, state, name.value ?? "");
  state.extensions.push(...preserve(ctx, leftover));
  state.row.extensions = orNull(state.extensions);
  const hasAttachments =
    ctx.rows.notes.length + ctx.rows.citationLinks.length > attachedBefore;
  if (
    !isEmptyName(state.row) ||
    state.extensions.length > 0 ||
    hasAttachments
  ) {
    pushName(ctx, person, state.row);
  }
  for (const entry of state.variants) {
    addNameVariant(ctx, person, entry.node, entry.type);
  }
  return true;
};
