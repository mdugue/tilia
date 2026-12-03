import { describe, expect, test } from "bun:test";

import { LOCATION_TAG } from "../shared/places.ts";

/**
 * A GEDCOM 7 file declares every extension tag with an address below
 * urahn.app/gedcom/ext/. The site (`apps/site`, which has no access to this
 * package) answers there, so its list has to follow the exporter.
 */
const EXPORTER = new URL("../export/", import.meta.url);
const SITE_LIST = new URL(
  "../../../../../apps/site/src/gedcom.ts",
  import.meta.url
);
const TAG_LITERAL = /"(?<tag>_[A-Z]+)"/gu;
const DOCUMENTED_TAG = /^\s+tag: "(?<tag>_[A-Z]+)",$/gmu;
/** A tag of another program that is only kept where an import had it. */
const PASSED_ON = new Set(["_ROOT"]);

const tagsIn = (text: string, pattern: RegExp): string[] =>
  [...text.matchAll(pattern)].map((match) => match.groups?.tag ?? "");

const exporterTags = async (): Promise<string[]> => {
  const tags = new Set<string>([LOCATION_TAG]);
  const files = new Bun.Glob("*.ts").scan({ cwd: EXPORTER.pathname });
  for await (const file of files) {
    const text = await Bun.file(new URL(file, EXPORTER)).text();
    for (const tag of tagsIn(text, TAG_LITERAL)) {
      tags.add(tag);
    }
  }
  return [...tags].filter((tag) => !PASSED_ON.has(tag)).toSorted();
};

describe("GEDCOM extension tags", () => {
  test("every tag the exporter writes is explained on the site", async () => {
    const documented = tagsIn(await Bun.file(SITE_LIST).text(), DOCUMENTED_TAG);
    expect(documented.toSorted()).toEqual(await exporterTags());
  });
});
