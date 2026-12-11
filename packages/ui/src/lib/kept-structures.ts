/**
 * What an import kept as written but does not show, in groups a person
 * can read: the report names the group, and for the open groups the tags.
 */
export type KeptGroup =
  | "submitter"
  | "ordinances"
  | "contact"
  | "languages"
  | "programs"
  | "other";

export interface KeptSummary {
  group: KeptGroup;
  count: number;
  /** The tags of a group whose words cannot say what it holds. */
  tags: string[];
}

const GROUP_OF_TAG: Readonly<Record<string, KeptGroup>> = {
  ADDR: "contact",
  ADR1: "contact",
  ADR2: "contact",
  ADR3: "contact",
  BAPL: "ordinances",
  CITY: "contact",
  CONL: "ordinances",
  CTRY: "contact",
  EMAIL: "contact",
  ENDL: "ordinances",
  FAX: "contact",
  INIL: "ordinances",
  LANG: "languages",
  PHON: "contact",
  PHRASE: "languages",
  POST: "contact",
  SLGC: "ordinances",
  SLGS: "ordinances",
  STAE: "contact",
  SUBM: "submitter",
  SUBN: "submitter",
  TRAN: "languages",
  WWW: "contact",
};

const GROUP_ORDER: readonly KeptGroup[] = [
  "programs",
  "submitter",
  "contact",
  "languages",
  "ordinances",
  "other",
];

const LISTS_TAGS: ReadonlySet<KeptGroup> = new Set(["programs", "other"]);

const groupOf = (tag: string): KeptGroup =>
  tag.startsWith("_") ? "programs" : (GROUP_OF_TAG[tag] ?? "other");

export interface KeptOverview {
  groups: KeptSummary[];
  total: number;
}

/** Groups the counts by tag (`preservedTags`, `keptDetails`) in words. */
export const summarizeKept = (
  preservedTags: Readonly<Record<string, number>>
): KeptOverview => {
  const groups = new Map<KeptGroup, KeptSummary>();
  for (const [tag, count] of Object.entries(preservedTags)) {
    const group = groupOf(tag);
    const summary = groups.get(group) ?? { count: 0, group, tags: [] };
    summary.count += count;
    if (LISTS_TAGS.has(group)) {
      summary.tags.push(tag);
    }
    groups.set(group, summary);
  }
  const ordered = GROUP_ORDER.flatMap((group) => {
    const summary = groups.get(group);
    return summary ? [{ ...summary, tags: summary.tags.toSorted() }] : [];
  });
  const total = ordered.reduce((sum, summary) => sum + summary.count, 0);
  return { groups: ordered, total };
};
