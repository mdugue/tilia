import { normalizeName } from "@urahn/core";
import type {
  Citation,
  Repository,
  Source,
  SourceType,
  TreeSnapshot,
} from "@urahn/core";

import { searchWords } from "../../lib/search";

export interface SourceEntry {
  source: Source;
  citationCount: number;
}

export interface SourceGroup {
  /** `null` collects the sources that are not held by any archive. */
  repository: Repository | null;
  sources: SourceEntry[];
}

export interface SourceFilter {
  query: string;
  type: SourceType | "all";
}

const collatorFor = (locale: string): Intl.Collator =>
  new Intl.Collator(locale, { numeric: true, sensitivity: "base" });

const searchTextOf = (source: Source): string =>
  normalizeName(
    [source.title, source.abbreviation, source.author, source.callNumber]
      .filter(Boolean)
      .join(" ")
  );

const matches = (source: Source, filter: SourceFilter, tokens: string[]) => {
  if (filter.type !== "all" && source.type !== filter.type) {
    return false;
  }
  if (tokens.length === 0) {
    return true;
  }
  const text = searchTextOf(source);
  return tokens.every((token) => text.includes(token));
};

/**
 * Sources grouped by the archive holding them, archives and titles in
 * alphabetical order, the "without archive" group last. Empty groups are
 * dropped.
 */
export const groupSources = (
  snapshot: TreeSnapshot,
  filter: SourceFilter,
  locale = "de"
): SourceGroup[] => {
  const collator = collatorFor(locale);
  const tokens = searchWords(filter.query);
  const byRepository = new Map<string | null, SourceEntry[]>();
  for (const source of snapshot.sources.values()) {
    if (matches(source, filter, tokens)) {
      const key =
        source.repositoryId && snapshot.repositories.has(source.repositoryId)
          ? source.repositoryId
          : null;
      const entries = byRepository.get(key) ?? [];
      entries.push({
        citationCount: snapshot.citationsBySource.get(source.id)?.length ?? 0,
        source,
      });
      byRepository.set(key, entries);
    }
  }
  const groups: SourceGroup[] = [];
  for (const [repositoryId, entries] of byRepository) {
    groups.push({
      repository: repositoryId
        ? (snapshot.repositories.get(repositoryId) ?? null)
        : null,
      sources: entries.toSorted((a, b) =>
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

const ELLIPSIS = "…";
const WHITESPACE = /\s+/gu;

/** One-line preview of a longer text, cut at a word where possible. */
export const excerpt = (
  text: string | null | undefined,
  max: number
): string => {
  const flat = (text ?? "").replaceAll(WHITESPACE, " ").trim();
  if (flat.length <= max) {
    return flat;
  }
  const cut = flat.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  const head = lastSpace > max / 2 ? cut.slice(0, lastSpace) : cut;
  return `${head}${ELLIPSIS}`;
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
