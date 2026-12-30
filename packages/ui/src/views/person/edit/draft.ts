import {
  addEvent,
  addName,
  addNote,
  addPerson,
  deleteEvent,
  deleteName,
  familyChildren,
  familyPartners,
  fromCanonical,
  linkMedia,
  mediaLinks,
  normalizeFormLanguage,
  principalEvent,
  relationIn,
  removeChild,
  researchNotes,
  targetKey,
  toCanonical,
  updateEvent,
  updateName,
  updatePerson,
  uuidv7,
} from "@urahn/core";
import type {
  CropRect,
  EventInput,
  EventPatch,
  EventType,
  HistoricalDate,
  LifeEvent,
  NameForm,
  NameInput,
  ParentRelation,
  PersonName,
  Sex,
  TreeSnapshot,
  Tx,
} from "@urahn/core";

import { UNION_TYPES } from "../../../components/editors/event-draft";
import {
  draftFromName,
  emptyNameDraft,
  hasNameParts,
  isCallNameConsistent,
} from "../../../components/editors/name-draft";
import type { NameDraft } from "../../../components/editors/name-draft";
import { personCrop } from "../../../lib/face-frame";
import { kindOfItem } from "../../media/logic";
import { firstDayOf, isBefore, lastDayOf } from "../days";

/** The two events every life has; everything else is in the event list. */
export const VITAL_TYPES = ["birth", "death"] as const;
export type VitalType = (typeof VITAL_TYPES)[number];

export const LIVING_VALUES = ["living", "deceased", "unknown"] as const;
type LivingValue = (typeof LIVING_VALUES)[number];

const LIVING_FLAG: Record<LivingValue, boolean | null> = {
  deceased: false,
  living: true,
  unknown: null,
};

const livingValueOf = (isLiving: boolean | null): LivingValue => {
  if (isLiving === null) {
    return "unknown";
  }
  return isLiving ? "living" : "deceased";
};

export interface NameEntry extends NameDraft {
  /** Stable list key, also for names that are not stored yet. */
  key: string;
  /** The stored row; `null` for a name added in this session. */
  id: string | null;
}

export interface VitalDraft {
  /** The stored event this row was loaded from; `null` when there is none. */
  eventId: string | null;
  date: HistoricalDate | null;
  placeId: string | null;
  description: string;
  cause: string;
}

/** The fields of an event that are edited inline on the person page. */
export interface EventFields {
  type: EventType;
  /** The name of a custom event. */
  customLabel: string;
  date: HistoricalDate | null;
  placeId: string | null;
  /** What an attribute-like event states, e.g. the occupation. */
  value: string;
  description: string;
  cause: string;
}

export interface EventAddition extends EventFields {
  key: string;
}

/** A file that is in the project but not linked to the person yet. */
interface MediaAddition {
  key: string;
  mediaId: string;
  caption: string;
}

interface NoteAddition {
  key: string;
  body: string;
}

/**
 * Everything the edit page stages. Names and vital events hold full values;
 * the family part only holds what differs from the stored tree, so links
 * added meanwhile simply show up.
 */
export interface PersonDraft {
  sex: Sex;
  living: LivingValue;
  isPrivate: boolean;
  /** Name of the line the person founds; empty for none. */
  lineage: string;
  /** Display order; exactly one entry is the primary name. */
  names: NameEntry[];
  vitals: Record<VitalType, VitalDraft>;
  /** Changed relations to a parent, keyed by `relationKey`. */
  relations: Record<string, ParentRelation>;
  /** `family_children` rows to remove: own parent links and children. */
  removedChildLinks: string[];
  /** Own `family_partners` rows to remove (leaving a union). */
  removedPartnerRows: string[];
  addedEvents: EventAddition[];
  /** Edited events beyond birth and death, keyed by event. */
  eventEdits: Record<string, EventFields>;
  /** Events to remove, the stored birth or death among them. */
  removedEvents: string[];
  /** The media item shown as the person's face. */
  portraitId: string | null;
  addedMedia: MediaAddition[];
  /** Changed captions, keyed by `media_links` row. */
  mediaCaptions: Record<string, string>;
  /**
   * Where the person is on a picture, keyed by media item, as chosen on
   * this page: the part the portrait shows. `null` takes the region off.
   */
  mediaCrops: Record<string, CropRect | null>;
  removedMediaLinks: string[];
  addedNotes: NoteAddition[];
  /** Changed note texts, keyed by note; an emptied note is deleted. */
  noteBodies: Record<string, string>;
  removedNotes: string[];
}

/** A change to the draft: new values, or what follows from the current ones. */
export type DraftPatch =
  | Partial<PersonDraft>
  | ((draft: PersonDraft) => Partial<PersonDraft>);

export const patchDraft = (
  draft: PersonDraft,
  changes: DraftPatch
): PersonDraft => ({
  ...draft,
  ...(typeof changes === "function" ? changes(draft) : changes),
});

/**
 * Which fields a patch changes, so typing on in one field is one step of
 * the draft (`useSteppedChange`). A patch worked out from the draft is a
 * step of its own (`null`).
 */
export const changedFields = (changes: DraftPatch): string | null =>
  typeof changes === "function" ? null : Object.keys(changes).join(",");

export const relationKey = (linkId: string, slot: 1 | 2): string =>
  `${linkId}:${slot}`;

