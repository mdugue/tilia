import { getTableColumns, getTableName } from "drizzle-orm";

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
  personNames,
  persons,
  placeNames,
  places,
  repositories,
  researchNotes,
  researchTasks,
  sources,
} from "../schema";

/** Every table that follows the base-column contract (id, timestamps). */
export const DOMAIN_TABLES = [
  persons,
  personNames,
  families,
  familyPartners,
  familyChildren,
  events,
  eventParticipants,
  places,
  placeNames,
  repositories,
  sources,
  citations,
  citationLinks,
  researchNotes,
  researchTasks,
  mediaItems,
  mediaLinks,
] as const;

export type DomainTable = (typeof DOMAIN_TABLES)[number];

export interface TableInfo {
  table: DomainTable;
  name: string;
  /** SQL column names, in schema order. */
  columns: string[];
}

const columnNames = (table: DomainTable): string[] => {
  const columns: Record<string, { name: string }> = getTableColumns(table);
  return Object.values(columns).map((column) => column.name);
};

const describe = (table: DomainTable): TableInfo => ({
  columns: columnNames(table),
  name: getTableName(table),
  table,
});

export const TABLE_INFO: ReadonlyMap<string, TableInfo> = new Map(
  DOMAIN_TABLES.map((table) => [getTableName(table), describe(table)])
);

export const tableInfo = (table: DomainTable): TableInfo => {
  const info = TABLE_INFO.get(getTableName(table));
  if (!info) {
    throw new Error(`Not a domain table: ${getTableName(table)}`);
  }
  return info;
};

/** Tables with polymorphic `target_kind` / `target_id` columns. */
export const LINK_TABLES = [
  citationLinks,
  mediaLinks,
  researchNotes,
  researchTasks,
] as const;
