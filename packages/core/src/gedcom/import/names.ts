import { toCanonical } from "../../dates";
import type {
  GedcomExtensionNode,
  NameForm,
  NameType,
  personNames,
} from "../../schema";
import { languageOfMethod } from "../../snapshot/name-order.ts";
import { phoneticColumns } from "../../store/commands";
import { foldLabel } from "../shared/extensions.ts";
import {
  extractCallName,
  joinMarkedSurname,
  NAME_PIECES,
  parseNameValue,
  splitSurnamePrefix,
} from "../shared/names.ts";
import type { ParsedNameValue } from "../shared/names.ts";
import { decodeNameType } from "../shared/vocabulary.ts";
import { childValue } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";
import {
  dispatch,
  isFamilyTreeMaker,
  newId,
  orNull,
  plainDateOf,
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

type PieceKey =
  | "prefix"
  | "given"
  | "nickname"
  | "surnamePrefix"
  | "surname"
  | "suffix"
  | "callName"
  | "language";

type NamePieces = Partial<Record<PieceKey, string | null>>;

/**
 * The order of a NAME value read together with the pieces the file names
 * under it, which say more than the slashes.
 */
const orderOf = (
  parsed: ParsedNameValue,
  pieces: NamePieces
): Pick<ParsedNameValue, "given" | "suffix" | "surnameFirst"> => {
  // "/Müller/ III" with `NSFX III`: a suffix after all.
  if (
    parsed.surnameFirst &&
    pieces.suffix !== undefined &&
    pieces.suffix === parsed.given
  ) {
    return { given: null, suffix: parsed.given, surnameFirst: false };
  }
  // "Dr. /Nagy/ Imre" with `NPFX Dr.` and `GIVN Imre`: the family name
  // comes first, behind a title.
  const afterSurname = [pieces.given, pieces.suffix].filter(Boolean).join(" ");
  if (
    !parsed.surnameFirst &&
    pieces.given &&
    parsed.suffix === afterSurname &&
    parsed.given === (pieces.prefix ?? null)
  ) {
    return {
      given: pieces.given,
      suffix: pieces.suffix ?? null,
      surnameFirst: true,
    };
  }
  return parsed;
};

/**
 * The given names of a NAME value whose file names no `GIVN`: a title and a
 * suffix it names as pieces ("Dr. /Müller/" with `NPFX Dr.`) are not theirs,
 * nor is a "von" before the slash that it names as `SPFX`.
 */
const givenOf = (
  given: string | null,
  { prefix, suffix, surnamePrefix }: NamePieces
): string | null => {
  let words = ` ${given ?? ""} `;
  if (prefix && words.startsWith(` ${prefix} `)) {
    words = words.slice(prefix.length + 1);
  }
  for (const end of [surnamePrefix, suffix]) {
    if (end && words.endsWith(` ${end} `)) {
      words = words.slice(0, -(end.length + 1));
    }
  }
  return words.trim() || null;
};

interface NameState {
  row: NameRow;
  target: Target;
  person: PersonState;
  extensions: GedcomExtensionNode[];
  /** Name pieces given as substructures; they win over the NAME value. */
  pieces: NamePieces;
  variants: { node: GedcomNode; type: NameType }[];
  /** `TRAN`, `ROMN`, `FONE`: the name in other scripts. */
  forms: NameForm[];
  hasType: boolean;
}

const isPlainValue = (candidate: GedcomNode): boolean =>
  Boolean(candidate.value?.trim()) && candidate.children.length === 0;

/** Some programs write every piece, also those a name does not have. */
const isBlank = (candidate: GedcomNode): boolean =>
  !candidate.value?.trim() && candidate.children.length === 0;

const piece =
  (key: PieceKey): Handler<NameState> =>
  (_ctx, state, part) => {
    if (isBlank(part)) {
      return true;
    }
    if (!isPlainValue(part) || state.row[key]) {
      return false;
    }
    state.row[key] = part.value?.trim();
    state.pieces[key] = state.row[key];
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
  if (!text || state.hasType) {
    return false;
  }
  state.hasType = true;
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

const FORM_PIECES: ReadonlyMap<string, keyof NameForm> = new Map(NAME_PIECES);

/** The pieces of a form and its language or method; null if anything else. */
const formPieces = (
  node: GedcomNode
): {
  pieces: Partial<Record<string, string>>;
  language?: string;
  method?: string;
} | null => {
  const pieces: Partial<Record<string, string>> = {};
  let language: string | undefined;
  let method: string | undefined;
  for (const child of node.children) {
    const value = child.value?.trim();
    if (!(value && isPlainValue(child))) {
      return null;
    }
    const key = FORM_PIECES.get(child.tag);
    if (key && pieces[key] === undefined) {
      pieces[key] = value;
    } else if ((child.tag === "LANG" || child.tag === "_LANG") && !language) {
      language = value;
    } else if (child.tag === "TYPE" && !method) {
      method = value;
    } else {
      return null;
    }
  }
  return { language, method, pieces };
};

/**
 * `TRAN` (7.0) and `ROMN` / `FONE` (5.5.1): the same name in another script.
 * A form with anything Urahn has no field for stays a kept detail.
 */
const readForm =
  (origin?: NameForm["origin"]): Handler<NameState> =>
  (_ctx, state, node) => {
    const read = node.value?.trim() ? formPieces(node) : null;
    if (!read || (origin === undefined && !read.language)) {
      return false;
    }
    const { pieces } = read;
    const parsed = parseNameValue(node.value ?? "");
    const order = orderOf(parsed, pieces);
    const fromMethod = read.method ? languageOfMethod(read.method) : undefined;
    const form: NameForm = {
      given: pieces.given ?? givenOf(order.given, pieces),
      language: read.language ?? fromMethod ?? null,
      nickname: pieces.nickname ?? null,
      prefix: pieces.prefix ?? null,
      suffix: pieces.suffix ?? order.suffix,
      surname: pieces.surname ?? parsed.surname,
      surnameFirst: order.surnameFirst,
      surnamePrefix: pieces.surnamePrefix ?? null,
    };
    if (pieces.surname === undefined) {
      stripParticle(form);
    }
    if (origin) {
      form.origin = origin;
      form.method = read.method ?? null;
    }
    state.forms.push(form);
    return true;
  };

const readDate: Handler<NameState> = (_ctx, state, date) => {
  const parsed = plainDateOf(date);
  if (!parsed || state.row.dateValue) {
    return false;
  }
  state.row.dateValue = toCanonical(parsed);
  return true;
};

const NAME_HANDLERS: Handlers<NameState> = new Map([
  ...NAME_PIECES.map(([tag, key]): [string, Handler<NameState>] => [
    tag,
    piece(key),
  ]),
  ["_RUFNAME", piece("callName")],
  ["_USED", piece("callName")],
  ["_LANG", piece("language")],
  ["_DATE", readDate],
  ["TYPE", readType],
  ["TRAN", readForm()],
  ["ROMN", readForm("romanized")],
  ["FONE", readForm("phonetic")],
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

const stripParticle = (row: {
  surname?: string | null;
  surnamePrefix?: string | null;
}): void => {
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
  const order = orderOf(parsed, pieces);
  row.surnameFirst = order.surnameFirst;
  row.given = pieces.given ?? givenOf(order.given, pieces);
  row.surname = pieces.surname ?? parsed.surname;
  row.suffix = pieces.suffix ?? order.suffix;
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
  !(
    row.given ||
    row.surname ||
    row.prefix ||
    row.suffix ||
    row.nickname ||
    row.callName ||
    row.dateValue ||
    row.forms
  );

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
    forms: [],
    hasType: false,
    target: { id, kind: "name" },
    variants: [],
  };
  const attachedBefore = ctx.rows.notes.length + ctx.rows.citationLinks.length;
  const leftover = dispatch(ctx, state, name.children, NAME_HANDLERS);
  applyValue(ctx, state, name.value ?? "");
  state.extensions.push(...preserve(ctx, leftover));
  state.row.extensions = orNull(state.extensions);
  state.row.forms = orNull(state.forms);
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