const emptyVital = (): VitalDraft => ({
  cause: "",
  date: null,
  description: "",
  eventId: null,
  placeId: null,
});

/** A vital row with nothing in it, still the row of its event. */
export const clearedVital = ({ eventId }: VitalDraft): VitalDraft => ({
  ...emptyVital(),
  eventId,
});

export const newNameEntry = (isFirst: boolean): NameEntry => ({
  ...emptyNameDraft(isFirst),
  id: null,
  key: uuidv7(),
});

export const emptyDraft = (): PersonDraft => ({
  addedEvents: [],
  addedMedia: [],
  eventEdits: {},
  addedNotes: [],
  isPrivate: false,
  lineage: "",
  living: "unknown",
  mediaCaptions: {},
  mediaCrops: {},
  names: [newNameEntry(true)],
  noteBodies: {},
  portraitId: null,
  relations: {},
  removedChildLinks: [],
  removedEvents: [],
  removedMediaLinks: [],
  removedNotes: [],
  removedPartnerRows: [],
  sex: "U",
  vitals: { birth: emptyVital(), death: emptyVital() },
});

/**
 * The event a vital row edits: the preferred one of exactly that type. A
 * "did not die" is none: it has a row of its own, and a date typed here
 * makes a new event beside it.
 */
export const vitalEventOf = (
  snapshot: TreeSnapshot,
  personId: string,
  type: VitalType
): LifeEvent | undefined => principalEvent(snapshot, personId, [type]);

const vitalFromEvent = (event: LifeEvent | undefined): VitalDraft =>
  event
    ? {
        cause: event.cause ?? "",
        date: event.dateValue ? fromCanonical(event.dateValue) : null,
        description: event.description ?? "",
        eventId: event.id,
        placeId: event.placeId,
      }
    : emptyVital();

export const draftFromSnapshot = (
  snapshot: TreeSnapshot,
  personId: string
): PersonDraft => {
  const person = snapshot.persons.get(personId);
  const stored = snapshot.namesByPerson.get(personId) ?? [];
  const vital = (type: VitalType) =>
    vitalFromEvent(vitalEventOf(snapshot, personId, type));
  return {
    ...emptyDraft(),
    isPrivate: person?.isPrivate ?? false,
    lineage: person?.lineage ?? "",
    living: livingValueOf(person?.isLiving ?? null),
    names:
      stored.length > 0
        ? stored.map((name, index) => ({
            ...draftFromName(name),
            id: name.id,
            isPrimary: index === 0,
            key: name.id,
          }))
        : [newNameEntry(true)],
    portraitId: person?.primaryMediaId ?? null,
    sex: person?.sex ?? "U",
    vitals: { birth: vital("birth"), death: vital("death") },
  };
};

const sameVital = (a: VitalDraft, b: VitalDraft): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

/**
 * Follows writes that happened beside the draft (the event dialog): a
 * vital row nobody typed in takes what its event holds now, and so does
 * one whose event is another by now. `base` is the person as the draft
 * last saw them, `stored` as they are. Otherwise the row would show the
 * old values as a change and write them back over the dialog's. Returns
 * the same object when nothing is stale.
 */
export const rebaseDraft = (
  draft: PersonDraft,
  base: PersonDraft,
  stored: PersonDraft
): PersonDraft => {
  const stale = VITAL_TYPES.filter((type) => {
    const typed = draft.vitals[type];
    const now = stored.vitals[type];
    return (
      now.eventId !== typed.eventId ||
      (sameVital(typed, base.vitals[type]) && !sameVital(typed, now))
    );
  });
  if (stale.length === 0) {
    return draft;
  }
  const vitals = { ...draft.vitals };
  for (const type of stale) {
    vitals[type] = stored.vitals[type];
  }
  return { ...draft, vitals };
};

export const isVitalEmpty = (vital: VitalDraft): boolean =>
  vital.date === null &&
  vital.placeId === null &&
  vital.description.trim() === "" &&
  vital.cause.trim() === "";

/** True when the death (or burial) is dated before the birth. */
export const diesBeforeBirth = ({ vitals }: PersonDraft): boolean =>
  isBefore(lastDayOf(vitals.death.date), firstDayOf(vitals.birth.date));

/** Writes to the records attached to a person: media links and notes. */
type RecordOp =
  | {
      op: "add-media-link";
      mediaId: string;
      caption: string | null;
      cropRect: CropRect | null;
      sortOrder: number;
    }
  | { op: "set-caption"; linkId: string; caption: string | null }
  | { op: "set-crop"; linkId: string; cropRect: CropRect | null }
  | { op: "remove-media-link"; linkId: string }
  | { op: "add-note"; body: string }
  | { op: "update-note"; noteId: string; body: string }
  | { op: "remove-note"; noteId: string };

const RECORD_OPS: ReadonlySet<string> = new Set([
  "add-media-link",
  "set-caption",
  "set-crop",
  "remove-media-link",
  "add-note",
  "update-note",
  "remove-note",
]);

const isRecordOp = (op: DraftOp): op is RecordOp => RECORD_OPS.has(op.op);

/** One write the draft asks for; a plan is a list of these. */
export type DraftOp = PersonOp | RecordOp;

