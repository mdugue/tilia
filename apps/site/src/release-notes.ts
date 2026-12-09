/**
 * The notes of a release in the releases repository and in `latest.json`,
 * written from the story of its version. They leave this repository, so
 * they hold no link to it, no commit and no number of a pull request.
 */
import type { Change } from "./changes";
import type { SiteText } from "./content/types";
import { AREA_NAMES, byArea, untold } from "./stories";
import type { Story, StoryLine, StoryLocale } from "./stories";

/** The changelog writes a change as a title would continue: lower case. */
const sentence = (text: string): string =>
  text.charAt(0).toUpperCase() + text.slice(1);

const lineItem = (line: StoryLine, locale: StoryLocale): string =>
  `- **${AREA_NAMES[line.area][locale]}:** ${line.text[locale]}`;

const changeItem = (change: Change): string => `- ${sentence(change.text)}`;

const block = (heading: string, items: readonly string[]): string[] =>
  items.length === 0 ? [] : [`### ${heading}`, "", ...items, ""];

/** Markdown for a release: the gist, the highlights, the rest by part of Urahn. */
export const releaseNotes = (
  story: Story,
  changes: readonly Change[],
  text: SiteText,
  locale: StoryLocale
): string => {
  const rest = untold(changes, story);
  const restOf = (kind: Change["kind"]): string[] =>
    rest.filter((change) => change.kind === kind).map(changeItem);
  const moreHeading =
    story.highlights.length > 0 ? text.news.more : text.news.kinds.feat;
  return [
    `**${story.headline[locale]}**`,
    "",
    ...story.highlights.flatMap((highlight) => [
      `### ${highlight.title[locale]}`,
      "",
      highlight.text[locale],
      "",
    ]),
    ...block(moreHeading, [
      ...byArea(story.more).map((line) => lineItem(line, locale)),
      ...restOf("feat"),
    ]),
    ...block(text.news.kinds.fix, [
      ...byArea(story.fixed).map((line) => lineItem(line, locale)),
      ...restOf("fix"),
    ]),
    ...block(text.news.kinds.perf, restOf("perf")),
    ...block(text.news.kinds.revert, restOf("revert")),
  ]
    .join("\n")
    .trimEnd();
};
