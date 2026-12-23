import { getColumns } from "drizzle-orm";

import {
  citationLinks,
  citations,
  eventParticipants,
  events,
  families,
  familyChildren,
  familyPartners,
  mediaItems,
  mediaLinks,
  personAssociations,
  personNames,
  persons,
  placeNames,
  places,
  posterDesigns,
  repositories,
  sources,
  TARGET_KINDS,
} from "../schema";
import type { ParticipantRole, TargetKind } from "../schema";
import type { PosterDesign } from "../snapshot/types";
import type { IdFilter } from "./search";
import { LINK_TABLES } from "./tables";
import type { DomainTable } from "./tables";

/**
 * Which record each row of the tree belongs to, said once per column
 * (D-153). Deleting, importing and the copy that is passed on all go by
 * this list, so a new table or column is entered here and nowhere else;
 * a test fails while one is missing.
 */

/** The table a polymorphic link (`target_kind`, `target_id`) points into. */
const TARGET_TABLES: Record<TargetKind, DomainTable> = {
  citation: citations,
  event: events,
  family: families,
  family_child: familyChildren,
  media: mediaItems,
  name: personNames,
  person: persons,
  place: places,
  repository: repositories,
  source: sources,
};

/** Rows of `table` that name a row of `of` in `column` go with that row. */
export interface Belonging {
  table: DomainTable;
  column: string;
  of: DomainTable;
  /** The table is one of links, and only those to a record of this kind. */
  kind?: TargetKind;
  /** Not the rows that have this value in that column: they stay. */
  except?: { column: string; value: string };
}

/** Rows of `table` that name a row of `of` in `column` stay without it. */
interface Mention {
  table: DomainTable;
  column: string;
  of: DomainTable;
  /**
   * What the column says once the row is gone: nothing, or what the gone
   * row itself says there (a village moves to the district of its parish).
   */
  becomes: "empty" | "inherits";
}

/** Notes, scans and citation links of a record of any kind. */
const linksTo = (): Belonging[] =>
  LINK_TABLES.flatMap((table) =>
    TARGET_KINDS.map((kind) => ({
      column: "targetId",
      kind,
      of: TARGET_TABLES[kind],
      table,
    }))
  );

const EVERYONE: PosterDesign["part"] = "everyone";

/** The role of whom an event is about, unlike a witness of it. */
export const PRINCIPAL: ParticipantRole = "principal";

/**
 * In an order in which one pass is enough: a table comes after those its
 * rows belong to. The participants come last, since they say which events
 * have no one left (`ownEventsOf`).
 */
export const BELONGINGS: readonly Belonging[] = [
  // Derivatives (playback copies) have no life without their original.
  { column: "derivedFromId", of: mediaItems, table: mediaItems },
  { column: "familyId", of: families, table: events },
  { column: "sourceId", of: sources, table: citations },
  { column: "personId", of: persons, table: personNames },
  { column: "familyId", of: families, table: familyPartners },
  { column: "personId", of: persons, table: familyPartners },
  { column: "familyId", of: families, table: familyChildren },
  { column: "childId", of: persons, table: familyChildren },
  { column: "personId", of: persons, table: personAssociations },
  { column: "associateId", of: persons, table: personAssociations },
  { column: "placeId", of: places, table: placeNames },
  // A poster around someone gone shows no one; one of everyone still does.
  {
    column: "personId",
    except: { column: "part", value: EVERYONE },
    of: persons,
    table: posterDesigns,
  },
  { column: "citationId", of: citations, table: citationLinks },
  { column: "mediaId", of: mediaItems, table: mediaLinks },
  ...linksTo(),
  { column: "eventId", of: events, table: eventParticipants },
  { column: "personId", of: persons, table: eventParticipants },
];

export const MENTIONS: readonly Mention[] = [
  { column: "parentId", of: places, table: places, becomes: "inherits" },
  { column: "placeId", of: places, table: events, becomes: "empty" },
  {
    column: "repositoryId",
    of: repositories,
    table: sources,
    becomes: "empty",
  },
  {
    column: "primaryMediaId",
    of: mediaItems,
    table: persons,
    becomes: "empty",
  },
];

/** The name of a column in SQL. */
export const sqlColumn = (table: DomainTable, column: string): string => {
  const columns: Record<string, { name: string }> = getColumns(table);
  const found = columns[column];
  if (!found) {
    throw new Error(`No column "${column}"`);
  }
  return found.name;
};

/**
 * The rows of a belonging whose owner is `owner`, as a condition in SQL
 * (`IN (…)`).
 */
export const belongingWhere = (
  { column, except, kind, table }: Belonging,
  owner: IdFilter
): IdFilter => {
  const conditions = [`${sqlColumn(table, column)} ${owner.sql}`];
  const params = [...owner.params];
  if (kind) {
    conditions.push(`${sqlColumn(table, "targetKind")} = ?`);
    params.push(kind);
  }
  if (except) {
    conditions.push(`${sqlColumn(table, except.column)} <> ?`);
    params.push(except.value);
  }
  return { params, sql: `(${conditions.join(" AND ")})` };
};

type Row = object & { id: string };

const read = (row: object, column: string): unknown => Reflect.get(row, column);

const goesWith = (
  row: Row,
  { column, except }: Belonging,
  gone: ReadonlySet<string>
): boolean => {
  const owner = read(row, column);
  return (
    typeof owner === "string" &&
    gone.has(owner) &&
    (!except || read(row, except.column) !== except.value)
  );
};

/**
 * The belongings, each column once: an id says by itself which table it is
 * of, so rows in memory need not be asked for the kind of record they link.
 */
const COLUMNS = BELONGINGS.filter(
  ({ column, table }, at) =>
    BELONGINGS.findIndex(
      (other) => other.table === table && other.column === column
    ) === at
);

/**
 * The events that are about nobody else: an event of a person goes with the
 * last one it is about, whoever was a witness. One of a couple belongs to
 * the family.
 */
const ownEventsOf = (
  rowsOf: (table: DomainTable) => readonly Row[],
  gone: ReadonlySet<string>
): string[] => {
  const isGone = (row: Row): boolean => gone.has(String(read(row, "personId")));
  const principals = rowsOf(eventParticipants).filter(
    (row) => read(row, "role") === PRINCIPAL
  );
  const about = new Set(
    principals.filter(isGone).map((row) => read(row, "eventId"))
  );
  if (about.size === 0) {
    return [];
  }
  const others = new Set(
    principals
      .filter((row) => about.has(read(row, "eventId")) && !isGone(row))
      .map((row) => read(row, "eventId"))
  );
  return rowsOf(events)
    .filter(
      (row) =>
        about.has(row.id) && !others.has(row.id) && !read(row, "familyId")
    )
    .map((row) => row.id);
};

/**
 * The ids of every row that goes with the rows `ids`, those included. Ids
 * are unique across tables. The same as `removeRecord` of the database
 * (`SqlTx`), for rows in memory: a draft, a file being read.
 */
export const allThatGoes = (
  rowsOf: (table: DomainTable) => readonly Row[],
  ids: Iterable<string>
): Set<string> => {
  const gone = new Set(ids);
  if (gone.size === 0) {
    return gone;
  }
  for (const id of ownEventsOf(rowsOf, gone)) {
    gone.add(id);
  }
  for (const belonging of COLUMNS) {
    for (const row of rowsOf(belonging.table)) {
      if (goesWith(row, belonging, gone)) {
        gone.add(row.id);
      }
    }
  }
  return gone;
};
