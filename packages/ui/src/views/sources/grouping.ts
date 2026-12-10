import type {
  Citation,
  Repository,
  Source,
  SourceType,
  TreeSnapshot,
} from "@urahn/core";

import { byRank } from "../../lib/search";
import type { SearchResult } from "../../lib/search";

export interface SourceEntry {
  source: Source;
  citationCount: number;
  /** Name of the archive that holds it, `null` without one. */
  repository: string | null;
}

export interface SourceGroup {
  /** `null` collects the sources that are not held by any archive. */
  repository: Repository | null;
  sources: SourceEntry[];
}

export interface SourceFilter {
  type: SourceType | "all";
  /** What the full-text search found; `null` when nothing is searched. */
  search: SearchResult | null;
  /** The sources the register's filters let through; all when left out. */
  only?: ReadonlySet<string>;
}

const archiveOf = (snapshot: TreeSnapshot, source: Source): Repository | null =>
  source.repositoryId
    ? (snapshot.repositories.get(source.repositoryId) ?? null)
    : null;

/** Every source with what the register shows and filters by. */
export const sourceEntries = (snapshot: TreeSnapshot): SourceEntry[] =>
  [...snapshot.sources.values()].map((source) => ({
    citationCount: snapshot.citationsBySource.get(source.id)?.length ?? 0,
    repository: archiveOf(snapshot, source)?.name ?? null,
    source,
  }));

const collatorFor = (locale: string): Intl.Collator =>
  new Intl.Collator(locale, { numeric: true, sensitivity: "base" });

/**
 * Sources grouped by the archive holding them, archives and titles in
 * alphabetical order, the "without archive" group last. Empty groups are
 * dropped. Within an archive, better hits of a search come first.
 */
export const groupSources = (
  snapshot: TreeSnapshot,
  filter: SourceFilter,
  locale = "de"
): SourceGroup[] => {
  const collator = collatorFor(locale);
  const { search, type, only } = filter;
  const byHit = byRank(search);
  const byRepository = new Map<string | null, SourceEntry[]>();
  for (const entry of sourceEntries(snapshot)) {
    const { source } = entry;
    const ofType = type === "all" || source.type === type;
    const kept = !only || only.has(source.id);
    if (ofType && kept && (!search || search.finds.has(source.id))) {
      const key = archiveOf(snapshot, source)?.id ?? null;
      const entries = byRepository.get(key) ?? [];
      entries.push(entry);
      byRepository.set(key, entries);
    }
  }
  const groups: SourceGroup[] = [];
  for (const [repositoryId, entries] of byRepository) {
    groups.push({
      repository: repositoryId
        ? (snapshot.repositories.get(repositoryId) ?? null)
        : null,
      sources: entries.toSorted(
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
  | { kind: "group"; key: string; repository: Repository | null; count: number }
  | { kind: "source"; key: string; entry: SourceEntry };

/** Groups as one flat list (header, sources, header, …) for a windowed list. */
export const flattenGroups = (
  groups: readonly SourceGroup[]
): SourceListItem[] => {
  const items: SourceListItem[] = [];
  for (const group of groups) {
    items.push({
      count: group.sources.length,
      key: `group:${group.repository?.id ?? ""}`,
      kind: "group",
      repository: group.repository,
    });
    for (const entry of group.sources) {
      items.push({ entry, key: entry.source.id, kind: "source" });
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
