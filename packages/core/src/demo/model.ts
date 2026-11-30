import type { Sex } from "../schema";

/*
 * The light, platform-free view of a demo tree that the source and media
 * generators work on. Both the hand-authored showcase and the procedural
 * mass describe their persons, unions and register entries this way.
 */

export type Culture = "de" | "us" | "br";

export interface PersonInfo {
  id: string;
  sex: Sex;
  /** All given names, "" when none are recorded. */
  given: string;
  surname: string;
  /** Display name. */
  label: string;
  /** Julian Day Number of the (approximate) birth. */
  birth: number | null;
  death: number | null;
  living: boolean;
  /** Place key of the settlement whose registers cover this person. */
  home: string;
  culture: Culture;
  /** Hand-authored showcase person. */
  showcase: boolean;
  occupation?: string;
}

export interface FamilyInfo {
  id: string;
  partnerIds: string[];
  childIds: string[];
  marriage: number | null;
  marriageEventId: string | null;
  /** Settlement place key. */
  home: string;
}

export type VitalKind = "birth" | "marriage" | "death" | "census" | "passage";

/** One entry a register would hold: the events it is evidence for. */
export interface VitalRecord {
  kind: VitalKind;
  /** Day of the entry. */
  jdn: number;
  /** Settlement place key of the parish or registry office. */
  home: string;
  culture: Culture;
  eventIds: string[];
  /** Subject first (child, deceased or groom), then bride. */
  personIds: string[];
  fatherId?: string;
  motherId?: string;
  /** Other participants named in the entry, e.g. godparents. */
  witnesses?: string[];
}

export interface DemoCatalog {
  persons: Map<string, PersonInfo>;
  families: FamilyInfo[];
  records: VitalRecord[];
  /** Death and burial event ids by person, for gravestones. */
  deathEvents: Map<string, string[]>;
}

export const createCatalog = (): DemoCatalog => ({
  deathEvents: new Map(),
  families: [],
  persons: new Map(),
  records: [],
});
