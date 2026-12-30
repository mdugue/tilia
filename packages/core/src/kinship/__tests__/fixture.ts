import { dateToColumns, parseDate } from "../../dates";
import type {
  EventType,
  FamilyType,
  ParentRelation,
  ParticipantRole,
  Sex,
  TargetKind,
} from "../../schema";
import { buildSnapshot } from "../../snapshot/build";
import type { TreeRows, TreeSnapshot } from "../../snapshot/types";

const base = (id: string) => ({
  createdAt: 0,
  deletedAt: null,
  id,
  updatedAt: 0,
});

const GREGORIAN_OFFSET = 32_045;

/** Gregorian calendar date -> Julian Day Number. */
export const jdn = (year: number, month = 1, day = 1): number => {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    GREGORIAN_OFFSET
  );
};

export interface DateRange {
  min: number;
  max: number;
}

/** A year-only date: the whole year as a range. */
export const inYear = (year: number): DateRange => ({
  max: jdn(year, 12, 31),
  min: jdn(year, 1, 1),
});

export interface EventInput {
  id?: string;
  type: EventType;
  personId?: string;
  familyId?: string;
  /** Exact JDN, a range, words, or nothing for an undated event. */
  date?: number | DateRange | string;
  role?: ParticipantRole;
  isNegated?: boolean;
  isPrimary?: boolean;
}

export interface PersonInput {
  given?: string;
  surname?: string;
  isLiving?: boolean | null;
}

export interface TreeBuilder {
  rows: TreeRows;
  person: (id: string, sex?: Sex, input?: PersonInput) => TreeBuilder;
  family: (id: string, partnerIds: string[], type?: FamilyType) => TreeBuilder;
  child: (
    familyId: string,
    childId: string,
    relation1?: ParentRelation,
    relation2?: ParentRelation
  ) => TreeBuilder;
  event: (input: EventInput) => TreeBuilder;
  /** Links a fresh citation to the target. */
  cite: (kind: TargetKind, targetId: string) => TreeBuilder;
  build: () => TreeSnapshot;
}

const emptyRows = (): TreeRows => ({
  citationLinks: [],
  citations: [],
  associations: [],
  eventParticipants: [],
  events: [],
  families: [],
  familyChildren: [],
  familyPartners: [],
  media: [],
  mediaLinks: [],
  meta: [],
  names: [],
  notes: [],
  persons: [],
  placeNames: [],
  places: [],
  repositories: [],
  sources: [],
});

const dateColumnsOf = (
  date: EventInput["date"]
): ReturnType<typeof dateToColumns> => {
  if (date === undefined || typeof date === "string") {
    return dateToColumns(parseDate(date ?? ""));
  }
  const { max, min } =
    typeof date === "number" ? { max: date, min: date } : date;
  return {
    dateSortMax: max,
    dateSortMin: min,
    dateValue: `jdn:${min}-${max}`,
  };
};

const addName = (rows: TreeRows, personId: string, input: PersonInput) => {
  const given = input.given ?? null;
  const surname = input.surname ?? null;
  rows.names.push({
    ...base(`name-${personId}`),
    callName: null,
    cologneGiven: given?.toLowerCase() ?? null,
    cologneSurname: surname?.toLowerCase() ?? null,
    dateValue: null,
    extensions: null,
    forms: null,
    withhold: null,
    given,
    isPrimary: true,
    language: null,
    nickname: null,
    personId,
    prefix: null,
    sortOrder: 0,
    soundexGiven: null,
    soundexSurname: null,
    suffix: null,
    surname,
    surnameFirst: false,
    surnamePrefix: null,
    type: "birth",
  });
};

const addEvent = (rows: TreeRows, input: EventInput) => {
  const id = input.id ?? `event-${rows.events.length + 1}`;
  rows.events.push({
    ...base(id),
    address: null,
    agency: null,
    cause: null,
    customLabel: null,
    ...dateColumnsOf(input.date),
    description: null,
    extensions: null,
    familyId: input.familyId ?? null,
    gedcomTag: null,
    isNegated: input.isNegated ?? false,
    isPrimary: input.isPrimary ?? false,
    placeId: null,
    sortOrder: rows.events.length,
    type: input.type,
    uid: null,
    value: null,
  });
  if (input.personId !== undefined) {
    rows.eventParticipants.push({
      ...base(`participant-${id}`),
      age: null,
      eventId: id,
      extensions: null,
      note: null,
      personId: input.personId,
      personPhrase: null,
      role: input.role ?? "principal",
      roleDetail: null,
      sortOrder: 0,
    });
  }
};

const addCitation = (rows: TreeRows, kind: TargetKind, targetId: string) => {
  if (rows.sources.length === 0) {
    rows.sources.push({
      ...base("source-1"),
      abbreviation: null,
      author: null,
      callNumber: null,
      extensions: null,
      gedcomXref: null,
      note: null,
      publication: null,
      repositoryId: null,
      text: null,
      title: "Kirchenbuch",
      type: "church_book",
      uid: null,
    });
  }
  const citationId = `citation-${rows.citations.length + 1}`;
  rows.citations.push({
    ...base(citationId),
    dateSortMax: null,
    dateSortMin: null,
    dateValue: null,
    extensions: null,
    note: null,
    page: null,
    quality: null,
    sourceId: "source-1",
    sourceKind: null,
    transcription: null,
    transcriptionStatus: "manual",
    url: null,
  });
  rows.citationLinks.push({
    ...base(`link-${citationId}`),
    citationId,
    extensions: null,
    informant: null,
    targetId,
    targetKind: kind,
  });
};

/** Small fluent builder for in-memory test trees. */
export const createTree = (): TreeBuilder => {
  const rows = emptyRows();
  const tree: TreeBuilder = {
    build: () => buildSnapshot(rows),
    child: (
      familyId,
      childId,
      relation1 = "biological",
      relation2 = relation1
    ) => {
      rows.familyChildren.push({
        ...base(`${familyId}>${childId}`),
        childId,
        extensions: null,
        familyId,
        relationToPartner1: relation1,
        relationToPartner2: relation2,
        sortOrder: rows.familyChildren.length,
      });
      return tree;
    },
    cite: (kind, targetId) => {
      addCitation(rows, kind, targetId);
      return tree;
    },
    event: (input) => {
      addEvent(rows, input);
      return tree;
    },
    family: (id, partnerIds, type = "marriage") => {
      rows.families.push({
        ...base(id),
        extensions: null,
        gedcomXref: null,
        type,
        uid: null,
      });
      for (const [index, personId] of partnerIds.entries()) {
        rows.familyPartners.push({
          ...base(`${id}#${index + 1}`),
          familyId: id,
          personId,
          slot: index + 1,
        });
      }
      return tree;
    },
    person: (id, sex = "U", input = {}) => {
      rows.persons.push({
        ...base(id),
        extensions: null,
        gedcomXref: null,
        isLiving: input.isLiving ?? null,
        isPrivate: false,
        lineage: null,
        primaryMediaId: null,
        sex,
        uid: null,
      });
      if (input.given !== undefined || input.surname !== undefined) {
        addName(rows, id, input);
      }
      return tree;
    },
    rows,
  };
  return tree;
};
