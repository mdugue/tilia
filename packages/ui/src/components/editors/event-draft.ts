import {
  addEvent,
  addParticipant,
  addPlace,
  eventParticipants,
  fromCanonical,
  principalEvent,
  updateEvent,
  uuidv7,
} from "@urahn/core";
import type {
  EventParticipant,
  EventType,
  HistoricalDate,
  ParticipantInput,
  ParticipantRole,
  TreeSnapshot,
  Tx,
} from "@urahn/core";

export type CompanionRole = Exclude<ParticipantRole, "principal">;

export const COMPANION_ROLES: readonly CompanionRole[] = [
  "godparent",
  "witness",
  "officiant",
  "informant",
  "midwife",
  "friend",
  "neighbor",
  "other",
];

/** Someone who attends an event without being its subject. */
export interface ParticipantDraft {
  key: string;
  /** The stored row, `null` for a participant added in this session. */
  rowId: string | null;
  personId: string | null;
  /** Name as written in the record, for people who are not in the tree. */
  personPhrase: string;
  role: CompanionRole;
  roleDetail: string;
}

export interface NewPlaceDraft {
  name: string;
  parentId: string | null;
}

export interface EventDraft {
  type: EventType;
  customLabel: string;
  date: HistoricalDate | null;
  placeId: string | null;
  /** A place to create together with the event; wins over `placeId`. */
  newPlace: NewPlaceDraft | null;
  value: string;
  description: string;
  cause: string;
  familyId: string | null;
  principalId: string | null;
  participants: ParticipantDraft[];
}

export interface EventDefaults {
  principalId?: string;
  familyId?: string;
  type?: EventType;
}

export const EVENT_TYPE_GROUPS: readonly {
  id: "life" | "rites" | "union" | "facts" | "records";
  types: readonly EventType[];
}[] = [
  {
    id: "life",
    types: ["birth", "death", "burial", "cremation"],
  },
  {
    // Rites of passage across traditions; anything else is a custom event.
    id: "rites",
    types: [
      "baptism",
      "naming",
      "circumcision",
      "blessing",
      "first_communion",
      "confirmation",
      "bar_mitzvah",
      "bat_mitzvah",
      "ordination",
    ],
  },
  {
    id: "union",
    types: ["engagement", "marriage_banns", "marriage", "divorce"],
  },
  {
    id: "facts",
    types: [
      "occupation",
      "residence",
      "religion",
      "education",
      "graduation",
      "retirement",
      "title",
      "nationality",
      "military",
    ],
  },
  {
    id: "records",
    types: [
      "emigration",
      "immigration",
      "naturalization",
      "census",
      "adoption",
      "will",
      "probate",
    ],
  },
];

/** Types offered for an event of a union rather than of one person. */
export const FAMILY_EVENT_TYPES: readonly EventType[] = [
  "engagement",
  "marriage_banns",
  "marriage",
  "divorce",
  "residence",
  "census",
  "custom",
];

const VALUE_TYPES = new Set<EventType>([
  "occupation",
  "residence",
  "religion",
  "education",
  "title",
  "nationality",
  "military",
  "census",
  "custom",
]);

/** The types whose value has a label of its own ("Beruf" instead of "Wert"). */
export const VALUE_LABELS: ReadonlySet<string> = new Set<EventType>([
  "education",
  "military",
  "nationality",
  "occupation",
  "religion",
  "residence",
  "title",
]);

/** Whether the type is an attribute that carries a value ("Schmied"). */
export const hasValueField = (
  draft: Pick<EventDraft, "type" | "value">
): boolean => VALUE_TYPES.has(draft.type) || draft.value !== "";

const CAUSE_TYPES = new Set<EventType>(["death", "divorce"]);

export const hasCauseField = (
  draft: Pick<EventDraft, "type" | "cause">
): boolean => CAUSE_TYPES.has(draft.type) || draft.cause !== "";

const GODPARENT_TYPES = new Set<EventType>([
  "birth",
  "baptism",
  "confirmation",
]);
const INFORMANT_TYPES = new Set<EventType>(["death", "burial", "cremation"]);

