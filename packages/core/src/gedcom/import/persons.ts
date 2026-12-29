import type { NameType } from "../../schema";
import { DEATH_TYPES } from "../shared/events.ts";
import { foldLabel } from "../shared/extensions.ts";
import {
  decodeSex,
  isLineageType,
  PRIVATE_RESTRICTIONS,
} from "../shared/vocabulary.ts";
import { findChild } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";
import {
  dispatch,
  newId,
  orNull,
  preserve,
  preserveShell,
  readAndKept,
  readExtension,
  stampField,
  uidField,
} from "./context.ts";
import type {
  Handler,
  Handlers,
  ImportContext,
  MappedEvent,
  PersonState,
} from "./context.ts";
import {
  buildParticipant,
  commitEvents,
  isRoleNode,
  mapEvent,
  readRole,
} from "./events.ts";
import type { EventOwner } from "./events.ts";
import { attachMedia, attachPhoto, leadWithPortrait } from "./media.ts";
import { addNameVariant, mapName } from "./names.ts";
import { attachNote } from "./notes.ts";
import { attachCitation } from "./sources.ts";

const RESTRICTION_SEPARATOR = /[\s,]+/u;
const BAPTISM_WITNESS_PREFIX = "taufzeug";

const readSex: Handler<PersonState> = (ctx, state, sex) => {
  const known = decodeSex(sex.value);
  if (state.row.sex !== "U") {
    // A second one: kept where it says something else.
    return known === state.row.sex && sex.children.length === 0;
  }
  state.row.sex = known ?? "U";
  if (!known && sex.value) {
    state.extensions.push(readExtension("SEX", sex.value));
  }
  // What stands below it, a citation say, goes back under it.
  state.extensions.push(...preserveShell(ctx, sex, sex.children));
  return true;
};

/** `RESN` as an upper-case list; only non-trivial values are kept. */
const readRestriction: Handler<PersonState> = (_ctx, state, resn) => {
  const flags = (resn.value ?? "")
    .toUpperCase()
    .split(RESTRICTION_SEPARATOR)
    .filter(Boolean);
  if (flags.length === 0 || resn.children.length > 0) {
    return false;
  }
  if (flags.some((flag) => PRIVATE_RESTRICTIONS.has(flag))) {
    state.row.isPrivate = true;
  }
  if (flags.join(",") !== "PRIVACY") {
    state.extensions.push(readExtension("RESN", flags.join(", ")));
  }
  return true;
};

const LIVING_FLAGS: ReadonlyMap<string, boolean> = new Map([
  ["Y", true],
  ["N", false],
]);

/** `_LIVING Y|N`: an explicit statement, stronger than the heuristic. */
const readLiving: Handler<PersonState> = (_ctx, state, flag) => {
  const isLiving = LIVING_FLAGS.get(flag.value?.trim().toUpperCase() ?? "");
  if (isLiving === undefined || flag.children.length > 0) {
    return false;
  }
  state.row.isLiving = isLiving;
  return true;
};

/**
 * `FACT <name>` + `TYPE Lineage`: the line this person founds. Only the
 * bare form is taken, and only once; a fact with a date, a source or a
 * note stays the event it is, so nothing it says is dropped.
 */
const readLineage = (state: PersonState, fact: GedcomNode): boolean => {
  const name = fact.value?.trim();
  const [type, ...more] = fact.children;
  const isLineage =
    type?.tag === "TYPE" &&
    more.length === 0 &&
    type.children.length === 0 &&
    isLineageType(type.value);
  if (!(name && isLineage) || state.row.lineage) {
    return false;
  }
  state.row.lineage = name;
  return true;
};

const ownerOf = (state: PersonState): EventOwner => ({
  events: state.events,
  person: state,
  target: state.target,
});

const nameVariant =
  (type: NameType): Handler<PersonState> =>
  (ctx, state, node) =>
    addNameVariant(ctx, state, node, type);

/** `FAMC` / `FAMS`, resolved once every family is read. */
const familyRef =
  (refs: "childRefs" | "partnerRefs"): Handler<PersonState> =>
  (ctx, state, node) => {
    if (node.pointer === undefined) {
      return false;
    }
    ctx[refs].push({ node, person: state });
    return true;
  };

const PERSON_HANDLERS: Handlers<PersonState> = new Map([
  ["NAME", mapName],
  ["SEX", readSex],
  ["_SEX", readSex],
  ["RESN", readRestriction],
  ["UID", uidField],
  ["_LIVING", readLiving],
  [
    "FACT",
    (ctx, state, fact) =>
      readLineage(state, fact) || mapEvent(ctx, ownerOf(state), fact),
  ],
  ["CHAN", stampField],
  ["CREA", stampField],
  ["FAMC", familyRef("childRefs")],
  ["FAMS", familyRef("partnerRefs")],
  [
    "ASSO",
    (_ctx, state, node) => {
      state.associations.push(node);
      return true;
    },
  ],
  ["_PHOTO", (ctx, state, photo) => attachPhoto(ctx, state.target.id, photo)],
  ["_MARNM", nameVariant("married")],
  ["_AKA", nameVariant("aka")],
  ["NO", (ctx, state, node) => mapEvent(ctx, ownerOf(state), node, true)],
  ["NOTE", (ctx, state, note) => attachNote(ctx, state.target, note)],
  ["SNOTE", (ctx, state, note) => attachNote(ctx, state.target, note)],
  ["SOUR", (ctx, state, source) => attachCitation(ctx, state.target, source)],
  ["OBJE", (ctx, state, object) => attachMedia(ctx, state.target, object)],
]);

