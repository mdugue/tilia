import { getColumns, getTableName } from "drizzle-orm";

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
  personAssociations,
  persons,
  placeNames,
  places,
  posterDesigns,
  repositories,
  researchNotes,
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
  personAssociations,
  places,
  placeNames,
  repositories,
  sources,
  citations,
  citationLinks,
  researchNotes,
  mediaItems,
  mediaLinks,
  posterDesigns,
] as const;

export type DomainTable = (typeof DOMAIN_TABLES)[number];

export interface TableInfo {
  table: DomainTable;
  name: string;
  /** SQL column names, in schema order. */
  columns: string[];
}

const columnNames = (table: DomainTable): string[] => {
  const columns: Record<string, { name: string }> = getColumns(table);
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
export const LINK_TABLES = [citationLinks, mediaLinks, researchNotes] as const;
