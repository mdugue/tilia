import { fromCanonical, yearOf } from "../../dates";
import { SANITY_SEVERITIES } from "../../sanity";
import { birthOf, deathOf, displayName } from "../../snapshot";
import type { TreeSnapshot } from "../../snapshot";
import { DEMO_PROJECT_NAME } from "../demo";
import { placeLabelOf } from "../large/places";
import { SHOWCASE } from "../large/showcase";
import type {
  ShowcaseCase,
  ShowcaseIndex,
  ShowcaseTopic,
} from "../large/showcase";
import {
  LARGE_DEMO_DEFAULT_PERSONS,
  LARGE_DEMO_DEFAULT_SEED,
  LARGE_DEMO_PROJECT_NAME,
} from "../large/tree";
import { VILLAGES } from "../large/villages";

/*
 * Renders `docs/DEMO_FAMILIES.md` from the showcase registry and the
 * generated trees, so that the documentation cannot drift from the data.
 * The output is already in the formatter's canonical Markdown form.
 */

export interface DemoDocsInput {
  small: TreeSnapshot;
  large: TreeSnapshot;
  showcase: ShowcaseIndex;
}

const TOPIC_TITLES: Record<ShowcaseTopic, string> = {
  births: "Births, multiples and child mortality",
  collapse: "Home person and pedigree collapse",
  couples: "Same-sex couples and sex X / U",
  dates: "Dates and calendars",
  migration: "Migration and unusual fates",
  names: "Names",
  parentage: "Adoption, foster care, guardianship, unclear parentage",
  patchwork: "Patchwork families and serial marriages",
  problems: "Deliberate plausibility problems",
  roles: "Roles in events",
};

const MEDIA_LABELS: readonly (readonly [string, string])[] = [
  ["portrait-", "Portraits (profile pictures)"],
  ["wedding-", "Wedding photos"],
  ["family-", "Family group photos with face regions"],
  ["place-", "Pictures of places (church, village, house, town)"],
  ["gravestone-", "Gravestones"],
  ["register-card-", "Register index cards (PNG raster)"],
  ["register-transcript-", "Typed transcripts (PDF)"],
  ["register-", "Church-book facsimiles"],
  ["certificate-", "Civil-register certificates"],
  ["passenger-list-", "Passenger-list pages"],
  ["letter-", "Letters"],
];

const KIBIBYTE = 1024;

const yearText = (dateValue: string | null | undefined): string => {
  const year = dateValue ? yearOf(fromCanonical(dateValue)) : null;
  return year === null ? "?" : String(year);
};

const lifespanOf = (snapshot: TreeSnapshot, personId: string): string => {
  const birth = birthOf(snapshot, personId)?.dateValue;
  const death = deathOf(snapshot, personId)?.dateValue;
  const isLiving = snapshot.persons.get(personId)?.isLiving === true;
  if (!birth && !death) {
    return "no dates";
  }
  if (isLiving) {
    return `born ${yearText(birth)}`;
  }
  return `${yearText(birth)}–${death ? yearText(death) : "?"}`;
};

const need = (map: ReadonlyMap<string, string>, key: string): string => {
  const id = map.get(key);
  if (id === undefined) {
    throw new Error(`Showcase documentation refers to unknown key "${key}"`);
  }
  return id;
};

const personCell = (input: DemoDocsInput, key: string): string => {
  const id = need(input.showcase.persons, key);
  const name = displayName(input.large, id) || "(no name)";
  return `\`${id}\` ${name} (${lifespanOf(input.large, id)})`;
};

const cell = (text: string): string => text.replaceAll("|", "\\|");

const expectedOf = (input: DemoDocsInput, entry: ShowcaseCase): string => {
  const parts: string[] = entry.expected ? [entry.expected] : [];
  const name = (key: string): string =>
    displayName(input.large, need(input.showcase.persons, key), "short");
  for (const kin of entry.kinship ?? []) {
    const more = kin.all ? ` (alle Linien: ${kin.all.join(", ")})` : "";
    parts.push(`${name(kin.from)} → ${name(kin.to)}: ${kin.term}${more}`);
  }
  for (const finding of entry.sanity ?? []) {
    parts.push(`\`${finding.code}\``);
  }
  return parts.join("<br>") || "–";
};

const caseRow = (input: DemoDocsInput, entry: ShowcaseCase): string => {
  const persons = entry.persons.map((key) => personCell(input, key));
  if (entry.family) {
    persons.push(`Family \`${need(input.showcase.families, entry.family)}\``);
  }
  const cells = [
    `**${entry.title}**`,
    persons.join("<br>"),
    entry.demonstrates,
    entry.lookAt,
    expectedOf(input, entry),
  ];
  return `| ${cells.map(cell).join(" | ")} |`;
};

const CASE_HEADER = [
  "| Case | Persons and families (ID, name, lifespan) | Demonstrates | Where to look | Expected result |",
  "| --- | --- | --- | --- | --- |",
];

