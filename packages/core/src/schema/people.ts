import { sql } from "drizzle-orm";
import {
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

import { baseColumns, extensionsColumn } from "./columns";

export const SEXES = ["M", "F", "X", "U"] as const;
export type Sex = (typeof SEXES)[number];

export const NAME_TYPES = [
  "birth",
  "maiden",
  "married",
  "professional",
  "call",
  "aka",
  "nobility",
  "religious",
  "immigrant",
  "variant",
  "changed",
  "other",
] as const;
export type NameType = (typeof NAME_TYPES)[number];

/**
 * The same name in another script or transcription (GEDCOM 7 `NAME.TRAN`,
 * 5.5.1 `ROMN` and `FONE`): "Kǒng Déyōng" for "孔德庸". Not a further name
 * of the person and no claim of its own, so it has no citations.
 */
export interface NameForm {
  /** BCP 47 tag such as `zh-Latn-pinyin`; `null` when the file named none. */
  language: string | null;
  prefix?: string | null;
  given?: string | null;
  nickname?: string | null;
  surnamePrefix?: string | null;
  surname?: string | null;
  suffix?: string | null;
  /** Family name before the given names, as in the name it renders. */
  surnameFirst?: boolean;
  /**
   * Where a 5.5.1 file had it: `romanized` (`ROMN`) or `phonetic` (`FONE`),
   * with the method its `TYPE` named (`pinyin`, `kana` …).
   */
  origin?: "romanized" | "phonetic";
  method?: string | null;
}

export const persons = sqliteTable(
  "persons",
  {
    ...baseColumns(),
    sex: text("sex", { enum: SEXES }).notNull().default("U"),
    /** `null` = unknown; drives privacy filtering on export. */
    isLiving: integer("is_living", { mode: "boolean" }),
    isPrivate: integer("is_private", { mode: "boolean" })
      .notNull()
      .default(false),
    /** Stable cross-system id (`_UID` / GEDCOM 7 `UID`). */
    uid: text("uid"),
    /** Record id in the file this person was imported from. */
    gedcomXref: text("gedcom_xref"),
    primaryMediaId: text("primary_media_id"),
    /**
     * Name of the line this person founds ("Linie Hamburg"); `null` for
     * everyone who founds none. Who belongs to a line follows from descent.
     */
    lineage: text("lineage"),
    extensions: extensionsColumn(),
  },
  (table) => [index("persons_deleted_idx").on(table.deletedAt)]
);

export const personNames = sqliteTable(
  "person_names",
  {
    ...baseColumns(),
    personId: text("person_id")
      .notNull()
      .references(() => persons.id),
    type: text("type", { enum: NAME_TYPES }).notNull().default("birth"),
    isPrimary: integer("is_primary", { mode: "boolean" })
      .notNull()
      .default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    /** Title / name prefix, e.g. `Dr.`, `Freiherr`. */
    prefix: text("prefix"),
    /** All given names in order, e.g. `Johann Georg Friedrich`. */
    given: text("given"),
    /** The given name actually used (German "Rufname"). */
    callName: text("call_name"),
    nickname: text("nickname"),
    /** Surname particle, e.g. `von`, `van der`. */
    surnamePrefix: text("surname_prefix"),
    surname: text("surname"),
    suffix: text("suffix"),
    /**
     * The family name comes first, as in Chinese, Japanese, Korean or
     * Hungarian names: "孔德庸", "Nagy Imre".
     */
    surnameFirst: integer("surname_first", { mode: "boolean" })
      .notNull()
      .default(false),
    /** The same name in other scripts or transcriptions. */
    forms: text("forms", { mode: "json" }).$type<NameForm[]>(),
    /** BCP 47 tag for foreign-language / historical spellings. */
    language: text("language"),
    /**
     * Whether the name is left out of what is passed on (GEDCOM export,
     * posters): `true` or `false` as chosen, `null` to follow the rule of
     * `isNameWithheld` (an earlier name of a living person whose gender
     * entry was changed is not passed on).
     */
    withhold: integer("withhold", { mode: "boolean" }),
    /** Free-text validity, as a canonical HistoricalDate string. */
    dateValue: text("date_value"),
    soundexSurname: text("soundex_surname"),
    cologneSurname: text("cologne_surname"),
    soundexGiven: text("soundex_given"),
    cologneGiven: text("cologne_given"),
    extensions: extensionsColumn(),
  },
  (table) => [
    index("person_names_person_idx").on(table.personId),
    index("person_names_surname_idx").on(table.surname),
    index("person_names_cologne_idx").on(table.cologneSurname),
    index("person_names_soundex_idx").on(table.soundexSurname),
  ]
);

export const FAMILY_TYPES = [
  "marriage",
  "civil_union",
  "unmarried",
  "unknown",
] as const;
export type FamilyType = (typeof FAMILY_TYPES)[number];

/** A union of up to two partners; exists independently of any children. */
export const families = sqliteTable(
  "families",
  {
    ...baseColumns(),
    type: text("type", { enum: FAMILY_TYPES }).notNull().default("unknown"),
    uid: text("uid"),
    gedcomXref: text("gedcom_xref"),
    extensions: extensionsColumn(),
  },
  (table) => [index("families_deleted_idx").on(table.deletedAt)]
);

export const familyPartners = sqliteTable(
  "family_partners",
  {
    ...baseColumns(),
    familyId: text("family_id")
      .notNull()
      .references(() => families.id),
    personId: text("person_id")
      .notNull()
      .references(() => persons.id),
    /** 1 or 2. Not a gender role; `family_children` refers to it. */
    slot: integer("slot").notNull(),
  },
  (table) => [
    index("family_partners_family_idx").on(table.familyId),
    index("family_partners_person_idx").on(table.personId),
  ]
);

export const PARENT_RELATIONS = [
  "biological",
  "adopted",
  "foster",
  "step",
  "guardian",
  "unknown",
] as const;
export type ParentRelation = (typeof PARENT_RELATIONS)[number];

export const familyChildren = sqliteTable(
  "family_children",
  {
    ...baseColumns(),
    familyId: text("family_id")
      .notNull()
      .references(() => families.id),
    childId: text("child_id")
      .notNull()
      .references(() => persons.id),
    sortOrder: integer("sort_order").notNull().default(0),
    /** Relation of the child to the partner in slot 1 / slot 2. */
    relationToPartner1: text("relation_to_partner1", { enum: PARENT_RELATIONS })
      .notNull()
      .default("biological"),
    relationToPartner2: text("relation_to_partner2", { enum: PARENT_RELATIONS })
      .notNull()
      .default("biological"),
    extensions: extensionsColumn(),
  },
  (table) => [
    index("family_children_family_idx").on(table.familyId),
    index("family_children_child_idx").on(table.childId),
    // Live rows only: a child taken out of a family can be put back.
    uniqueIndex("family_children_unique_idx")
      .on(table.familyId, table.childId)
      .where(sql`${table.deletedAt} IS NULL`),
  ]
);
