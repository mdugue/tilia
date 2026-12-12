import { describe, expect, test } from "bun:test";

import { FIVE_ONLY_TAGS, SEVEN_ONLY_TAGS } from "../shared/extensions.ts";
import { LOCATION_TAG } from "../shared/places.ts";

/**
 * A GEDCOM 7 file declares every extension tag with an address below
 * urahn.app/gedcom/ext/. The site (`apps/site`, which has no access to this
 * package) answers there, so its lists have to follow the exporter.
 */
const EXPORTER = new URL("../export/", import.meta.url);
const EVENT_TAGS = new URL("../shared/events.ts", import.meta.url);
/** The stand in the header of a file written in full (D-115). */
const STAND_TAGS = new URL("../../tree-merge/base.ts", import.meta.url);
const SITE_LIST = new URL(
  "../../../../../apps/site/src/gedcom.ts",
  import.meta.url
);
const TAG_LITERAL = /"(?<tag>_[A-Z]+)"/gu;
/** The tag an event type is written with: the value of a table entry. */
const WRITTEN_EVENT_TAG = /^\s+\w+: "(?<tag>_[A-Z]+)",$/gmu;
const DOCUMENTED_TAG = /^\s+tag: "(?<tag>_[A-Z]+)",$/gmu;

const tagsIn = (text: string, pattern: RegExp): string[] =>
  [...text.matchAll(pattern)].map((match) => match.groups?.tag ?? "");

const exporterTags = async (): Promise<string[]> => {
  const tags = new Set<string>([
    LOCATION_TAG,
    ...tagsIn(await Bun.file(EVENT_TAGS).text(), WRITTEN_EVENT_TAG),
    ...tagsIn(await Bun.file(STAND_TAGS).text(), TAG_LITERAL),
  ]);
  const files = new Bun.Glob("*.ts").scan({ cwd: EXPORTER.pathname });
  for await (const file of files) {
    const text = await Bun.file(new URL(file, EXPORTER)).text();
    for (const tag of tagsIn(text, TAG_LITERAL)) {
      tags.add(tag);
    }
  }
  return [...tags].toSorted();
};

/** The tags of one of the site's lists of carried-over tags. */
const siteList = (text: string, name: string): string[] => {
  const start = text.indexOf(`export const ${name} = [`);
  return tagsIn(text.slice(start, text.indexOf("]", start)), TAG_LITERAL);
};

const underscored = (tags: readonly string[]): string[] =>
  tags.map((tag) => `_${tag}`).toSorted();

describe("GEDCOM extension tags", () => {
  test("every tag the exporter writes is explained on the site", async () => {
    const documented = tagsIn(await Bun.file(SITE_LIST).text(), DOCUMENTED_TAG);
    expect(documented.toSorted()).toEqual(await exporterTags());
  });

  test("the site lists the tags carried over from the other version", async () => {
    const site = await Bun.file(SITE_LIST).text();
    expect(siteList(site, "CARRIED_TO_SEVEN")).toEqual(
      underscored(FIVE_ONLY_TAGS)
    );
    expect(siteList(site, "CARRIED_TO_FIVE")).toEqual(
      underscored([...SEVEN_ONLY_TAGS, "CREA"])
    );
  });
});
