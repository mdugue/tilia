/**
 * Reads what the page "Neu in Urahn" shows: the versions from `CHANGELOG.md`
 * and, on the hosting, the changes on `main` since the last version from
 * GitHub. The site is built anew on every push to `main`, so the block of
 * what the web app already has stays current without a step by hand.
 */
import path from "node:path";

import {
  changelogSections,
  parseChangelog,
  parseCommits,
} from "../src/changes";
import type {
  Change,
  ChangelogSections,
  News,
  SectionConfig,
} from "../src/changes";
import { SOURCE_REPOSITORY } from "../src/links";

const REPOSITORY_ROOT = path.join(import.meta.dir, "../../..");
const FETCH_TIMEOUT_MS = 10_000;

const readJson = async (file: string): Promise<unknown> =>
  await Bun.file(path.join(REPOSITORY_ROOT, file)).json();

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isSectionConfig = (value: unknown): value is SectionConfig =>
  isRecord(value) &&
  typeof value.section === "string" &&
  typeof value.type === "string";

/** The `changelog-sections` of the root package of `release-please-config.json`. */
export const readSections = async (): Promise<ChangelogSections> => {
  const config = await readJson("release-please-config.json");
  const packages = isRecord(config) ? config.packages : undefined;
  const root = isRecord(packages) ? packages["."] : undefined;
  const sections = isRecord(root) ? root["changelog-sections"] : undefined;
  return changelogSections(
    Array.isArray(sections) ? sections.filter(isSectionConfig) : []
  );
};

const readVersion = async (): Promise<string> => {
  const manifest = await readJson(".release-please-manifest.json");
  const version = isRecord(manifest) ? manifest["."] : undefined;
  return typeof version === "string" ? version : "";
};

const readChangelog = async (): Promise<string> => {
  const file = Bun.file(path.join(REPOSITORY_ROOT, "CHANGELOG.md"));
  return (await file.exists()) ? await file.text() : "";
};

/** The messages of the commits in an answer of GitHub's compare API. */
const commitMessages = (answer: unknown): string[] => {
  const commits = isRecord(answer) ? answer.commits : undefined;
  if (!Array.isArray(commits)) {
    return [];
  }
  return commits.flatMap((entry: unknown) => {
    const commit = isRecord(entry) ? entry.commit : undefined;
    const message = isRecord(commit) ? commit.message : undefined;
    return typeof message === "string" ? [message] : [];
  });
};

/**
 * The commits from the tag of `version` to the commit being built, newest
 * first. Only on the hosting (`VERCEL`) or when asked for
 * (`SITE_UNRELEASED=1`), so tests and local builds stay offline.
 * `undefined` when GitHub does not answer: the page then leaves the block
 * out rather than claim that nothing is new.
 */
const fetchUnreleased = async (
  version: string,
  sections: ChangelogSections
): Promise<Change[] | undefined> => {
  const wanted =
    process.env.VERCEL !== undefined || process.env.SITE_UNRELEASED === "1";
  if (!wanted || version === "") {
    return undefined;
  }
  const head = process.env.VERCEL_GIT_COMMIT_SHA ?? "main";
  const token = process.env.GITHUB_TOKEN;
  try {
    const response = await fetch(
      `https://api.github.com/repos/${SOURCE_REPOSITORY}/compare/v${version}...${head}`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          ...(token === undefined ? {} : { Authorization: `Bearer ${token}` }),
        },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      }
    );
    if (!response.ok) {
      console.warn(
        `What came after ${version} could not be read: GitHub answered ${response.status}.`
      );
      return undefined;
    }
    const answer: unknown = await response.json();
    const messages = commitMessages(answer).toReversed();
    return parseCommits(messages, sections);
  } catch (error) {
    console.warn(`What came after ${version} could not be read.`, error);
    return undefined;
  }
};

export const loadNews = async (): Promise<News> => {
  const [sections, version] = await Promise.all([
    readSections(),
    readVersion(),
  ]);
  const [changelog, unreleased] = await Promise.all([
    readChangelog(),
    fetchUnreleased(version, sections),
  ]);
  return {
    releases: parseChangelog(changelog, sections),
    ...(unreleased === undefined
      ? {}
      : { unreleased: { changes: unreleased, since: version } }),
  };
};
