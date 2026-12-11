import { dateToColumns, fromGedcom } from "../../dates";
import type {
  eventParticipants,
  events,
  EventType,
  GedcomExtensionNode,
} from "../../schema";
import {
  eventTypeOfLabel,
  eventTypeOfTag,
  isEventLike,
  isGenericEventTag,
  isOccurrenceTag,
  negatedEventTypeOfTag,
} from "../shared/events.ts";
import { decodeRoleCode, decodeRoleText } from "../shared/roles.ts";
import type { RoleValue } from "../shared/roles.ts";
import { childValue, findChild } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";
import {
  dispatch,
  isFamilyTreeMaker,
  newId,
  orNull,
  preserve,
  readAndKept,
  preserveShell,
  warn,
} from "./context.ts";
import type {
  Handler,
  Handlers,
  ImportContext,
  MappedEvent,
  PersonState,
  Row,
  Target,
} from "./context.ts";
import { attachMedia } from "./media.ts";
import { attachNote, markedNote, plainNoteText } from "./notes.ts";
import { resolvePlace } from "./places.ts";
import { attachCitation, readAddress } from "./sources.ts";

type EventRow = Row<typeof events>;
type ParticipantRow = Row<typeof eventParticipants>;

/** The record whose events are being mapped: a person or a family. */
export interface EventOwner {
  target: Target;
  events: MappedEvent[];
  /** Set for individual events: the principal. */
  person?: PersonState;
}

interface EventState {
  event: MappedEvent;
  row: EventRow;
  target: Target;
  owner: EventOwner;
  /** TYPE of a generic or custom event. */
  label?: string;
  principalAge?: string;
  principalExtensions: GedcomExtensionNode[];
  extensions: GedcomExtensionNode[];
}

const VOID_POINTER = "@VOID@";

// --- Participants ----------------------------------------------------------

/** Reads ROLE (GEDCOM 7 enumeration or free text) or a 5.5.1 RELA. */
export const readRole = (holder: GedcomNode): RoleValue => {
  const role = findChild(holder, "ROLE");
  if (!role) {
    return decodeRoleText(childValue(holder, "RELA"));
  }
  const phrase = childValue(role, "PHRASE");
  const isCode = phrase !== undefined || role.value?.toUpperCase() === "OTHER";
  return isCode
    ? decodeRoleCode(role.value ?? "OTHER", phrase)
    : decodeRoleText(role.value);
};

export const isRoleNode = (child: GedcomNode): boolean =>
  (child.tag === "ROLE" &&
    child.children.every((inner) => inner.tag === "PHRASE")) ||
  (child.tag === "RELA" && child.children.length === 0);

/** Builds a participant row from a `_SHAR` / `_SHAN` / `ASSO` structure. */
export const buildParticipant = (
  ctx: ImportContext,
  event: MappedEvent,
  holder: GedcomNode,
  who: { personId: string | null; personPhrase: string | null }
): ParticipantRow => {
  const role = readRole(holder);
  const row: ParticipantRow = {
    eventId: event.row.id,
    id: newId(),
    note: null,
    personId: who.personId,
    personPhrase: who.personPhrase,
    role: role.role,
    roleDetail: role.roleDetail,
    sortOrder: (event.participants.at(-1)?.sortOrder ?? 0) + 1,
  };
  const leftover: GedcomNode[] = [];
  let hasRole = false;
  for (const child of holder.children) {
    const note = plainNoteText(child);
    if (isRoleNode(child) && !hasRole) {
      hasRole = true;
    } else if (child.tag === "PHRASE" && !row.personPhrase && child.value) {
      row.personPhrase = child.value;
    } else if (child.tag === "_AGE" && !row.age && child.value) {
      row.age = child.value;
    } else if (note !== undefined && !row.note) {
      row.note = note;
    } else {
      leftover.push(child);
    }
  }
  row.extensions = orNull(preserve(ctx, leftover));
  event.participants.push(row);
  return row;
};