/** Maps one INDI record; family links and associations are resolved later. */
export const mapPerson = (
  ctx: ImportContext,
  record: GedcomNode,
  id: string
): void => {
  const state: PersonState = {
    associations: [],
    events: [],
    extensions: [],
    firstName: null,
    nameCount: 0,
    row: { gedcomXref: record.xref ?? null, id, isPrivate: false, sex: "U" },
    target: { id, kind: "person" },
  };
  const leftover = dispatch(
    ctx,
    state,
    record.children,
    PERSON_HANDLERS,
    (_ctx, owner, node) => mapEvent(ctx, ownerOf(owner), node)
  );
  // A person's numbers are shown on their page (`referenceNumbersOf`).
  readAndKept(
    ctx,
    leftover.filter((node) => node.tag === "REFN")
  );
  state.extensions.push(...preserve(ctx, leftover));
  ctx.persons.push(state);
};

const baptismOf = (person: PersonState): MappedEvent | undefined =>
  person.events.find(
    (event) => event.row.type === "baptism" && !event.row.isNegated
  );

const isBaptismRole = (association: GedcomNode): boolean => {
  const role = readRole(association);
  const detail = foldLabel(role.roleDetail ?? "");
  return (
    role.role === "godparent" ||
    (role.role === "witness" && detail.startsWith(BAPTISM_WITNESS_PREFIX))
  );
};

/**
 * `INDI.ASSO` + `RELA Godparent`: the associated person becomes a
 * participant of the baptism, unless the event already lists them.
 */
const resolveAssociation = (
  ctx: ImportContext,
  person: PersonState,
  association: GedcomNode
): boolean => {
  const otherId = ctx.personIds.get(association.pointer ?? "");
  const baptism = baptismOf(person);
  if (!(otherId && baptism && isBaptismRole(association))) {
    return false;
  }
  const { role } = readRole(association);
  const isListed = baptism.participants.some(
    (row) => row.personId === otherId && row.role === role
  );
  if (!isListed) {
    buildParticipant(ctx, baptism, association, {
      personId: otherId,
      personPhrase: null,
    });
    return true;
  }
  return association.children.every(
    (child) => child.tag === "RELA" || child.tag === "ROLE"
  );
};

/**
 * Any other `INDI.ASSO` that names a person of the file is a tie of its
 * own ("`ASSO @I2@` + `RELA Pflegekind`": I2 is the foster child of this
 * person). What it carries beside the role stays with the tie.
 */
const tieOf = (
  ctx: ImportContext,
  person: PersonState,
  association: GedcomNode,
  sortOrder: number
): boolean => {
  const associateId = ctx.personIds.get(association.pointer ?? "");
  if (!associateId || associateId === person.target.id) {
    return false;
  }
  const { role, roleDetail } = readRole(association);
  // The node the role was read from is the tie's; any other stays.
  const read = findChild(association, "ROLE") ?? findChild(association, "RELA");
  const leftover = association.children.filter(
    (child) => child !== read || !isRoleNode(child)
  );
  ctx.rows.associations.push({
    associateId,
    extensions: orNull(preserve(ctx, leftover)),
    id: newId(),
    personId: person.target.id,
    role,
    roleDetail,
    sortOrder,
  });
  return true;
};

/** Final step per person, once every record and family link is known. */
export const finishPerson = (ctx: ImportContext, person: PersonState): void => {
  // A person's ties are all written here, one after the other: the rows
  // added since this point are theirs, in the order of the file.
  const firstTie = ctx.rows.associations.length;
  const kept = person.associations.filter(
    (association) =>
      !resolveAssociation(ctx, person, association) &&
      !tieOf(ctx, person, association, ctx.rows.associations.length - firstTie)
  );
  person.extensions.push(...preserve(ctx, kept));
  commitEvents(ctx, ownerOf(person));
  const hasDied = person.events.some(
    (event) => DEATH_TYPES.has(event.row.type) && !event.row.isNegated
  );
  person.row.isLiving ??= hasDied ? false : null;
  person.row.primaryMediaId = ctx.primaryMedia.get(person.target.id) ?? null;
  leadWithPortrait(ctx, person.target.id, person.row.primaryMediaId);
  person.row.extensions = orNull(person.extensions);
  ctx.rows.persons.push(person.row);
};
