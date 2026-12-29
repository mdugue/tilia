import type { NameForm } from "../../schema";
import {
  languageOfMethod,
  methodOfLanguage,
} from "../../snapshot/name-order.ts";
import type { NameText } from "../../snapshot/name-order.ts";
import type {
  EventParticipant,
  FamilyChild,
  LifeEvent,
  Person,
  PersonName,
} from "../../snapshot/types";
import { isNameWithheld } from "../../snapshot/withheld";
import { DEATH_TYPES } from "../shared/events.ts";
import {
  languageForTran,
  legacyCarrier,
  modernCarrier,
} from "../shared/name-forms.ts";
import {
  formatNameValue,
  NAME_PIECES,
  parseNameValue,
} from "../shared/names.ts";
import { encodeRoleCode, encodeRoleText } from "../shared/roles.ts";
import {
  decodeNameType,
  encodePedigree,
  LINEAGE_TYPE,
  nameTypeCode,
  PRIVATE_RESTRICTIONS,
} from "../shared/vocabulary.ts";
import { node, pointerNode } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";
import {
  hasExtension,
  inSortOrder,
  isHeldBack,
  isModern,
  markWritten,
  piece,
  present,
  takeExtensions,
  withExtensions,
  xrefOf,
} from "./context.ts";
import type { ExportContext } from "./context.ts";
import {
  attachmentNodes,
  citationNodes,
  dateNode,
  noteNodes,
} from "./details.ts";
import { eventNodes } from "./events.ts";
import { stampNodes, uidNode } from "./stamps.ts";

const RESTRICTION_SEPARATOR = ", ";

/** TYPE: free text in 5.5.1, enumeration (+ PHRASE) in 7.0. */
const nameTypeNode = (
  ctx: ExportContext,
  name: PersonName,
  originalText: string | undefined,
  hasFurther: boolean
): GedcomNode | undefined => {
  const isCurrent =
    originalText !== undefined &&
    (decodeNameType(originalText) ?? "other") === name.type;
  const text = isCurrent ? originalText : name.type;
  // Said where a further TYPE follows, which would be read in its place.
  if (text === "birth" && !hasFurther) {
    return undefined;
  }
  if (!isModern(ctx)) {
    return node("TYPE", text);
  }
  const { code, phrase } = nameTypeCode(text);
  return node("TYPE", code, [piece("PHRASE", phrase)]);
};

/** The value alone says it all: no pieces needed under the form. */
const valueSaysAll = (form: NameForm, value: string): boolean => {
  const parsed = parseNameValue(value);
  return (
    !(form.prefix || form.nickname || form.surnamePrefix) &&
    (form.given ?? null) === parsed.given &&
    (form.surname ?? null) === parsed.surname &&
    (form.suffix ?? null) === parsed.suffix
  );
};

/** `NPFX` … `NSFX` of a name or of one of its forms. */
const pieceNodes = (name: NameText): (GedcomNode | undefined)[] =>
  NAME_PIECES.map(([tag, key]) => piece(tag, name[key]));

/**
 * 7.0: `TRAN` with its `LANG`. 5.5.1: `ROMN` or `FONE` with the method in
 * `TYPE` (and the exact language in `_LANG`), else `TRAN` as `_TRAN`.
 */
const formNode = (ctx: ExportContext, form: NameForm): GedcomNode => {
  const value = formatNameValue(form);
  const pieces = valueSaysAll(form, value) ? [] : pieceNodes(form);
  const carrier = isModern(ctx) ? modernCarrier(form) : legacyCarrier(form);
  if (carrier === "TRAN") {
    return node("TRAN", value, [
      ...pieces,
      node("LANG", languageForTran(form)),
    ]);
  }
  const method =
    form.method ??
    (form.language ? methodOfLanguage(form.language) : undefined);
  // The method alone may not say the exact language ("zh-pinyin").
  const exactLanguage =
    form.language &&
    (method ? languageOfMethod(method) : undefined) !== form.language
      ? form.language
      : null;
  return node(carrier, value, [
    ...pieces,
    piece("TYPE", method),
    piece("_LANG", exactLanguage),
  ]);
};