const showcaseSection = (input: DemoDocsInput): string[] => {
  const lines: string[] = [];
  for (const module of SHOWCASE) {
    lines.push(`### ${TOPIC_TITLES[module.topic]}`, "", ...CASE_HEADER);
    for (const entry of module.cases) {
      lines.push(caseRow(input, entry));
    }
    lines.push("");
  }
  return lines;
};

const problemSection = (input: DemoDocsInput): string[] => {
  const lines = [
    "| Sanity code | Severity | Persons (in the order the checker reports them) | Case |",
    "| --- | --- | --- | --- |",
  ];
  for (const module of SHOWCASE) {
    for (const entry of module.cases) {
      for (const finding of entry.sanity ?? []) {
        const persons = finding.persons
          .map((key) => personCell(input, key))
          .join("<br>");
        lines.push(
          `| \`${finding.code}\` | ${SANITY_SEVERITIES[finding.code]} | ${cell(persons)} | ${entry.title} |`
        );
      }
    }
  }
  return lines;
};

const mediaLines = (snapshot: TreeSnapshot): string[] => {
  const counts = new Map<string, number>();
  let bytes = 0;
  for (const item of snapshot.media.values()) {
    const label =
      MEDIA_LABELS.find(([prefix]) =>
        item.originalName?.startsWith(prefix)
      )?.[1] ?? "Other";
    counts.set(label, (counts.get(label) ?? 0) + 1);
    bytes += item.byteSize;
  }
  const lines = MEDIA_LABELS.filter(([, label]) => counts.has(label)).map(
    ([, label]) => `- ${label}: ${counts.get(label)}`
  );
  const size = Math.round(bytes / KIBIBYTE);
  return [
    ...lines,
    `- Total: ${snapshot.media.size} media items, ${size} KiB of files`,
  ];
};

const count = (
  snapshot: TreeSnapshot,
  predicate: (person: {
    isLiving: boolean | null;
    isPrivate: boolean;
  }) => boolean
): number => [...snapshot.persons.values()].filter(predicate).length;

const sizeLines = (snapshot: TreeSnapshot): string[] => [
  `- Persons: ${snapshot.persons.size} (${count(snapshot, (person) => person.isLiving === true)} living, ${count(snapshot, (person) => person.isPrivate)} private)`,
  `- Families: ${snapshot.families.size}`,
  `- Events: ${snapshot.events.size}`,
  `- Places: ${snapshot.places.size}`,
  `- Repositories: ${snapshot.repositories.size}, sources: ${snapshot.sources.size}, citations: ${snapshot.citations.size}`,
  `- Research notes: ${snapshot.notes.size}`,
];

const villageLines = (): string[] =>
  VILLAGES.map((village) => {
    const origin =
      village.surnames.length > 0
        ? `founder clans ${village.surnames.slice(0, 5).join(", ")}`
        : "settled by emigrants";
    const moves = village.destination
      ? `; emigration to ${placeLabelOf(village.destination)}`
      : "";
    return `- **${placeLabelOf(village.key)}** (${village.confession}, ${placeLabelOf(village.church)}; town: ${placeLabelOf(village.city)}): ${origin}${moves}`;
  });

const INTRO = [
  "# Demo families",
  "",
  "<!-- Generated by packages/core/scripts/write-demo-docs.ts. Do not edit by hand. -->",
  "",
  "Urahn ships two demo projects. Both are generated in code (`packages/core/src/demo`), deterministically: the same seed gives the same rows **including all ids**, so the ids in this document are stable. This file is generated from the same registry of showcase cases the generator uses; a test fails when it is out of date.",
  "",
  "Regenerate it with:",
  "",
  "```sh",
  "bun packages/core/scripts/write-demo-docs.ts",
  "```",
  "",
  "## How to load a demo",
  "",
  "- In the app: the welcome offers both demo projects as one-click examples (the large one beside the small one), and the desktop menu has “Beispielfamilie laden”.",
  "- In code: `createDemoTree(store, options)` and `createLargeDemoTree(store, options)` from `@urahn/core`. Pass a `MediaStoreAdapter` as `options.files` to get the generated media; without it only the tree is created. `options.onProgress` reports 0..1 for a progress bar.",
  "- `createLargeDemoTree` also takes `persons` (default " +
    `${LARGE_DEMO_DEFAULT_PERSONS}) and \`seed\` (default ${LARGE_DEMO_DEFAULT_SEED}). The showcase persons keep their ids for every seed and size; the ids of the procedural mass depend on the seed.`,
  "",
  "### Portrait pictures",
  "",
  "The media counts in this document are those of the generators alone, where every portrait is a generated drawing. The app replaces most of them by real pictures: it passes a `PortraitProvider` as `options.portraits`, a list of picture descriptions (sex, age group child / adult / senior, span of years) and a `load` function for the bytes. `@urahn/core` only decides who gets which picture, seeded like everything else, and stores the files through `options.files` like any imported image; the files themselves belong to the app.",
  "",
  "- The pictures are in `packages/ui/src/demo-portraits/images`: about 90 square JPEG crops (256 px, 1 MB in total). Photographs from Unsplash for today's persons, anonymous studio portraits of the Rijksmuseum and photographs of the State Library of New South Wales for 1855 to 1960, daguerreotypes, paintings and miniatures of The Metropolitan Museum of Art before that. All are CC0 or in the public domain; `packages/ui/src/demo-portraits/CREDITS.md` lists source, author and licence of every file, and the description of each media item names them too.",
  "- A picture fits a person when sex, age group and the year of the portrait match. In the small demo and for the showcase persons of the large demo the fitting picture that was used least is taken, so the faces differ as long as the pool lasts. The procedural mass draws at random and less often the further back a person lived: before 1840 only a quarter of the planned portraits exist (as a painting), before 1880 six in ten.",
  "- Persons for whom no picture fits (sex X or U, most children before the 1860s, some old people before 1840) keep the generated drawing, and so does everyone when a picture cannot be loaded.",
  "",
];

