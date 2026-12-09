/**
 * Prints the notes of a release, in English, from the story of its version
 * and its section of `CHANGELOG.md`: `bun apps/site/scripts/release-notes.ts
 * 0.3.0`. Prints nothing for a version the changelog does not have; the
 * release workflow then keeps release-please's own notes.
 */
import { en } from "../src/content/en";
import { STORIES } from "../src/content/stories";
import { releaseNotes } from "../src/release-notes";
import { storyOf } from "../src/stories";
import { readReleases } from "./changes";

const version = (process.argv[2] ?? "").replace(/^v/u, "");
const releases = await readReleases();
const release = releases.find((entry) => entry.version === version);
if (release !== undefined) {
  process.stdout.write(
    `${releaseNotes(storyOf(STORIES, version), release.changes, en, "en")}\n`
  );
}
