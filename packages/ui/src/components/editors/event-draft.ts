import { UNION_END_TYPES } from "@urahn/core";
import type { EventType, ParticipantRole } from "@urahn/core";

export type CompanionRole = Exclude<ParticipantRole, "principal">;

export interface NewPlaceDraft {
  name: string;
  parentId: string | null;
}

/** The events of a couple, edited with the family (ADR 014). */
export const UNION_TYPES: readonly EventType[] = [
  "engagement",
  "marriage_banns",
  "marriage",
  "partnership",
  "separation",
  "divorce",
  "annulment",
];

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
    types: UNION_TYPES,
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
      "gender_change",
      "will",
      "probate",
    ],
  },
];

/** Types offered for an event of a union rather than of one person. */
export const FAMILY_EVENT_TYPES: readonly EventType[] = [
  ...UNION_TYPES,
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
export const hasValueField = (draft: {
  type: EventType;
  value: string;
}): boolean => VALUE_TYPES.has(draft.type) || draft.value !== "";

const CAUSE_TYPES = new Set<EventType>(["death", ...UNION_END_TYPES]);

export const hasCauseField = (draft: {
  type: EventType;
  cause: string;
}): boolean => CAUSE_TYPES.has(draft.type) || draft.cause !== "";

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
  "informant",
  "officiant",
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
  annulment: ["witness", "other"],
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
export const defaultRoleFor = (type: EventType): CompanionRole =>
  companionRolesFor(type)[0] ?? "witness";
