import type { Citation, Repository, Source, TreeSnapshot } from "@urahn/core";

import { byRank } from "../../lib/search";
import type { SearchResult } from "../../lib/search";

export interface SourceEntry {
  /** The source's id, so a register's search finds the entry. */
  id: string;
  source: Source;
  citationCount: number;
}

export interface SourceGroup {
  /** `null` collects the sources that are not held by any archive. */
  repository: Repository | null;
  sources: SourceEntry[];
}

/** The archive that holds a source, or `null` when none does. */
export const archiveOf = (
  snapshot: TreeSnapshot,
  source: Source
): Repository | null =>
  source.repositoryId
    ? (snapshot.repositories.get(source.repositoryId) ?? null)
    : null;

/** Every source with what the register shows and filters by. */
export const sourceEntries = (snapshot: TreeSnapshot): SourceEntry[] =>
  [...snapshot.sources.values()].map((source) => ({
    citationCount: snapshot.citationsBySource.get(source.id)?.length ?? 0,
    id: source.id,
    source,
  }));

const collatorFor = (locale: string): Intl.Collator =>
  new Intl.Collator(locale, { numeric: true, sensitivity: "base" });

/**
 * The given sources grouped by the archive holding them, archives and
 * titles in alphabetical order, the "without archive" group last. Within an
 * archive, better hits of the search (`null`: nothing searched) come first.
 */
export const groupSources = (
  snapshot: TreeSnapshot,
  entries: readonly SourceEntry[],
  search: SearchResult | null,
  locale = "de"
): SourceGroup[] => {
  const collator = collatorFor(locale);
  const byHit = byRank(search);
  const byRepository = new Map<Repository | null, SourceEntry[]>();
  for (const entry of entries) {
    const key = archiveOf(snapshot, entry.source);
    const group = byRepository.get(key) ?? [];
    group.push(entry);
    byRepository.set(key, group);
  }
  const groups: SourceGroup[] = [];
  for (const [repository, grouped] of byRepository) {
    groups.push({
      repository,
      sources: grouped.toSorted(
        (a, b) =>
          byHit(a.source, b.source) ||
          collator.compare(a.source.title, b.source.title)
      ),
    });
  }
  return groups.toSorted((a, b) => {
    if (!(a.repository && b.repository)) {
      return Number(a.repository === null) - Number(b.repository === null);
    }
    return collator.compare(a.repository.name, b.repository.name);
  });
};

export type SourceListItem =
  | {
      kind: "group";
      key: string;
      repository: Repository | null;
      count: number;
      /** The kind every source of the group is, said once at its head. */
      sharedType: Source["type"] | null;
    }
  | {
      kind: "source";
      key: string;
      entry: SourceEntry;
      /** Its kind stands at the head of its group, not on the row. */
      typeAtHead: boolean;
    };

const sharedTypeOf = (
  sources: readonly SourceEntry[]
): Source["type"] | null => {
  const [first, ...rest] = sources;
  if (!first || rest.length === 0) {
    return null;
  }
  const { type } = first.source;
  return rest.every((entry) => entry.source.type === type) ? type : null;
};

/** Groups as one flat list (header, sources, header, …) for a windowed list. */
export const flattenGroups = (
  groups: readonly SourceGroup[]
): SourceListItem[] => {
  const items: SourceListItem[] = [];
  for (const group of groups) {
    const sharedType = sharedTypeOf(group.sources);
    items.push({
      count: group.sources.length,
      key: `group:${group.repository?.id ?? ""}`,
      kind: "group",
      repository: group.repository,
      sharedType,
    });
    for (const entry of group.sources) {
      items.push({
        entry,
        key: entry.source.id,
        kind: "source",
        typeAtHead: sharedType !== null,
      });
    }
  }
  return items;
};

/** The source ids of a grouped list, in the order the register shows them. */
export const sourceOrder = (items: readonly SourceListItem[]): string[] =>
  items.flatMap((item) =>
    item.kind === "source" ? [item.entry.source.id] : []
  );

/** Citations of a source in page order ("S. 9" before "S. 10"). */
export const citationsInPageOrder = (
  snapshot: TreeSnapshot,
  sourceId: string,
  locale = "de"
): Citation[] => {
  const collator = collatorFor(locale);
  return (snapshot.citationsBySource.get(sourceId) ?? []).toSorted((a, b) => {
    if (!(a.page && b.page)) {
      return (
        Number(!a.page) - Number(!b.page) ||
        (a.dateSortMin ?? Number.MAX_SAFE_INTEGER) -
          (b.dateSortMin ?? Number.MAX_SAFE_INTEGER)
      );
    }
    return collator.compare(a.page, b.page);
  });
};

export interface RepositoryEntry {
  repository: Repository;
  sourceCount: number;
}

export const listRepositories = (
  snapshot: TreeSnapshot,
  locale = "de"
): RepositoryEntry[] => {
  const collator = collatorFor(locale);
  return [...snapshot.repositories.values()]
    .map((repository) => ({
      repository,
      sourceCount: snapshot.sourcesByRepository.get(repository.id)?.length ?? 0,
    }))
    .toSorted((a, b) => collator.compare(a.repository.name, b.repository.name));
};