/** Writes to the person, its names, vital events and family links. */
type PersonOp =
  | {
      op: "update-person";
      patch: {
        sex?: Sex;
        isLiving?: boolean | null;
        isPrivate?: boolean;
        lineage?: string | null;
        primaryMediaId?: string | null;
      };
    }
  | { op: "add-name"; input: NameInput }
  | { op: "update-name"; nameId: string; input: NameInput }
  | { op: "remove-name"; nameId: string }
  | { op: "add-event"; input: Omit<EventInput, "principalId"> }
  | { op: "update-event"; eventId: string; patch: EventPatch }
  | { op: "delete-event"; eventId: string }
  | {
      op: "set-relation";
      linkId: string;
      slot: 1 | 2;
      relation: ParentRelation;
    }
  | { op: "remove-child-link"; linkId: string }
  | { op: "remove-partner-row"; rowId: string };

const text = (value: string): string | null => value.trim() || null;

/** A form keeps what it holds, with empty parts as `null`; empty forms go. */
const cleanForms = (forms: readonly NameForm[]): NameForm[] | null => {
  const kept = forms
    .map((form) => ({
      ...form,
      given: form.given?.trim() || null,
      language: normalizeFormLanguage(form.language?.trim() ?? "") || null,
      surname: form.surname?.trim() || null,
    }))
    .filter((form) => form.given || form.surname || form.nickname);
  return kept.length > 0 ? kept : null;
};

const nameFields = (entry: NameDraft) => ({
  callName: text(entry.callName),
  date: entry.date,
  forms: cleanForms(entry.forms),
  given: text(entry.given),
  language: text(entry.language),
  nickname: text(entry.nickname),
  prefix: text(entry.prefix),
  suffix: text(entry.suffix),
  surname: text(entry.surname),
  surnameFirst: entry.surnameFirst,
  surnamePrefix: text(entry.surnamePrefix),
  type: entry.type,
  withhold: entry.withhold,
});

type NameFields = ReturnType<typeof nameFields>;

const FIELD_KEYS = [
  "callName",
  "given",
  "language",
  "nickname",
  "prefix",
  "suffix",
  "surname",
  "surnameFirst",
  "surnamePrefix",
  "type",
  "withhold",
] as const;

const sameFields = (stored: PersonName, fields: NameFields): boolean =>
  FIELD_KEYS.every((key) => (stored[key] ?? null) === fields[key]) &&
  (stored.dateValue ?? null) ===
    (fields.date ? toCanonical(fields.date) : null) &&
  JSON.stringify(stored.forms ?? null) === JSON.stringify(fields.forms);

/** Whether anything is written in a name, be it only in another script. */
export const holdsName = (entry: NameDraft): boolean =>
  hasNameParts(entry) || cleanForms(entry.forms) !== null;

/**
 * The entries that end up stored, primary first: named ones, plus a stored
 * primary name even when it was emptied (the person then has no name). A
 * file may bring a further name that is nothing but a citation or a note:
 * nobody emptied that one, so it stays.
 */
const effectiveNames = (
  draft: PersonDraft,
  stored: ReadonlyMap<string, PersonName> | null
): NameEntry[] => {
  const kept = draft.names.filter((entry) => {
    const name = entry.id ? stored?.get(entry.id) : undefined;
    if (entry.id && stored && !name) {
      return false;
    }
    const wasEmpty = name !== undefined && !holdsName(draftFromName(name));
    return (
      holdsName(entry) || wasEmpty || (entry.id !== null && entry.isPrimary)
    );
  });
  const primary = kept.find((entry) => entry.isPrimary) ?? kept[0];
  return primary
    ? [primary, ...kept.filter((entry) => entry.key !== primary.key)]
    : [];
};

const sameSequence = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((value, index) => value === b[index]);

/** Whether the stored names changed their order, or a new one cut in. */
const isReordered = (
  stored: readonly PersonName[],
  entries: readonly NameEntry[]
): boolean => {
  const ids = entries.flatMap((entry) => (entry.id ? [entry.id] : []));
  const kept = new Set(ids);
  const before = stored.map((name) => name.id).filter((id) => kept.has(id));
  const firstNew = entries.findIndex((entry) => entry.id === null);
  const newCutsIn =
    firstNew !== -1 && entries.slice(firstNew).some((entry) => entry.id);
  return newCutsIn || !sameSequence(before, ids);
};

const planNames = (
  snapshot: TreeSnapshot,
  personId: string,
  draft: PersonDraft
): DraftOp[] => {
  const stored = snapshot.namesByPerson.get(personId) ?? [];
  const byId = new Map(stored.map((name) => [name.id, name]));
  const entries = effectiveNames(draft, byId);
  const reordered = isReordered(stored, entries);
  const nextOrder = Math.max(
    stored.length,
    ...stored.map((name) => name.sortOrder + 1)
  );
  const ops: DraftOp[] = [];
  let added = 0;
  for (const [index, entry] of entries.entries()) {
    const fields = nameFields(entry);
    const isPrimary = index === 0;
    const current = entry.id ? byId.get(entry.id) : undefined;
    if (!current) {
      const sortOrder = reordered ? index : nextOrder + added;
      added += 1;
      ops.push({ input: { ...fields, isPrimary, sortOrder }, op: "add-name" });
      continue;
    }
    const sortOrder = reordered ? index : current.sortOrder;
    const unchanged =
      sameFields(current, fields) &&
      current.isPrimary === isPrimary &&
      current.sortOrder === sortOrder;
    if (!unchanged) {
      ops.push({
        input: {
          ...fields,
          isPrimary,
          sortOrder,
        },
        nameId: current.id,
        op: "update-name",
      });
    }
  }
  const keptIds = new Set(entries.map((entry) => entry.id));
  for (const name of stored) {
    if (!keptIds.has(name.id)) {
      ops.push({ nameId: name.id, op: "remove-name" });
    }
  }
  return ops;
};

