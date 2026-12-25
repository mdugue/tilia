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
   * In the web app, not yet in a version of the desktop app, and the
   * version it follows. `undefined` when it could not be found out, so the
   * page leaves the block out instead of saying that nothing is new.
   */
  unreleased?: { changes: readonly Change[]; since: string };
}

export const NO_NEWS: News = { releases: [] };

/** The heading of a section of the changelog, per kind of change. */
export type ChangelogSections = Readonly<Record<string, ChangeKind>>;

export interface SectionConfig {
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
const TRAILING_REFERENCES = /(?:\s*\((?:#\d+|[0-9a-f]{7,40})\))+\s*$/u;
/** What release-please adds for an issue a commit closes. */
const CLOSES = /,\s*closes\s.*$/iu;
/** The pull request of a line: its own reference, not an issue it closes. */
const PULL_REQUEST = /\(\[#(?<number>\d+)\]\(/u;
const BREAKING = "**BREAKING CHANGE**";

/** A line of the changelog without its scope, links and references. */
const itemText = (line: string): string =>
  line
    .replace(SCOPE, "")
    .replace(CLOSES, "")
    .replaceAll(LINK, "$<label>")
    .replace(TRAILING_REFERENCES, "")
    .trim();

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
  /^(?<type>[a-z]+)(?:\((?<scope>[^)]*)\))?(?<breaking>!)?:\s*(?<text>.+?)(?:\s+\(#(?<pr>\d+)\))?$/u;
/** GitHub's own title for a revert: `Revert "feat: … (#12)" (#13)`. */
const REVERT = /^Revert "(?<reverted>.+)"(?:\s+\(#(?<pr>\d+)\))?$/u;

/**
 * Urahn Atelier has an address of its own and no part in Urahn's versions
 * (Atelier ADR 001), so its changes are no news of Urahn.
 */
const ATELIER = "atelier";

const withPullRequest = (
  kind: ChangeKind,
  text: string,
  pr: string | undefined
): Change => ({
  kind,
  ...(pr === undefined ? {} : { pr: Number(pr) }),
  text,
});

const commitChange = (subjectLine: string): Change | undefined => {
  const revert = REVERT.exec(subjectLine)?.groups;
  if (revert?.reverted !== undefined) {
    const reverted = SUBJECT.exec(revert.reverted)?.groups;
    return reverted?.scope === ATELIER
      ? undefined
      : withPullRequest("revert", reverted?.text ?? revert.reverted, revert.pr);
  }
  const subject = SUBJECT.exec(subjectLine)?.groups;
  const type = subject?.type ?? "";
  if (
    subject?.text === undefined ||
    subject.scope === ATELIER ||
    !isChangeKind(type)
  ) {
    return undefined;
  }
  return withPullRequest(type, subject.text, subject.pr);
};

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
    const change = commitChange(message.split("\n")[0]?.trim() ?? "");
    return change !== undefined && shown.has(change.kind) ? [change] : [];
  });
};

/** The changelog writes a change as a title would continue: lower case. */
export const sentence = (text: string): string =>
  text.charAt(0).toUpperCase() + text.slice(1);
