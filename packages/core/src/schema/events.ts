import {
  index,
  integer,
  real,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

import { baseColumns, dateColumns, extensionsColumn } from "./columns";
import { families, persons } from "./people";

export const PLACE_TYPES = [
  "building",
  "district",
  "village",
  "municipality",
  "city",
  "parish",
  "county",
  "region",
  "state",
  "country",
  "other",
] as const;
export type PlaceType = (typeof PLACE_TYPES)[number];

export const places = sqliteTable(
  "places",
  {
    ...baseColumns(),
    parentId: text("parent_id"),
    name: text("name").notNull(),
    type: text("type", { enum: PLACE_TYPES }).notNull().default("other"),
    lat: real("lat"),
    lng: real("lng"),
    /** Id in the "Geschichtliches Ortsverzeichnis" (gov.genealogy.net). */
    govId: text("gov_id"),
    /** Stable cross-system id (`_UID` of a GEDCOM-L `_LOC` record). */
    uid: text("uid"),
    /** Id of the `_LOC` record this place was imported from. */
    gedcomXref: text("gedcom_xref"),
    extensions: extensionsColumn(),
  },
  (table) => [
    index("places_parent_idx").on(table.parentId),
    index("places_name_idx").on(table.name),
  ]
);

/** Historical or foreign-language names of a place, with validity range. */
export const placeNames = sqliteTable(
  "place_names",
  {
    ...baseColumns(),
    placeId: text("place_id")
      .notNull()
      .references(() => places.id),
    name: text("name").notNull(),
    language: text("language"),
    ...dateColumns(),
  },
  (table) => [index("place_names_place_idx").on(table.placeId)]
);

/** Built-in event and attribute types; anything else is `custom`. */
export const EVENT_TYPES = [
  "birth",
  "baptism",
  "confirmation",
  "first_communion",
  "bar_mitzvah",
  "bat_mitzvah",
  "circumcision",
  "naming",
  "blessing",
  "ordination",
  "marriage_banns",
  "engagement",
  "marriage",
  "partnership",
  "divorce",
  "annulment",
  "separation",
  "death",
  "burial",
  "cremation",
  "occupation",
  "residence",
  "religion",
  "education",
  "graduation",
  "retirement",
  "emigration",
  "immigration",
  "naturalization",
  "military",
  "census",
  "will",
  "probate",
  "adoption",
  "title",
  "nationality",
  "gender_change",
  "custom",
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const events = sqliteTable(
  "events",
  {
    ...baseColumns(),
    type: text("type", { enum: EVENT_TYPES }).notNull(),
    /** Label for `custom`; also the original tag for unmapped imports. */
    customLabel: text("custom_label"),
    /** Set for family events; partners are then the implicit principals. */
    familyId: text("family_id").references(() => families.id),
    ...dateColumns(),
    placeId: text("place_id").references(() => places.id),
    /** Attribute value: the occupation, the religion, the title, ... */
    value: text("value"),
    description: text("description"),
    cause: text("cause"),
    /** Responsible authority (GEDCOM AGNC), e.g. the registry office. */
    agency: text("agency"),
    address: text("address"),
    /** Original GEDCOM tag (CHR, MARC, GRAD, …) when imported. */
    gedcomTag: text("gedcom_tag"),
    /** GEDCOM 7 `NO`: the event is asserted NOT to have happened. */
    isNegated: integer("is_negated", { mode: "boolean" })
      .notNull()
      .default(false),
    uid: text("uid"),
    /** Preferred event when several of one type exist (e.g. two births). */
    isPrimary: integer("is_primary", { mode: "boolean" })
      .notNull()
      .default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    extensions: extensionsColumn(),
  },
  (table) => [
    index("events_family_idx").on(table.familyId),
    index("events_place_idx").on(table.placeId),
    index("events_type_idx").on(table.type),
    index("events_sort_idx").on(table.dateSortMin),
  ]
);

export const PARTICIPANT_ROLES = [
  "principal",
  "godparent",
  "witness",
  "officiant",
  "informant",
  "midwife",
  "friend",
  "neighbor",
  "other",
] as const;
export type ParticipantRole = (typeof PARTICIPANT_ROLES)[number];

export const eventParticipants = sqliteTable(
  "event_participants",
  {
    ...baseColumns(),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id),
    /** `null` for people known by name only (see `personPhrase`). */
    personId: text("person_id").references(() => persons.id),
    /** Name as written in the record, for witnesses without a person. */
    personPhrase: text("person_phrase"),
    /** Age as stated in the record, e.g. "32y" or "volljährig". */
    age: text("age"),
    role: text("role", { enum: PARTICIPANT_ROLES })
      .notNull()
      .default("principal"),
    /** Free text for `other`, or detail such as "Trauzeuge des Bräutigams". */
    roleDetail: text("role_detail"),
    note: text("note"),
    sortOrder: integer("sort_order").notNull().default(0),
    extensions: extensionsColumn(),
  },
  (table) => [
    index("event_participants_event_idx").on(table.eventId),
    index("event_participants_person_idx").on(table.personId),
  ]
);

/**
 * A tie between two persons outside the family: godparent, friend, foster
 * child, guardian (GEDCOM `INDI.ASSO`). Read as "`associateId` is the
 * `role` of `personId`"; `roleDetail` holds the words of the file or the
 * user ("Taufpate", "Pflegekind"), as for event participants.
 */
export const personAssociations = sqliteTable(
  "person_associations",
  {
    ...baseColumns(),
    personId: text("person_id")
      .notNull()
      .references(() => persons.id),
    associateId: text("associate_id")
      .notNull()
      .references(() => persons.id),
    role: text("role", { enum: PARTICIPANT_ROLES }).notNull().default("other"),
    roleDetail: text("role_detail"),
    sortOrder: integer("sort_order").notNull().default(0),
    extensions: extensionsColumn(),
  },
  (table) => [
    index("person_associations_person_idx").on(table.personId),
    index("person_associations_associate_idx").on(table.associateId),
  ]
);