const vitalPatch = (event: LifeEvent, vital: VitalDraft): EventPatch => {
  const patch: EventPatch = {};
  const dateValue = vital.date ? toCanonical(vital.date) : null;
  if ((event.dateValue ?? null) !== dateValue) {
    patch.date = vital.date;
  }
  if (event.placeId !== vital.placeId) {
    patch.placeId = vital.placeId;
  }
  if ((event.description ?? null) !== text(vital.description)) {
    patch.description = text(vital.description);
  }
  if ((event.cause ?? null) !== text(vital.cause)) {
    patch.cause = text(vital.cause);
  }
  return patch;
};

const newVitalEvent = (
  type: VitalType,
  vital: VitalDraft
): Omit<EventInput, "principalId"> => ({
  cause: text(vital.cause),
  date: vital.date,
  description: text(vital.description),
  isPrimary: true,
  placeId: vital.placeId,
  type,
});

/** Writes a birth or death typed into its fields as an event. */
export const addVitalEvent = (
  tx: Tx,
  personId: string,
  type: VitalType,
  vital: VitalDraft
): void => {
  addEvent(tx, { ...newVitalEvent(type, vital), principalId: personId });
};

/**
 * Whether an event holds more than its row shows as fields: other people,
 * the age it names, citations, files, notes, a place's address, GEDCOM
 * structures that are only kept.
 */
const holdsMore = (
  snapshot: TreeSnapshot,
  personId: string,
  event: LifeEvent
): boolean => {
  const key = targetKey("event", event.id);
  const attached = [
    snapshot.citationLinksByTarget,
    snapshot.mediaLinksByTarget,
    snapshot.notesByTarget,
  ].some((byTarget) => (byTarget.get(key)?.length ?? 0) > 0);
  return (
    attached ||
    Boolean(event.value || event.address || event.agency) ||
    (event.extensions?.length ?? 0) > 0 ||
    (snapshot.participantsByEvent.get(event.id) ?? []).some(
      ({ age, personId: id }) => id !== personId || Boolean(age)
    )
  );
};

/**
 * Whether saving takes a stored birth or death away: it was removed, or
 * all it held was emptied. An emptied one keeps what else hangs on it, and
 * one that never held a date ("1 DEAT Y") goes only when it is removed.
 */
export const removesVital = (
  snapshot: TreeSnapshot,
  personId: string,
  draft: PersonDraft,
  type: VitalType
): boolean => {
  const vital = draft.vitals[type];
  const event = vitalEventOf(snapshot, personId, type);
  if (!event || event.id !== vital.eventId || !isVitalEmpty(vital)) {
    return false;
  }
  return (
    draft.removedEvents.includes(event.id) ||
    !(
      isVitalEmpty(vitalFromEvent(event)) ||
      holdsMore(snapshot, personId, event)
    )
  );
};

const planVital = (
  snapshot: TreeSnapshot,
  personId: string,
  type: VitalType,
  draft: PersonDraft
): DraftOp[] => {
  const vital = draft.vitals[type];
  const event = vitalEventOf(snapshot, personId, type);
  if ((event?.id ?? null) !== vital.eventId) {
    // The stored event changed beside the draft; never write over it.
    return [];
  }
  if (!event) {
    return isVitalEmpty(vital)
      ? []
      : [{ input: newVitalEvent(type, vital), op: "add-event" }];
  }
  if (removesVital(snapshot, personId, draft, type)) {
    return [{ eventId: event.id, op: "delete-event" }];
  }
  const patch = vitalPatch(event, vital);
  return Object.keys(patch).length > 0
    ? [{ eventId: event.id, op: "update-event", patch }]
    : [];
};

export const newEvent = (type: EventType): EventAddition => ({
  cause: "",
  customLabel: "",
  date: null,
  description: "",
  key: uuidv7(),
  placeId: null,
  type,
  value: "",
});

export const eventFieldsOf = (event: LifeEvent): EventFields => ({
  cause: event.cause ?? "",
  customLabel: event.customLabel ?? "",
  date: event.dateValue ? fromCanonical(event.dateValue) : null,
  description: event.description ?? "",
  placeId: event.placeId,
  type: event.type,
  value: event.value ?? "",
});

/**
 * The person's own events beyond the two vital rows, in chronological
 * order (undated last). Events of a union belong to the family.
 */
export const otherEventsOf = (
  snapshot: TreeSnapshot,
  personId: string
): LifeEvent[] => {
  const vital = new Set(
    VITAL_TYPES.map((type) => vitalEventOf(snapshot, personId, type)?.id)
  );
  const found = new Map<string, LifeEvent>();
  for (const row of snapshot.participationsByPerson.get(personId) ?? []) {
    const event = snapshot.events.get(row.eventId);
    const own = row.role === "principal" && event && !event.familyId;
    if (own && !vital.has(event.id)) {
      found.set(event.id, event);
    }
  }
  return [...found.values()].toSorted(
    (a, b) =>
      (a.dateSortMin ?? Number.MAX_SAFE_INTEGER) -
        (b.dateSortMin ?? Number.MAX_SAFE_INTEGER) || a.sortOrder - b.sortOrder
  );
};