const addLinkedParticipant: Handler<EventState> = (ctx, state, holder) => {
  if (holder.pointer === undefined) {
    return false;
  }
  if (holder.pointer === VOID_POINTER) {
    buildParticipant(ctx, state.event, holder, {
      personId: null,
      personPhrase: null,
    });
    return true;
  }
  const personId = ctx.personIds.get(holder.pointer);
  if (!personId) {
    warn(ctx, `Person ${holder.pointer} does not exist; kept as is`);
    return false;
  }
  buildParticipant(ctx, state.event, holder, { personId, personPhrase: null });
  return true;
};

const addNamedParticipant: Handler<EventState> = (ctx, state, holder) => {
  if (holder.pointer !== undefined) {
    return false;
  }
  buildParticipant(ctx, state.event, holder, {
    personId: null,
    personPhrase: holder.value ?? null,
  });
  return true;
};

// --- Event details ---------------------------------------------------------

const isFamilyOwner = (owner: EventOwner): boolean =>
  owner.person === undefined;

const readDate: Handler<EventState> = (ctx, state, date) => {
  const parsed = fromGedcom(date.value ?? "", childValue(date, "PHRASE"));
  if (state.row.dateValue || !parsed) {
    return false;
  }
  Object.assign(state.row, dateToColumns(parsed));
  const leftover = date.children.filter((child) => child.tag !== "PHRASE");
  state.extensions.push(...preserveShell(ctx, date, leftover));
  return true;
};

const readPlace: Handler<EventState> = (ctx, state, plac) => {
  if (state.row.placeId || plac.pointer !== undefined) {
    return false;
  }
  const { extensions, placeId } = resolvePlace(ctx, plac);
  state.row.placeId = placeId;
  state.extensions.push(...extensions);
  return true;
};

const textField =
  (key: "cause" | "agency" | "uid"): Handler<EventState> =>
  (_ctx, state, field) => {
    if (state.row[key] || !field.value || field.children.length > 0) {
      return false;
    }
    state.row[key] = field.value;
    return true;
  };

const readType: Handler<EventState> = (_ctx, state, type) => {
  const tag = state.row.gedcomTag ?? "";
  const takesLabel = isGenericEventTag(tag) || state.row.type === "custom";
  const isPlain = type.value !== undefined && type.children.length === 0;
  if (isPlain && !takesLabel && !state.row.description) {
    // The descriptor of a known event ("Type of residence") has no field of
    // its own in Urahn: it becomes the event's description, which is shown.
    state.row.description = type.value ?? null;
    return true;
  }
  if (!(takesLabel && isPlain) || state.label !== undefined) {
    return false;
  }
  state.label = type.value;
  return true;
};

const readAddressField: Handler<EventState> = (ctx, state, addr) => {
  if (state.row.address) {
    return false;
  }
  const { address, extensions } = readAddress(ctx, addr);
  state.row.address = address;
  state.extensions.push(...extensions);
  return true;
};

const readAge: Handler<EventState> = (ctx, state, age) => {
  if (isFamilyOwner(state.owner) || state.principalAge || !age.value) {
    return false;
  }
  state.principalAge = age.value;
  state.principalExtensions.push(...preserveShell(ctx, age, age.children));
  return true;
};

const readPrimary: Handler<EventState> = (_ctx, state, flag) => {
  const isYes = flag.value?.trim().toUpperCase() === "Y";
  if (!isYes || flag.children.length > 0) {
    return false;
  }
  state.event.isExplicitPrimary = true;
  return true;
};

/** `ADOP.FAMC`: remembered to refine the parent relation, kept as is. */
const noteAdoptiveFamily: Handler<EventState> = (ctx, state, famc) => {
  const { person } = state.owner;
  if (person && state.row.gedcomTag === "ADOP" && famc.pointer !== undefined) {
    ctx.adoptionRefs.push({ node: famc, person });
    readAndKept(ctx, [famc]);
  }
  return false;
};