const nameNode = (ctx: ExportContext, name: PersonName): GedcomNode => {
  const { rest, taken } = takeExtensions(
    name.extensions,
    (extension) => extension.tag === "TYPE" && Boolean(extension.read)
  );
  const hasFurtherType = rest.some(
    (extension) => extension.tag === "TYPE" && extension.value !== undefined
  );
  markWritten(ctx, name.id);
  const children = present([
    ...pieceNodes(name),
    piece("_RUFNAME", name.callName),
    nameTypeNode(ctx, name, taken[0]?.value, hasFurtherType),
    dateNode(ctx, name.dateValue, "_DATE"),
    piece("_LANG", name.language),
    ...(name.forms ?? []).map((form) => formNode(ctx, form)),
    ...citationNodes(ctx, "name", name.id),
    ...noteNodes(ctx, "name", name.id),
  ]);
  return node(
    "NAME",
    formatNameValue(name),
    withExtensions(ctx, children, rest)
  );
};

/** RESN: preserved flags, kept in line with the current privacy state. */
const restrictionNode = (
  ctx: ExportContext,
  person: Person,
  preserved: readonly string[]
): GedcomNode | undefined => {
  const flags = [
    ...new Set(preserved.flatMap((text) => text.split(RESTRICTION_SEPARATOR))),
  ];
  const isMarkedPrivate = flags.some((flag) => PRIVATE_RESTRICTIONS.has(flag));
  let current = flags;
  if (person.isPrivate && !isMarkedPrivate) {
    current = [...flags, "PRIVACY"];
  } else if (!person.isPrivate) {
    current = flags.filter((flag) => !PRIVATE_RESTRICTIONS.has(flag));
  }
  if (current.length === 0) {
    return undefined;
  }
  const value = current.join(RESTRICTION_SEPARATOR);
  return node("RESN", isModern(ctx) ? value : value.toLowerCase());
};

/**
 * 5.5.1 has no X: written as U plus `_SEX X`. A value of the file that names
 * no known sex goes back as it was while the sex is unknown.
 */
const sexNodes = (
  ctx: ExportContext,
  person: Person,
  preserved: string | undefined
): GedcomNode[] => {
  if (person.sex === "U") {
    // Unsaid, unless something is kept with it.
    const isSaid = hasExtension(person.extensions, "SEX");
    return isSaid ? [node("SEX", preserved ?? "U")] : [];
  }
  if (person.sex === "X" && !isModern(ctx)) {
    return [node("SEX", "U"), node("_SEX", "X")];
  }
  return [node("SEX", person.sex)];
};

interface PersonEvent {
  event: LifeEvent;
  principal: EventParticipant;
}

const firstPrincipal = (
  ctx: ExportContext,
  event: LifeEvent
): EventParticipant | undefined =>
  inSortOrder(ctx.snapshot.participantsByEvent.get(event.id)).find(
    (participant) =>
      participant.role === "principal" &&
      xrefOf(ctx, "person", participant.personId) !== undefined
  );

/** Individual events written under this person, in their stored order. */
const eventsOf = (ctx: ExportContext, personId: string): PersonEvent[] => {
  const found: PersonEvent[] = [];
  const participations = ctx.snapshot.participationsByPerson.get(personId);
  for (const principal of participations ?? []) {
    const event = ctx.snapshot.events.get(principal.eventId);
    const isOwn =
      event &&
      event.familyId === null &&
      !isHeldBack(ctx.options, event) &&
      firstPrincipal(ctx, event)?.id === principal.id;
    if (isOwn) {
      found.push({ event, principal });
    }
  }
  return found.toSorted(
    (left, right) =>
      left.event.sortOrder - right.event.sortOrder ||
      left.event.id.localeCompare(right.event.id)
  );
};

/** `FAMC` with PEDI when both parents share a relation GEDCOM can name. */
const childFamilyNode = (
  ctx: ExportContext,
  link: FamilyChild
): GedcomNode | undefined => {
  const xref = xrefOf(ctx, "family", link.familyId);
  if (!xref) {
    return undefined;
  }
  const { taken } = takeExtensions(
    link.extensions,
    (extension) => extension.tag === "FAMC"
  );
  const isShared = link.relationToPartner1 === link.relationToPartner2;
  const pedigree = isShared
    ? encodePedigree(link.relationToPartner1)
    : undefined;
  const pedi = pedigree
    ? node("PEDI", isModern(ctx) ? pedigree.toUpperCase() : pedigree)
    : undefined;
  const shellChildren = taken.flatMap((shell) => shell.children ?? []);
  return pointerNode(
    "FAMC",
    xref,
    withExtensions(
      ctx,
      present([pedi, ...citationNodes(ctx, "family_child", link.id, "_SOUR")]),
      shellChildren
    )
  );
};

/**
 * 5.5.1 only: godparents of the first baptism again as `ASSO` + `RELA`,
 * the form programs without shared events understand.
 */