const BIRTH_ROLES: readonly CompanionRole[] = [
  "midwife",
  "witness",
  "informant",
  "other",
];
const RITE_ROLES: readonly CompanionRole[] = [
  "godparent",
  "witness",
  "officiant",
  "midwife",
  "other",
];
const LATER_RITE_ROLES: readonly CompanionRole[] = [
  "godparent",
  "officiant",
  "witness",
  "other",
];
const WEDDING_ROLES: readonly CompanionRole[] = [
  "witness",
  "officiant",
  "other",
];
const DEATH_ROLES: readonly CompanionRole[] = ["informant", "witness", "other"];
const BURIAL_ROLES: readonly CompanionRole[] = [
  "officiant",
  "informant",
  "witness",
  "other",
];
const OTHER_ROLES: readonly CompanionRole[] = [
  "witness",
  "informant",
  "friend",
  "neighbor",
  "other",
];

const ROLES_BY_TYPE: Partial<Record<EventType, readonly CompanionRole[]>> = {
  baptism: RITE_ROLES,
  bar_mitzvah: LATER_RITE_ROLES,
  bat_mitzvah: LATER_RITE_ROLES,
  birth: BIRTH_ROLES,
  blessing: RITE_ROLES,
  burial: BURIAL_ROLES,
  circumcision: RITE_ROLES,
  confirmation: LATER_RITE_ROLES,
  cremation: BURIAL_ROLES,
  death: DEATH_ROLES,
  divorce: ["witness", "other"],
  engagement: WEDDING_ROLES,
  first_communion: LATER_RITE_ROLES,
  marriage: WEDDING_ROLES,
  marriage_banns: WEDDING_ROLES,
  naming: RITE_ROLES,
  ordination: ["officiant", "witness", "other"],
};

/**
 * The roles someone can have at this kind of event, the likeliest first:
 * a midwife at a birth, not at a wedding.
 */
export const companionRolesFor = (type: EventType): readonly CompanionRole[] =>
  ROLES_BY_TYPE[type] ?? OTHER_ROLES;

/** The role a further participant most likely has at this kind of event. */
export const defaultRoleFor = (type: EventType): CompanionRole => {
  if (GODPARENT_TYPES.has(type)) {
    return "godparent";
  }
  return INFORMANT_TYPES.has(type) ? "informant" : "witness";
};

export const newParticipant = (
  input: Pick<ParticipantDraft, "personId" | "personPhrase" | "role">
): ParticipantDraft => ({
  ...input,
  key: uuidv7(),
  roleDetail: "",
  rowId: null,
});

export const draftFromDefaults = (defaults: EventDefaults): EventDraft => ({
  cause: "",
  customLabel: "",
  date: null,
  description: "",
  familyId: defaults.familyId ?? null,
  newPlace: null,
  participants: [],
  placeId: null,
  principalId: defaults.familyId ? null : (defaults.principalId ?? null),
  type: defaults.type ?? (defaults.familyId ? "marriage" : "birth"),
  value: "",
});

const isCompanion = (
  participant: EventParticipant
): participant is EventParticipant & { role: CompanionRole } =>
  participant.role !== "principal";

export const draftFromEvent = (
  snapshot: TreeSnapshot,
  eventId: string
): EventDraft | null => {
  const event = snapshot.events.get(eventId);
  if (!event) {
    return null;
  }
  const rows = snapshot.participantsByEvent.get(eventId) ?? [];
  return {
    cause: event.cause ?? "",
    customLabel: event.customLabel ?? "",
    date: event.dateValue ? fromCanonical(event.dateValue) : null,
    description: event.description ?? "",
    familyId: event.familyId,
    newPlace: null,
    participants: rows.filter(isCompanion).map((row) => ({
      key: row.id,
      personId: row.personId,
      personPhrase: row.personPhrase ?? "",
      role: row.role,
      roleDetail: row.roleDetail ?? "",
      rowId: row.id,
    })),
    placeId: event.placeId,
    principalId: rows.find((row) => row.role === "principal")?.personId ?? null,
    type: event.type,
    value: event.value ?? "",
  };
};

/** A new event needs a subject; a custom one needs its label. */
export const canSaveEvent = (draft: EventDraft, isNew: boolean): boolean => {
  const hasSubject = Boolean(draft.familyId ?? draft.principalId);
  const hasLabel = draft.type !== "custom" || draft.customLabel.trim() !== "";
  return hasLabel && (hasSubject || !isNew);
};

