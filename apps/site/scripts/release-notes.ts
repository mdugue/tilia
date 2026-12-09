/**
 * Prints the notes of a release, in English, from the story of its version:
 * `bun apps/site/scripts/release-notes.ts 0.3.0`. Prints nothing when the
 * version has no story; the release workflow then keeps the changelog's
 * own notes.
 */
import { parseChangelog } from "../src/changes";
import { STORIES } from "../src/content/stories";
import { releaseNotes } from "../src/release-notes";
import { TEXTS } from "../src/site";
import { storyOf } from "../src/stories";
import { readChangelog, readSections } from "./changes";

const version = (process.argv[2] ?? "").replace(/^v/u, "");
const story = storyOf(STORIES, version);
if (story !== undefined) {
  const [changelog, sections] = await Promise.all([
    readChangelog(),
    readSections(),
  ]);
  const release = parseChangelog(changelog, sections).find(
    (entry) => entry.version === version
  );
  process.stdout.write(
    `${releaseNotes(story, release?.changes ?? [], TEXTS.en, "en")}\n`
  );
}