/** A note marked `_DESC Y` is the event description Urahn wrote. */
const readNote: Handler<EventState> = (ctx, state, note) => {
  const description = markedNote(note, "_DESC");
  if (description && !state.row.description) {
    state.row.description = description.text;
    return true;
  }
  return attachNote(ctx, state.target, note);
};

/** Ahnenblatt / GEDCOM-L `_GODP Name`: a godparent known by name. */
const addGodparent: Handler<EventState> = (ctx, state, godparent) => {
  if (godparent.pointer !== undefined || !godparent.value) {
    return false;
  }
  const row = buildParticipant(ctx, state.event, godparent, {
    personId: null,
    personPhrase: godparent.value,
  });
  row.role = "godparent";
  row.roleDetail = null;
  return true;
};

const EVENT_HANDLERS: Handlers<EventState> = new Map([
  ["DATE", readDate],
  ["PLAC", readPlace],
  ["TYPE", readType],
  ["CAUS", textField("cause")],
  ["AGNC", textField("agency")],
  ["UID", textField("uid")],
  ["ADDR", readAddressField],
  ["AGE", readAge],
  ["_PRIM", readPrimary],
  ["_SHAR", addLinkedParticipant],
  ["ASSO", addLinkedParticipant],
  ["_SHAN", addNamedParticipant],
  ["_GODP", addGodparent],
  ["FAMC", noteAdoptiveFamily],
  ["NOTE", readNote],
  ["SNOTE", (ctx, state, note) => attachNote(ctx, state.target, note)],
  ["SOUR", (ctx, state, source) => attachCitation(ctx, state.target, source)],
  ["OBJE", (ctx, state, object) => attachMedia(ctx, state.target, object)],
]);

// --- Events ----------------------------------------------------------------

const tagType = (
  tag: string,
  isFamily: boolean,
  isNegated: boolean
): EventType | undefined =>
  isNegated
    ? negatedEventTypeOfTag(tag, isFamily)
    : eventTypeOfTag(tag, isFamily);

const eventValue = (tag: string, value: string | undefined): string | null => {
  const isFlag = isOccurrenceTag(tag) && value?.trim().toUpperCase() === "Y";
  return isFlag ? null : (value ?? null);
};

const applyLabel = (state: EventState, tag: string): void => {
  const { row } = state;
  if (isGenericEventTag(tag)) {
    row.type = eventTypeOfLabel(state.label) ?? "custom";
    row.customLabel = state.label ?? null;
  } else if (row.type === "custom") {
    row.customLabel = state.label ?? tag;
  }
};

/**
 * GEDCOM 7 `SDATE`: where an event belongs in time whose own date is
 * missing or only words. It only sorts; the structure itself stays as it was written.
 */
const applySortDate = (
  state: EventState,
  leftover: readonly GedcomNode[]
): void => {
  const sortDate = leftover.find((child) => child.tag === "SDATE");
  const parsed =
    sortDate && (state.row.dateSortMin ?? null) === null
      ? fromGedcom(sortDate.value ?? "", childValue(sortDate, "PHRASE"))
      : null;
  if (parsed && parsed.kind !== "text") {
    const { dateSortMax, dateSortMin } = dateToColumns(parsed);
    Object.assign(state.row, { dateSortMax, dateSortMin });
  }
};

const principalOf = (state: EventState): ParticipantRow[] => {
  const { person } = state.owner;
  if (!person) {
    return [];
  }
  return [
    {
      age: state.principalAge ?? null,
      eventId: state.row.id,
      extensions: orNull(state.principalExtensions),
      id: newId(),
      personId: person.target.id,
      role: "principal",
      sortOrder: 0,
    },
  ];
};