const eventInput = (fields: EventFields) => ({
  cause: text(fields.cause),
  customLabel: fields.type === "custom" ? text(fields.customLabel) : null,
  date: fields.date,
  description: text(fields.description),
  placeId: fields.placeId,
  type: fields.type,
  value: text(fields.value),
});

export const eventPatch = (
  event: LifeEvent,
  fields: EventFields
): EventPatch => {
  const next = eventInput(fields);
  const patch: EventPatch = {};
  if (event.type !== next.type) {
    patch.type = next.type;
  }
  if ((event.customLabel ?? null) !== next.customLabel) {
    patch.customLabel = next.customLabel;
  }
  const dateValue = next.date ? toCanonical(next.date) : null;
  if ((event.dateValue ?? null) !== dateValue) {
    patch.date = next.date;
  }
  if (event.placeId !== next.placeId) {
    patch.placeId = next.placeId;
  }
  if ((event.value ?? null) !== next.value) {
    patch.value = next.value;
  }
  if ((event.description ?? null) !== next.description) {
    patch.description = next.description;
  }
  if ((event.cause ?? null) !== next.cause) {
    patch.cause = next.cause;
  }
  return patch;
};

const planEvents = (
  snapshot: TreeSnapshot,
  personId: string,
  draft: PersonDraft
): DraftOp[] => {
  const removed = new Set(draft.removedEvents);
  const ops: DraftOp[] = [];
  for (const event of otherEventsOf(snapshot, personId)) {
    const edit = draft.eventEdits[event.id];
    if (removed.has(event.id)) {
      ops.push({ eventId: event.id, op: "delete-event" });
    } else if (edit) {
      const patch = eventPatch(event, edit);
      if (Object.keys(patch).length > 0) {
        ops.push({ eventId: event.id, op: "update-event", patch });
      }
    }
  }
  for (const entry of draft.addedEvents) {
    ops.push({ input: eventInput(entry), op: "add-event" });
  }
  return ops;
};

/** A custom event still without the words that name it. */
export const isUnnamed = (
  fields: Pick<EventFields, "type" | "customLabel">
): boolean => fields.type === "custom" && !fields.customLabel.trim();

/**
 * Whether an event of the person's own kind ("custom") has no name yet.
 * Such a draft cannot be saved; an event that is being removed does not
 * count.
 */
export const hasUnnamedEvent = (
  draft: PersonDraft,
  events: readonly LifeEvent[] = [],
  isNew: (eventId: string) => boolean = () => false
): boolean => {
  const removed = new Set(draft.removedEvents);
  // An event counts once this draft added or changed it: an old event
  // without a name does not keep an unrelated change from being saved.
  const touched = events
    .filter(
      (event) =>
        !removed.has(event.id) &&
        (isNew(event.id) || event.id in draft.eventEdits)
    )
    .map((event) => draft.eventEdits[event.id] ?? eventFieldsOf(event));
  return [...draft.addedEvents, ...touched].some(isUnnamed);
};

/** Not suggested for one person: they have rows, or belong to a couple. */
const NOT_SUGGESTED: ReadonlySet<EventType> = new Set([
  ...VITAL_TYPES,
  ...UNION_TYPES,
  "custom",
]);

/** Rites and endings that happen once; a second one is not suggested. */
const ONCE_TYPES: ReadonlySet<EventType> = new Set([
  "baptism",
  "naming",
  "circumcision",
  "first_communion",
  "confirmation",
  "bar_mitzvah",
  "bat_mitzvah",
  "burial",
  "cremation",
  "retirement",
]);

/** Neutral starting points for a project without events to learn from. */
const DEFAULT_SUGGESTIONS: readonly EventType[] = [
  "occupation",
  "residence",
  "education",
  "burial",
];

const MAX_SUGGESTIONS = 5;

/**
 * Event types to offer as quick picks: the ones this project records most
 * for a person, then neutral defaults. Birth and death have their own
 * rows, and a once-in-a-life event the person already has is left out.
 */
export const suggestedEventTypes = (
  snapshot: TreeSnapshot,
  personId: string | null,
  draft: PersonDraft
): EventType[] => {
  const counts = new Map<EventType, number>();
  for (const event of snapshot.events.values()) {
    if (!(event.familyId || NOT_SUGGESTED.has(event.type))) {
      counts.set(event.type, (counts.get(event.type) ?? 0) + 1);
    }
  }
  const removed = new Set(draft.removedEvents);
  const stored = personId ? otherEventsOf(snapshot, personId) : [];
  const has = new Set<EventType>([
    ...stored
      .filter((event) => !removed.has(event.id))
      .map((event) => draft.eventEdits[event.id]?.type ?? event.type),
    ...draft.addedEvents.map((entry) => entry.type),
  ]);
  const ranked = [...counts.entries()]
    .toSorted((a, b) => b[1] - a[1])
    .map(([type]) => type);
  return [...new Set([...ranked, ...DEFAULT_SUGGESTIONS])]
    .filter((type) => !(ONCE_TYPES.has(type) && has.has(type)))
    .slice(0, MAX_SUGGESTIONS);
};

