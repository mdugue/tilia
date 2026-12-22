import { targetKey } from "@urahn/core";
import type {
  Citation,
  MediaItem,
  Repository,
  Source,
  TreeSnapshot,
} from "@urahn/core";

import type { Years } from "../../components/year-band";
import { yearsOfDate, yearsOfEvent } from "../../lib/event-year";
import { byRank } from "../../lib/search";
import type { SearchResult } from "../../lib/search";
import { personIdsOf } from "./record-ref";

export interface SourceEntry {
  /** The source's id, so a register's search finds the entry. */
  id: string;
  source: Source;
  citationCount: number;
  /** Whom its citations speak of, each once, in page order. */
  personIds: readonly string[];
  /** The years its citations are from. */
  years: Years;
  /** Its first scan, which stands for it in the list. */
  scan: MediaItem | null;
}

/** What the register is divided by. */
export const SOURCE_GROUPINGS = ["repository", "type", "none"] as const;
export type SourceGrouping = (typeof SOURCE_GROUPINGS)[number];

/** What the sources of a group are sorted by. */
export const SOURCE_SORTS = ["title", "years", "citations"] as const;
export type SourceSort = (typeof SOURCE_SORTS)[number];

/** How the register is shown: divided by archive, by title, to begin with. */
export interface SourceView {
  grouping: SourceGrouping;
  sort: SourceSort;
}
export const DEFAULT_SOURCE_VIEW: SourceView = {
  grouping: "repository",
  sort: "title",
};

/** What a group's sources share; an archive of `null` is "no archive". */
export type SourceGroupHead =
  | { by: "repository"; repository: Repository | null }
  | { by: "type"; type: Source["type"] }
  | { by: "none" };

