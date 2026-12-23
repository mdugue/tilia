/**
 * The notes of a release in the releases repository and in `latest.json`,
 * written from the story of its version (or its changelog, without one).
 * They leave this repository, so they hold no link to it, no commit and no
 * number of a pull request.
 */
import { sentence } from "./changes";
import type { Change } from "./changes";
import type { SiteText } from "./content/types";
import type { SiteLocale } from "./site-locales";
import { AREA_NAMES, groupHeading, storySections } from "./stories";
import type { Story, StoryLine } from "./stories";

const changeItem = (change: Change): string => `- ${sentence(change.text)}`;

/** Markdown for a release: the gist, the highlights, the rest by kind. */
export const releaseNotes = (
  story: Story | undefined,
  changes: readonly Change[],
  text: SiteText,
  locale: SiteLocale
): string => {
  const sections = storySections(story, changes);
  const lineItem = (line: StoryLine): string =>
    `- **${AREA_NAMES[line.area][locale]}:** ${line.text[locale]}`;
  return [
    ...(story === undefined ? [] : [`**${story.headline[locale]}**`, ""]),
    ...sections.highlights.flatMap((highlight) => [
      `### ${highlight.title[locale]}`,
      "",
      highlight.text[locale],
      "",
    ]),
    ...sections.groups.flatMap((group) => [
      `### ${groupHeading(group, sections, text.news)}`,
      "",
      ...group.lines.map(lineItem),
      ...group.changes.map(changeItem),
      "",
    ]),
  ]
    .join("\n")
    .trimEnd();
};