const createState = (
  owner: EventOwner,
  tag: string,
  node: GedcomNode,
  isNegated: boolean
): EventState => {
  const id = newId();
  const row: EventRow = {
    familyId: isFamilyOwner(owner) ? owner.target.id : null,
    gedcomTag: tag,
    id,
    isNegated,
    isPrimary: false,
    sortOrder: owner.events.length,
    type: tagType(tag, isFamilyOwner(owner), isNegated) ?? "custom",
    value: isNegated ? null : eventValue(tag, node.value),
  };
  return {
    event: { isExplicitPrimary: false, participants: [], row },
    extensions: [],
    owner,
    principalExtensions: [],
    row,
    target: { id, kind: "event" },
  };
};

const HAS_DIGIT = /\d/u;

/**
 * Family Tree Maker writes what a fact of its own says into `PLAC`
 * (`EVEN` / `TYPE Identifier Number` / `PLAC 2`). In its files, the plain
 * `PLAC` of an undated `EVEN` without a value is that value, not a place,
 * when it holds a number: read as a place, every number would be a town.
 * A word alone stays a place, which it may well be.
 */
const ftmDescription = (
  ctx: ImportContext,
  tag: string,
  node: GedcomNode
): GedcomNode | undefined => {
  const isCandidate =
    isFamilyTreeMaker(ctx) &&
    tag === "EVEN" &&
    node.value === undefined &&
    !findChild(node, "DATE");
  const places = isCandidate
    ? node.children.filter((child) => child.tag === "PLAC")
    : [];
  const [place] = places;
  const isPlain =
    places.length === 1 &&
    place?.value !== undefined &&
    place.pointer === undefined &&
    place.children.length === 0 &&
    !place.value.includes(",") &&
    HAS_DIGIT.test(place.value);
  return isPlain ? place : undefined;
};

/**
 * Maps an event or attribute structure of a person or family. `isNegated`
 * is for GEDCOM 7 `NO <tag>`, where the tag is the payload. Returns false
 * for structures that are not event-like.
 */
export const mapEvent = (
  ctx: ImportContext,
  owner: EventOwner,
  node: GedcomNode,
  isNegated = false
): boolean => {
  const tag = isNegated ? (node.value ?? "").trim().toUpperCase() : node.tag;
  const isKnown = tagType(tag, isFamilyOwner(owner), isNegated) !== undefined;
  const isMappable = isKnown || (!isNegated && isEventLike(node));
  if (!isMappable || node.pointer !== undefined) {
    return false;
  }
  const state = createState(owner, tag, node, isNegated);
  const description = isNegated ? undefined : ftmDescription(ctx, tag, node);
  if (description) {
    state.row.value = description.value?.trim() || null;
  }
  const leftover = dispatch(
    ctx,
    state,
    node.children.filter((child) => child !== description),
    EVENT_HANDLERS
  );
  applyLabel(state, tag);
  applySortDate(state, leftover);
  state.extensions.push(...preserve(ctx, leftover));
  state.row.extensions = orNull(state.extensions);
  state.event.participants.unshift(...principalOf(state));
  owner.events.push(state.event);
  return true;
};

/** The first event of each type is the primary one, unless `_PRIM Y` says so. */
export const assignPrimaries = (mapped: readonly MappedEvent[]): void => {
  const chosen = new Map<string, MappedEvent>();
  for (const event of mapped) {
    const current = chosen.get(event.row.type);
    const isBetter =
      !current || (event.isExplicitPrimary && !current.isExplicitPrimary);
    if (isBetter && !event.row.isNegated) {
      chosen.set(event.row.type, event);
    }
  }
  for (const event of chosen.values()) {
    event.row.isPrimary = true;
  }
};

/** Moves the finished events of an owner into the row lists. */
export const commitEvents = (ctx: ImportContext, owner: EventOwner): void => {
  assignPrimaries(owner.events);
  for (const event of owner.events) {
    ctx.rows.events.push(event.row);
    ctx.rows.participants.push(...event.participants);
  }
};