const personLinks = (snapshot: TreeSnapshot, personId: string) =>
  snapshot.mediaLinksByTarget.get(targetKey("person", personId)) ?? [];

/** The portrait after saving: gone when its last link is being removed. */
export const effectivePortrait = (
  snapshot: TreeSnapshot,
  personId: string,
  draft: PersonDraft
): string | null => {
  const removed = new Set(draft.removedMediaLinks);
  const linked = personLinks(snapshot, personId).filter(
    (link) => link.mediaId === draft.portraitId
  );
  const unlinked =
    linked.length > 0 && linked.every((link) => removed.has(link.id));
  // Taken off and added again on the same page, the file is linked anew.
  const addedAgain = draft.addedMedia.some(
    (entry) => entry.mediaId === draft.portraitId
  );
  return unlinked && !addedAgain ? null : draft.portraitId;
};

/** Added files that are not linked already, each media item once. */
const newMediaOf = (
  draft: PersonDraft,
  linkedIds: ReadonlySet<string>
): MediaAddition[] => {
  const seen = new Set(linkedIds);
  return draft.addedMedia.filter((entry) => {
    if (seen.has(entry.mediaId)) {
      return false;
    }
    seen.add(entry.mediaId);
    return true;
  });
};

/** The first of these files that is a picture. */
export const firstImageOf = (
  snapshot: TreeSnapshot,
  mediaIds: readonly string[]
): string | undefined =>
  mediaIds.find((id) => {
    const item = snapshot.media.get(id);
    return item !== undefined && kindOfItem(item) === "image";
  });

/**
 * Files that were taken in, as part of the draft: those the person does
 * not show yet join the added ones, and the first picture becomes the
 * portrait of a person without one. Reads the draft as it is now, so
 * whatever changed while the files were read in stays.
 */
export const withAddedMedia = (
  snapshot: TreeSnapshot,
  personId: string | null,
  draft: PersonDraft,
  mediaIds: readonly string[]
): Partial<PersonDraft> => {
  const removed = new Set(draft.removedMediaLinks);
  const shown = new Set([
    ...(personId ? personLinks(snapshot, personId) : [])
      .filter((link) => !removed.has(link.id))
      .map((link) => link.mediaId),
    ...draft.addedMedia.map((entry) => entry.mediaId),
  ]);
  const fresh = [...new Set(mediaIds)].filter(
    (id) => !shown.has(id) && snapshot.media.has(id)
  );
  if (fresh.length === 0) {
    return {};
  }
  return {
    addedMedia: [
      ...draft.addedMedia,
      ...fresh.map((mediaId) => ({ caption: "", key: mediaId, mediaId })),
    ],
    portraitId: draft.portraitId ?? firstImageOf(snapshot, fresh) ?? null,
  };
};

const sameCrop = (a: CropRect | null, b: CropRect | null): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

/**
 * Where the person is on one of their pictures: as chosen on the page,
 * else as their link to the picture says.
 */
export const cropOf = (
  snapshot: TreeSnapshot,
  personId: string | null,
  draft: PersonDraft,
  mediaId: string
): CropRect | null => {
  const chosen = draft.mediaCrops[mediaId];
  if (chosen !== undefined) {
    return chosen;
  }
  return personId ? personCrop(snapshot, personId, mediaId) : null;
};

const planMedia = (
  snapshot: TreeSnapshot,
  personId: string,
  draft: PersonDraft
): DraftOp[] => {
  const links = personLinks(snapshot, personId);
  const removed = new Set(draft.removedMediaLinks);
  const ops: DraftOp[] = [];
  // A picture can be linked twice, with two regions: the one chosen here is
  // that of the first link, which `personCrop` reads.
  const placed = new Set<string>();
  for (const link of links) {
    const caption = draft.mediaCaptions[link.id];
    if (removed.has(link.id)) {
      ops.push({ linkId: link.id, op: "remove-media-link" });
      continue;
    }
    if (caption !== undefined && text(caption) !== (link.caption ?? null)) {
      ops.push({ caption: text(caption), linkId: link.id, op: "set-caption" });
    }
    const cropRect = draft.mediaCrops[link.mediaId];
    if (
      cropRect !== undefined &&
      !placed.has(link.mediaId) &&
      !sameCrop(cropRect, link.cropRect)
    ) {
      ops.push({ cropRect, linkId: link.id, op: "set-crop" });
    }
    placed.add(link.mediaId);
  }
  const kept = links.filter((link) => !removed.has(link.id));
  const nextOrder = Math.max(
    links.length,
    ...links.map((link) => link.sortOrder + 1)
  );
  const added = newMediaOf(draft, new Set(kept.map((link) => link.mediaId)));
  for (const [index, entry] of added.entries()) {
    ops.push({
      caption: text(entry.caption),
      cropRect: draft.mediaCrops[entry.mediaId] ?? null,
      mediaId: entry.mediaId,
      op: "add-media-link",
      sortOrder: nextOrder + index,
    });
  }
  return ops;
};