const smallSection = (input: DemoDocsInput): string[] => [
  `## 1. ${DEMO_PROJECT_NAME}`,
  "",
  "The small demo: eleven generations of the fictional Lindner / Brandt family from Lindenthal in Saxony, down to the home person Sabine Wolf and her children. It is small enough to read completely and is used by most tests. It contains two marriages of one person, a cousin marriage, godparents and witnesses, an adoption next to biological parents, a same-sex civil union, uncertain dates, a place hierarchy with historical names and sources with transcriptions. Sabine's father's family came from Breslau and fled to Dresden in 1945, so both sides of her pedigree are filled; her mother's second marriage gives her a stepfather and a half-brother; friends, a neighbour and a godmother stand in the „Umfeld“; a field-post letter tells of a death at Verdun.",
  "",
  ...sizeLines(input.small),
  "",
  "Media (only with a media store):",
  "",
  ...mediaLines(input.small),
  "",
];

const largeIntro = (input: DemoDocsInput): string[] => [
  `## 2. ${LARGE_DEMO_PROJECT_NAME}`,
  "",
  "The large demo: about twelve generations from the 1650s to today. A procedural mass of village clans (plausible names by era, child mortality, baptisms days after birth, burials days after death, confirmations, occupations, military service, emigration, censuses) is combined with the hand-authored showcase cases below. The showcase persons are woven into the mass: many of them are born into procedural families, and their descendants marry into the mass, so kinship paths cross the cases.",
  "",
  ...sizeLines(input.large),
  "",
  "### Places and clans",
  "",
  "Places form a hierarchy building → village → district → state → country, with coordinates, historical names and (made-up) GOV ids for the fictional villages:",
  "",
  ...villageLines(),
  "",
  "Lutheran villages use the Julian calendar until 18 February 1700; Rebenheim has French Republican dates between 1798 and 1805.",
  "",
  "### Sources",
  "",
  "One repository per parish or registry office. Church books are split by rite and period (`Kirchenbuch <Ort>, Taufen 1700–1759`), civil registers start in 1876 (in the Rhineland in 1798), the overseas branches have their own church records, United States censuses and passenger lists. Citations carry page and entry number and a quality; roughly two thirds of the vital events before 1900 are sourced, later ones less often, and a part of the citations has a transcription (German, church Latin, French, English or Portuguese, depending on place and time).",
  "",
  "### Media catalogue",
  "",
  "All media are generated: SVG pictures that embed themselves as preview, real PNG raster files and minimal PDF files. They are stored content-addressed (`media/<2 hex>/<sha256>.<ext>`) like imported files.",
  "",
  ...mediaLines(input.large),
  "",
  "Generated portraits follow their time: a cut-paper silhouette before 1840, a sepia cabinet card until 1899, a black-and-white print until 1961, a colour photo after that. Every showcase person with a name and a dated birth has one, and more than 40 % of all other persons. With the real portrait pictures of the app (see “Portrait pictures” above) fewer early persons have one.",
  "",
  "## Showcase cases",
  "",
  "IDs are person ids unless marked as family. “Where to look” names the view in the app (German UI labels).",
  "",
];

const problemIntro = [
  "## Deliberate plausibility problems",
  "",
  "The Irrgang family of Niederlinda contains wrong data on purpose. `runSanityChecks` must report exactly these errors and warnings and no others in the whole tree (a test asserts it). Notes (`info`) such as missing sources or possible duplicates occur everywhere and are not listed.",
  "",
];

/** The complete Markdown document. */
export const renderDemoDocs = (input: DemoDocsInput): string =>
  [
    ...INTRO,
    ...smallSection(input),
    ...largeIntro(input),
    ...showcaseSection(input),
    ...problemIntro,
    ...problemSection(input),
    "",
  ].join("\n");
