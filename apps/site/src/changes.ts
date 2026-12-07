/**
 * What changed in Urahn, for the page "Neu in Urahn". Two sources, one
 * shape: the versions come from `CHANGELOG.md`, which release-please writes
 * when a release pull request is merged; what the web app already has and
 * the desktop app gets with the next version comes from the commits on
 * `main` since the last version (`scripts/changes.ts` fetches them).
 */

/** The kinds of change a user notices, in the order the page shows them. */
export const CHANGE_KINDS = ["feat", "fix", "perf", "revert"] as const;
export type ChangeKind = (typeof CHANGE_KINDS)[number];

export interface Change {
  kind: ChangeKind;
  /** The pull request the change came in, when its number is known. */
  pr?: number;
  /** As release-please writes it into the changelog, in English. */
  text: string;
}

export interface Release {
  changes: readonly Change[];
  /** The day of the release, as `YYYY-MM-DD`. */
  date: string;
  version: string;
}

export interface News {
  releases: readonly Release[];
  /**
   * In the web app, not yet in a version of the desktop app. `undefined`
   * when it could not be found out, so the page leaves the block out
   * instead of saying that nothing is new.
   */
  unreleased?: readonly Change[];
  /** The version the unreleased changes follow. */
  version: string;
}

export const NO_NEWS: News = { releases: [], version: "" };

/** The heading of a section of the changelog, per kind of change. */
export type ChangelogSections = Readonly<Record<string, ChangeKind>>;

interface SectionConfig {
  hidden?: boolean;
  section: string;
  type: string;
}

const isChangeKind = (type: string): type is ChangeKind =>
  (CHANGE_KINDS as readonly string[]).includes(type);

/**
 * Which heading of the changelog stands for which kind, read from the
 * `changelog-sections` of `release-please-config.json`, so the two cannot
 * drift apart. Hidden sections and kinds a user does not notice are left out.
 */
export const changelogSections = (
  sections: readonly SectionConfig[]
): ChangelogSections =>
  Object.fromEntries(
    sections.flatMap((entry): [string, ChangeKind][] =>
      entry.hidden !== true && isChangeKind(entry.type)
        ? [[entry.section, entry.type]]
        : []
    )
  );

const VERSION_HEADING =
  /^##\s+\[?(?<version>\d+\.\d+\.\d+[^\]\s]*)\]?(?:\([^)]*\))?\s+\((?<date>\d{4}-\d{2}-\d{2})\)/u;
const SECTION_HEADING = /^###\s+(?<title>.+?)\s*$/u;
const ITEM = /^\*\s+(?<text>.+)$/u;
const SCOPE = /^\*\*[^*]+:\*\*\s*/u;
const LINK = /\[(?<label>[^\]]*)\]\([^)]*\)/gu;
const TRAILING_REFERENCE = /\s*\((?:#\d+|[0-9a-f]{7,40})\)\s*$/u;
const PULL_REQUEST = /\[#(?<number>\d+)\]/u;
const BREAKING = "**BREAKING CHANGE**";

/** A line of the changelog without its scope, links and references. */
const itemText = (line: string): string => {
  let text = line.replace(SCOPE, "").replaceAll(LINK, "$<label>");
  let shorter = text.replace(TRAILING_REFERENCE, "");
  while (shorter !== text) {
    text = shorter;
    shorter = text.replace(TRAILING_REFERENCE, "");
  }
  return text.trim();
};

const pullRequestOf = (line: string): number | undefined => {
  const number = PULL_REQUEST.exec(line)?.groups?.number;
  return number === undefined ? undefined : Number(number);
};

interface ChangelogState {
  kind?: ChangeKind;
  release?: { changes: Change[]; date: string; version: string };
  releases: Release[];
}

const readChangelogLine = (
  state: ChangelogState,
  line: string,
  sections: ChangelogSections
): void => {
  const version = VERSION_HEADING.exec(line)?.groups;
  if (version?.version !== undefined && version.date !== undefined) {
    state.release = {
      changes: [],
      date: version.date,
      version: version.version,
    };
    state.releases.push(state.release);
    state.kind = undefined;
    return;
  }
  const section = SECTION_HEADING.exec(line)?.groups?.title;
  if (section !== undefined) {
    state.kind = sections[section];
    return;
  }
  const item = ITEM.exec(line)?.groups?.text;
  if (
    item === undefined ||
    state.kind === undefined ||
    state.release === undefined ||
    item.startsWith(BREAKING)
  ) {
    return;
  }
  const pr = pullRequestOf(item);
  state.release.changes.push({
    kind: state.kind,
    ...(pr === undefined ? {} : { pr }),
    text: itemText(item),
  });
};

/** The versions in `CHANGELOG.md`, newest first as the file has them. */
export const parseChangelog = (
  markdown: string,
  sections: ChangelogSections
): Release[] => {
  const state: ChangelogState = { releases: [] };
  for (const line of markdown.split("\n")) {
    readChangelogLine(state, line.trim(), sections);
  }
  return state.releases;
};

const SUBJECT =
  /^(?<type>[a-z]+)(?:\([^)]*\))?(?<breaking>!)?:\s*(?<text>.+?)(?:\s+\(#(?<pr>\d+)\))?$/u;

/**
 * The changes in commit messages as they are on `main`: one squashed pull
 * request each, its title as the first line (Conventional Commits). Kinds a
 * user does not notice are left out, as in the changelog.
 */
export const parseCommits = (
  messages: readonly string[],
  sections: ChangelogSections
): Change[] => {
  const shown = new Set(Object.values(sections));
  return messages.flatMap((message): Change[] => {
    const subject = SUBJECT.exec(message.split("\n")[0]?.trim() ?? "")?.groups;
    const type = subject?.type ?? "";
    if (
      subject?.text === undefined ||
      !isChangeKind(type) ||
      !shown.has(type)
    ) {
      return [];
    }
    const pr = subject.pr === undefined ? undefined : Number(subject.pr);
    return [
      { kind: type, ...(pr === undefined ? {} : { pr }), text: subject.text },
    ];
  });
};

/** Changes grouped by kind, in the order of `CHANGE_KINDS`, empty groups left out. */
export const byKind = (
  changes: readonly Change[]
): { changes: Change[]; kind: ChangeKind }[] =>
  CHANGE_KINDS.map((kind) => ({
    changes: changes.filter((change) => change.kind === kind),
    kind,
  })).filter((group) => group.changes.length > 0);