const planNotes = (
  snapshot: TreeSnapshot,
  personId: string,
  draft: PersonDraft
): DraftOp[] => {
  const notes = snapshot.notesByTarget.get(targetKey("person", personId)) ?? [];
  const removed = new Set(draft.removedNotes);
  const ops: DraftOp[] = [];
  for (const note of notes) {
    const body = draft.noteBodies[note.id]?.trim();
    if (removed.has(note.id) || body === "") {
      ops.push({ noteId: note.id, op: "remove-note" });
    } else if (body !== undefined && body !== note.body.trim()) {
      ops.push({ body, noteId: note.id, op: "update-note" });
    }
  }
  for (const entry of draft.addedNotes) {
    if (entry.body.trim() !== "") {
      ops.push({ body: entry.body.trim(), op: "add-note" });
    }
  }
  return ops;
};

const planPerson = (
  snapshot: TreeSnapshot,
  personId: string,
  draft: PersonDraft
): DraftOp[] => {
  const person = snapshot.persons.get(personId);
  if (!person) {
    return [];
  }
  const patch: Extract<DraftOp, { op: "update-person" }>["patch"] = {};
  if (person.sex !== draft.sex) {
    patch.sex = draft.sex;
  }
  if (person.isLiving !== LIVING_FLAG[draft.living]) {
    patch.isLiving = LIVING_FLAG[draft.living];
  }
  if (person.isPrivate !== draft.isPrivate) {
    patch.isPrivate = draft.isPrivate;
  }
  const lineage = text(draft.lineage);
  if ((person.lineage ?? null) !== lineage) {
    patch.lineage = lineage;
  }
  const portraitId = effectivePortrait(snapshot, personId, draft);
  if ((person.primaryMediaId ?? null) !== portraitId) {
    patch.primaryMediaId = portraitId;
  }
  return Object.keys(patch).length > 0 ? [{ op: "update-person", patch }] : [];
};

const planFamily = (
  snapshot: TreeSnapshot,
  personId: string,
  draft: PersonDraft
): DraftOp[] => {
  const ops: DraftOp[] = [];
  const ownLinks = snapshot.familiesByChild.get(personId) ?? [];
  const unions = snapshot.familiesByPartner.get(personId) ?? [];
  const removable = new Set(ownLinks.map((link) => link.id));
  const ownRows = new Set<string>();
  for (const familyId of unions) {
    for (const child of snapshot.childrenByFamily.get(familyId) ?? []) {
      removable.add(child.id);
    }
    for (const partner of snapshot.partnersByFamily.get(familyId) ?? []) {
      if (partner.personId === personId) {
        ownRows.add(partner.id);
      }
    }
  }
  const removed = new Set(
    draft.removedChildLinks.filter((id) => removable.has(id))
  );
  for (const link of ownLinks) {
    if (removed.has(link.id)) {
      continue;
    }
    for (const slot of [1, 2] as const) {
      const relation = draft.relations[relationKey(link.id, slot)];
      const current = relationIn(link, slot);
      if (relation && relation !== current) {
        ops.push({ linkId: link.id, op: "set-relation", relation, slot });
      }
    }
  }
  for (const linkId of removed) {
    ops.push({ linkId, op: "remove-child-link" });
  }
  for (const rowId of new Set(draft.removedPartnerRows)) {
    if (ownRows.has(rowId)) {
      ops.push({ op: "remove-partner-row", rowId });
    }
  }
  return ops;
};

/**
 * What saving the draft has to write, compared with the stored tree. An
 * untouched draft yields an empty plan, which is also the dirty check.
 */
export const planDraft = (
  snapshot: TreeSnapshot,
  personId: string,
  draft: PersonDraft
): DraftOp[] => [
  ...planPerson(snapshot, personId, draft),
  ...planNames(snapshot, personId, draft),
  ...VITAL_TYPES.flatMap((type) => planVital(snapshot, personId, type, draft)),
  ...planEvents(snapshot, personId, draft),
  ...planFamily(snapshot, personId, draft),
  ...planMedia(snapshot, personId, draft),
  ...planNotes(snapshot, personId, draft),
];

/** Media links and notes: the records attached to the person. */
const applyRecordOp = (tx: Tx, personId: string, op: RecordOp): void => {
  const target = { id: personId, kind: "person" } as const;
  switch (op.op) {
    case "add-media-link": {
      linkMedia(tx, op.mediaId, target, {
        caption: op.caption,
        cropRect: op.cropRect,
        sortOrder: op.sortOrder,
      });
      break;
    }
    case "set-crop": {
      tx.update(mediaLinks, op.linkId, { cropRect: op.cropRect });
      break;
    }
    case "set-caption": {
      tx.update(mediaLinks, op.linkId, { caption: op.caption });
      break;
    }
    case "remove-media-link": {
      tx.remove(mediaLinks, op.linkId);
      break;
    }
    case "add-note": {
      addNote(tx, target, op.body);
      break;
    }
    case "update-note": {
      tx.update(researchNotes, op.noteId, { body: op.body });
      break;
    }
    case "remove-note": {
      tx.remove(researchNotes, op.noteId);
      break;
    }
    default: {
      break;
    }
  }
};