const godparentNodes = (
  ctx: ExportContext,
  events: readonly PersonEvent[]
): GedcomNode[] => {
  const baptism = events.find(
    ({ event }) => event.type === "baptism" && !event.isNegated
  );
  if (isModern(ctx) || !baptism) {
    return [];
  }
  const xrefs = new Set<string>();
  const participants = ctx.snapshot.participantsByEvent.get(baptism.event.id);
  for (const participant of inSortOrder(participants)) {
    const xref = xrefOf(ctx, "person", participant.personId);
    if (participant.role === "godparent" && xref) {
      xrefs.add(xref);
    }
  }
  return [...xrefs].map((xref) =>
    pointerNode("ASSO", xref, [node("RELA", "Godparent")])
  );
};

/**
 * Ties to persons outside the family as `ASSO`: 5.5.1 names the role in
 * words (`RELA`), GEDCOM 7 as `ROLE` with its PHRASE. A tie to a person
 * the export leaves out is left out with them.
 */
const tieNodes = (ctx: ExportContext, personId: string): GedcomNode[] =>
  inSortOrder(ctx.snapshot.associationsByPerson.get(personId)).flatMap(
    (tie) => {
      const xref = xrefOf(ctx, "person", tie.associateId);
      if (!xref) {
        return [];
      }
      const code = encodeRoleCode(tie);
      const role = isModern(ctx)
        ? node("ROLE", code.code, [piece("PHRASE", code.phrase)])
        : node("RELA", encodeRoleText(tie) ?? "Other");
      return [
        pointerNode("ASSO", xref, withExtensions(ctx, [role], tie.extensions)),
      ];
    }
  );

/**
 * `_LIVING Y|N`: only where the import heuristic (a death, burial or
 * cremation means "not living", anything else "unknown") would differ.
 */
const livingNode = (
  person: Person,
  events: readonly PersonEvent[]
): GedcomNode | undefined => {
  const hasDied = events.some(
    ({ event }) => DEATH_TYPES.has(event.type) && !event.isNegated
  );
  const implied = hasDied ? false : null;
  if (person.isLiving === null || person.isLiving === implied) {
    return undefined;
  }
  return node("_LIVING", person.isLiving ? "Y" : "N");
};

/**
 * The line a person founds, as the generic attribute both versions have:
 * `FACT <name>` with `TYPE Lineage` (ADR 012: no tag of our own).
 */
const lineageNode = (person: Person): GedcomNode | undefined =>
  person.lineage
    ? node("FACT", person.lineage, [node("TYPE", LINEAGE_TYPE)])
    : undefined;

/** Read into a field that may have changed, and kept as the file says it. */
const FIELD_TAGS: ReadonlySet<string> = new Set(["RESN", "SEX"]);

export const personRecord = (
  ctx: ExportContext,
  person: Person
): GedcomNode => {
  const { id } = person;
  const { rest, taken } = takeExtensions(
    person.extensions,
    (extension) => FIELD_TAGS.has(extension.tag) && Boolean(extension.read)
  );
  const preserved = (tag: string): string[] =>
    taken.flatMap(({ tag: own, value }) =>
      own === tag && value !== undefined ? [value] : []
    );
  const events = eventsOf(ctx, id);
  const names = (ctx.snapshot.namesByPerson.get(id) ?? []).filter(
    (name) =>
      !(
        isNameWithheld(ctx.snapshot, name, ctx.todayJdn) ||
        isHeldBack(ctx.options, name)
      )
  );
  const partnerFamilies = (ctx.snapshot.familiesByPartner.get(id) ?? [])
    .toSorted((left, right) => left.localeCompare(right))
    .map((familyId) => xrefOf(ctx, "family", familyId));
  const childFamilies = (ctx.snapshot.familiesByChild.get(id) ?? []).toSorted(
    (left, right) => left.familyId.localeCompare(right.familyId)
  );
  const children = present([
    ...names.map((name) => nameNode(ctx, name)),
    ...sexNodes(ctx, person, preserved("SEX")[0]),
    restrictionNode(ctx, person, preserved("RESN")),
    uidNode(person),
    livingNode(person, events),
    lineageNode(person),
    ...eventNodes(ctx, events, false),
    ...childFamilies.map((link) => childFamilyNode(ctx, link)),
    ...partnerFamilies.map((xref) =>
      xref ? pointerNode("FAMS", xref) : undefined
    ),
    ...godparentNodes(ctx, events),
    ...tieNodes(ctx, id),
    ...attachmentNodes(ctx, "person", id, person),
    ...stampNodes(ctx, person),
  ]);
  return {
    ...node("INDI", undefined, withExtensions(ctx, children, rest)),
    xref: xrefOf(ctx, "person", id),
  };
};