export interface SourceGroup {
  head: SourceGroupHead;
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

const collators = new Map<string, Intl.Collator>();

const collatorFor = (locale: string): Intl.Collator => {
  const known =
    collators.get(locale) ??
    new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
  collators.set(locale, known);
  return known;
};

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

const widen = (years: Years, more: Years): Years =>
  years && more
    ? {
        from: Math.min(years.from, more.from),
        to: Math.max(years.to, more.to),
      }
    : (years ?? more);

/**
 * The years a citation is from: when its entry was written down, else when
 * the events it proves took place.
 */
export const yearsOfCitation = (
  snapshot: TreeSnapshot,
  citation: Citation
): Years => {
  const own = yearsOfDate(citation.dateValue);
  if (own) {
    return own;
  }
  let years: Years = null;
  for (const link of snapshot.citationLinksByCitation.get(citation.id) ?? []) {
    if (link.targetKind === "event") {
      years = widen(years, yearsOfEvent(snapshot.events.get(link.targetId)));
    }
  }
  return years;
};

/** Whom a citation speaks of, each person once. */
export const personsOfCitation = (
  snapshot: TreeSnapshot,
  citation: Citation
): string[] => [
  ...new Set(
    (snapshot.citationLinksByCitation.get(citation.id) ?? []).flatMap((link) =>
      personIdsOf(snapshot, { id: link.targetId, kind: link.targetKind })
    )
  ),
];

/** What the citations of a source say together: who is in it, and when. */
export const reachOf = (
  snapshot: TreeSnapshot,
  citations: readonly Citation[]
): Pick<SourceEntry, "personIds" | "years"> => {
  const personIds = new Set<string>();
  let years: Years = null;
  for (const citation of citations) {
    years = widen(years, yearsOfCitation(snapshot, citation));
    for (const personId of personsOfCitation(snapshot, citation)) {
      personIds.add(personId);
    }
  }
  return { personIds: [...personIds], years };
};

const scanOf = (snapshot: TreeSnapshot, sourceId: string): MediaItem | null => {
  for (const link of snapshot.mediaLinksByTarget.get(
    targetKey("source", sourceId)
  ) ?? []) {
    const item = snapshot.media.get(link.mediaId);
    if (item?.thumbnailDataUrl) {
      return item;
    }
  }
  return null;
};

/** Every source with what the register shows and filters by. */
export const sourceEntries = (snapshot: TreeSnapshot): SourceEntry[] =>
  [...snapshot.sources.values()].map((source) => {
    const citations = citationsInPageOrder(snapshot, source.id);
    return {
      citationCount: citations.length,
      id: source.id,
      scan: scanOf(snapshot, source.id),
      source,
      ...reachOf(snapshot, citations),
    };
  });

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

/** Sources without any date or citation go last, whatever they are sorted by. */
const bySort = (
  sort: SourceSort
): ((a: SourceEntry, b: SourceEntry) => number) => {
  if (sort === "years") {
    const from = (entry: SourceEntry) =>
      entry.years?.from ?? Number.MAX_SAFE_INTEGER;
    const to = (entry: SourceEntry) =>
      entry.years?.to ?? Number.MAX_SAFE_INTEGER;
    return (a, b) => from(a) - from(b) || to(a) - to(b);
  }
  if (sort === "citations") {
    return (a, b) => b.citationCount - a.citationCount;
  }
  return () => 0;
};

const headOf = (
  snapshot: TreeSnapshot,
  source: Source,
  grouping: SourceGrouping
): { key: string; head: SourceGroupHead } => {
  if (grouping === "repository") {
    const repository = archiveOf(snapshot, source);
    return {
      head: { by: "repository", repository },
      key: repository?.id ?? "",
    };
  }
  if (grouping === "type") {
    return { head: { by: "type", type: source.type }, key: source.type };
  }
  return { head: { by: "none" }, key: "" };
};

/** The words a group is sorted by; `""` goes last. */
const headWords = (
  head: SourceGroupHead,
  typeLabel: (type: Source["type"]) => string
): string => {
  if (head.by === "repository") {
    return head.repository?.name ?? "";
  }
  return head.by === "type" ? typeLabel(head.type) : "";
};

interface GroupOptions {
  search?: SearchResult | null;
  locale?: string;
  view?: SourceView;
  /** The word for a kind of source, by which groups of kinds are sorted. */
  typeLabel?: (type: Source["type"]) => string;
}

/**
 * The given sources in groups, by the archive that holds them unless the
 * view says otherwise. Groups are in alphabetical order, "without archive"
 * last. Within a group, better hits of the search (`null`: nothing
 * searched) come first, then what the view sorts by, then the title.
 */
export const groupSources = (
  snapshot: TreeSnapshot,
  entries: readonly SourceEntry[],
  {
    search = null,
    locale = "de",
    view = DEFAULT_SOURCE_VIEW,
    typeLabel = (type) => type,
  }: GroupOptions = {}
): SourceGroup[] => {
  const collator = collatorFor(locale);
  const byHit = byRank(search);
  const order = bySort(view.sort);
  const groups = new Map<string, SourceGroup>();
  for (const entry of entries) {
    const { key, head } = headOf(snapshot, entry.source, view.grouping);
    const group = groups.get(key) ?? { head, sources: [] };
    group.sources.push(entry);
    groups.set(key, group);
  }
  return [...groups.values()]
    .map(({ head, sources }) => ({
      head,
      sources: sources.toSorted(
        (a, b) =>
          byHit(a.source, b.source) ||
          order(a, b) ||
          collator.compare(a.source.title, b.source.title)
      ),
    }))
    .toSorted((a, b) => {
      const left = headWords(a.head, typeLabel);
      const right = headWords(b.head, typeLabel);
      return left && right
        ? collator.compare(left, right)
        : Number(left === "") - Number(right === "");
    });
};

export type SourceListItem =
  | {
      kind: "group";
      key: string;
      head: SourceGroupHead;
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
      /** Its archive does. */
      archiveAtHead: boolean;
    };

const groupKey = (head: SourceGroupHead): string =>
  head.by === "repository"
    ? `group:${head.repository?.id ?? ""}`
    : `group:${head.by === "type" ? head.type : head.by}`;

/** Groups as one flat list (header, sources, header, …) for a windowed list. */
export const flattenGroups = (
  groups: readonly SourceGroup[]
): SourceListItem[] => {
  const items: SourceListItem[] = [];
  for (const { head, sources } of groups) {
    const sharedType = head.by === "repository" ? sharedTypeOf(sources) : null;
    if (head.by !== "none") {
      items.push({
        count: sources.length,
        head,
        key: groupKey(head),
        kind: "group",
        sharedType,
      });
    }
    for (const entry of sources) {
      items.push({
        archiveAtHead: head.by === "repository",
        entry,
        key: entry.source.id,
        kind: "source",
        typeAtHead: head.by === "type" || sharedType !== null,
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