const applyPersonOp = (tx: Tx, personId: string, op: PersonOp): void => {
  switch (op.op) {
    case "update-person": {
      updatePerson(tx, personId, op.patch);
      break;
    }
    case "add-name": {
      addName(tx, personId, op.input);
      break;
    }
    case "update-name": {
      updateName(tx, op.nameId, op.input);
      break;
    }
    case "remove-name": {
      deleteName(tx, op.nameId);
      break;
    }
    case "add-event": {
      addEvent(tx, { ...op.input, principalId: personId });
      break;
    }
    case "update-event": {
      updateEvent(tx, op.eventId, op.patch);
      break;
    }
    case "delete-event": {
      deleteEvent(tx, op.eventId);
      break;
    }
    case "set-relation": {
      tx.update(
        familyChildren,
        op.linkId,
        op.slot === 1
          ? { relationToPartner1: op.relation }
          : { relationToPartner2: op.relation }
      );
      break;
    }
    case "remove-child-link": {
      removeChild(tx, op.linkId);
      break;
    }
    case "remove-partner-row": {
      tx.remove(familyPartners, op.rowId);
      break;
    }
    default: {
      break;
    }
  }
};

/** Writes the whole plan into one transaction: one undoable step. */
export const applyDraft = (
  tx: Tx,
  snapshot: TreeSnapshot,
  personId: string,
  draft: PersonDraft
): number => {
  const ops = planDraft(snapshot, personId, draft);
  for (const op of ops) {
    if (isRecordOp(op)) {
      applyRecordOp(tx, personId, op);
    } else {
      applyPersonOp(tx, personId, op);
    }
  }
  return ops.length;
};

/**
 * Creates the person of a draft with names and vital events, all in one
 * transaction. Returns the new person's id.
 */
export const createFromDraft = (tx: Tx, draft: PersonDraft): string => {
  const personId = addPerson(tx, {
    isLiving: LIVING_FLAG[draft.living],
    isPrivate: draft.isPrivate,
    lineage: text(draft.lineage),
    names: effectiveNames(draft, null).map((entry, index) => ({
      ...nameFields(entry),
      isPrimary: index === 0,
      sortOrder: index,
    })),
    sex: draft.sex,
  });
  for (const type of VITAL_TYPES) {
    const vital = draft.vitals[type];
    if (!isVitalEmpty(vital)) {
      addVitalEvent(tx, personId, type, vital);
    }
  }
  for (const entry of draft.addedEvents) {
    addEvent(tx, { ...eventInput(entry), principalId: personId });
  }
  const target = { id: personId, kind: "person" } as const;
  for (const [index, entry] of newMediaOf(draft, new Set()).entries()) {
    linkMedia(tx, entry.mediaId, target, {
      caption: text(entry.caption),
      cropRect: draft.mediaCrops[entry.mediaId] ?? null,
      sortOrder: index,
    });
  }
  if (draft.portraitId) {
    updatePerson(tx, personId, { primaryMediaId: draft.portraitId });
  }
  for (const entry of draft.addedNotes) {
    if (entry.body.trim() !== "") {
      addNote(tx, target, entry.body.trim());
    }
  }
  return personId;
};

const comparable = (draft: PersonDraft): string =>
  JSON.stringify({
    ...draft,
    names: draft.names.map((entry) => ({ ...entry, ...nameFields(entry) })),
  });

/** Dirty check for a person that does not exist yet. */
export const differsFrom = (
  draft: PersonDraft,
  initial: PersonDraft
): boolean => comparable(draft) !== comparable(initial);

/**
 * Moves a name to the front and makes it the primary one. Call name and
 * nickname belong to the primary name, so they move along when the new
 * primary has none of its own. A call name that is none of its given names
 * stays where it is: whoever is Petra now is not called Peter.
 */
export const withPrimaryName = (
  names: readonly NameEntry[],
  key: string
): NameEntry[] => {
  const target = names.find((entry) => entry.key === key);
  if (!target) {
    return [...names];
  }
  const previous = names.find((entry) => entry.isPrimary && entry.key !== key);
  const fits =
    target.given.trim() === "" ||
    isCallNameConsistent({ ...target, callName: previous?.callName ?? "" });
  const moves = {
    callName:
      fits && target.callName.trim() === "" && previous?.callName.trim() !== "",
    nickname: target.nickname.trim() === "" && previous?.nickname.trim() !== "",
  };
  const promoted = {
    ...target,
    callName: moves.callName ? (previous?.callName ?? "") : target.callName,
    isPrimary: true,
    nickname: moves.nickname ? (previous?.nickname ?? "") : target.nickname,
  };
  const demote = (entry: NameEntry): NameEntry =>
    entry === previous
      ? {
          ...entry,
          callName: moves.callName ? "" : entry.callName,
          isPrimary: false,
          nickname: moves.nickname ? "" : entry.nickname,
        }
      : { ...entry, isPrimary: false };
  return [promoted, ...names.filter((entry) => entry.key !== key).map(demote)];
};

/** Swaps a further name with its neighbour; the primary stays in front. */
export const withMovedName = (
  names: readonly NameEntry[],
  key: string,
  direction: -1 | 1
): NameEntry[] => {
  const order = [...names];
  const from = order.findIndex((entry) => entry.key === key);
  const to = from + direction;
  const moved = order[from];
  const swapped = order[to];
  if (!(moved && swapped) || from < 1 || to < 1) {
    return order;
  }
  order[from] = swapped;
  order[to] = moved;
  return order;
};