const text = (value: string): string | null => value.trim() || null;

const toInput = (draft: ParticipantDraft): ParticipantInput => ({
  personId: draft.personId,
  personPhrase: draft.personId ? null : text(draft.personPhrase),
  role: draft.role,
  roleDetail: text(draft.roleDetail),
});

const isUsable = (draft: ParticipantDraft): boolean =>
  Boolean(draft.personId) || draft.personPhrase.trim() !== "";

export interface ParticipantDiff {
  added: ParticipantDraft[];
  changed: ParticipantDraft[];
  removedIds: string[];
}

/** What to write so the stored companions match the edited list. */
export const diffParticipants = (
  existing: readonly EventParticipant[],
  drafts: readonly ParticipantDraft[]
): ParticipantDiff => {
  const usable = drafts.filter(isUsable);
  const stored = new Map(
    existing.filter(isCompanion).map((row) => [row.id, row])
  );
  const kept = new Set<string>();
  const added: ParticipantDraft[] = [];
  const changed: ParticipantDraft[] = [];
  for (const draft of usable) {
    const row = draft.rowId ? stored.get(draft.rowId) : undefined;
    if (!row) {
      added.push(draft);
      continue;
    }
    kept.add(row.id);
    const next = toInput(draft);
    const same =
      row.personId === next.personId &&
      (row.personPhrase ?? null) === next.personPhrase &&
      row.role === next.role &&
      (row.roleDetail ?? null) === next.roleDetail;
    if (!same) {
      changed.push(draft);
    }
  }
  return {
    added,
    changed,
    removedIds: [...stored.keys()].filter((id) => !kept.has(id)),
  };
};

const VITAL_TYPES = new Set<EventType>(["birth", "death"]);

/** The first birth / death of a person becomes the preferred one. */
const isFirstVital = (snapshot: TreeSnapshot, draft: EventDraft): boolean =>
  draft.principalId !== null &&
  VITAL_TYPES.has(draft.type) &&
  !principalEvent(snapshot, draft.principalId, [draft.type]);

const syncParticipants = (
  tx: Tx,
  snapshot: TreeSnapshot,
  eventId: string,
  drafts: readonly ParticipantDraft[]
): void => {
  const existing = snapshot.participantsByEvent.get(eventId) ?? [];
  const diff = diffParticipants(existing, drafts);
  for (const rowId of diff.removedIds) {
    tx.remove(eventParticipants, rowId);
  }
  for (const draft of diff.changed) {
    if (draft.rowId) {
      tx.update(eventParticipants, draft.rowId, toInput(draft));
    }
  }
  const nextOrder = Math.max(
    existing.length,
    ...existing.map((row) => row.sortOrder + 1)
  );
  for (const [index, draft] of diff.added.entries()) {
    addParticipant(tx, eventId, toInput(draft), nextOrder + index);
  }
};

/**
 * Writes the whole editor state — event, a quick-created place and the
 * participant changes — into one transaction. Returns the event id.
 */
export const saveEvent = (
  tx: Tx,
  snapshot: TreeSnapshot,
  draft: EventDraft,
  eventId?: string
): string => {
  const placeName = draft.newPlace?.name.trim();
  const placeId = placeName
    ? addPlace(tx, { name: placeName, parentId: draft.newPlace?.parentId })
    : draft.placeId;
  const fields = {
    cause: text(draft.cause),
    customLabel: draft.type === "custom" ? text(draft.customLabel) : null,
    date: draft.date,
    description: text(draft.description),
    placeId,
    type: draft.type,
    value: text(draft.value),
  };
  if (eventId) {
    updateEvent(tx, eventId, fields);
    syncParticipants(tx, snapshot, eventId, draft.participants);
    return eventId;
  }
  return addEvent(tx, {
    ...fields,
    familyId: draft.familyId,
    isPrimary: isFirstVital(snapshot, draft),
    participants: draft.participants.filter(isUsable).map(toInput),
    principalId: draft.familyId ? undefined : (draft.principalId ?? undefined),
  });
};
