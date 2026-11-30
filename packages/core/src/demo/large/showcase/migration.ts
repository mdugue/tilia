import { parseDate } from "../../../dates";
import { family, person } from "./dsl";
import type { ShowcaseContext, ShowcaseModule } from "./dsl";

/*
 * Migration and unusual fates: an emigrant who changes his name and founds
 * a second family overseas, a Brazilian branch, a man lost in war without a
 * death record and a centenarian.
 */

const FH = "fischerhagen";
const NL = "newLinden";
const HB = "hirschbronn";
const PC = "picada";

const extras = (context: ShowcaseContext): void => {
  const { builder } = context;
  const miller = context.person("heinrichMue");
  const passengers = builder.addSource({
    repositoryId: builder.addRepository({
      name: "Staatsarchiv Hamburg",
      url: "https://www.hamburg.de/staatsarchiv",
    }),
    title: "Hamburger Passagierlisten 1856, Direkt Band 10",
    type: "other",
  });
  const voyage = builder.addEvent({
    date: parseDate("15.4.1856"),
    description: "Mit dem Dampfschiff »Borussia« der HAPAG nach New York",
    placeId: context.place("hamburg"),
    principalId: miller,
    type: "emigration",
  });
  builder.addCitation({
    date: parseDate("15.4.1856"),
    page: "Zwischendeck, Nr. 212",
    quality: 3,
    sourceId: passengers,
    targets: [{ id: voyage, kind: "event" }],
    transcription:
      "212. Müller, Joh. Heinr., 34, Tagelöhner, aus Fischerhagen in Mecklenburg, nach Wisconsin.",
    transcriptionStatus: "verified",
  });
  const censusSource = builder.addSource({
    repositoryId: builder.addRepository({
      name: "National Archives and Records Administration, Washington",
    }),
    title: "1860–1880 United States Federal Census, Dodge County, Wisconsin",
    type: "census",
  });
  for (const year of ["1860", "1870", "1880"]) {
    const census = builder.addEvent({
      date: parseDate(year),
      placeId: context.place(NL),
      principalId: miller,
      type: "census",
      value: `U.S. Federal Census ${year}`,
    });
    builder.addCitation({
      page: `New Linden Township, p. ${Number(year) % 100}`,
      quality: 2,
      sourceId: censusSource,
      targets: [{ id: census, kind: "event" }],
      transcription:
        year === "1870"
          ? "Miller, John H., 48, farmer, b. Mecklenburg; Minnie, 35, keeping house, b. Prussia; William 11, Emma 9, Charles 6, all b. Wisconsin."
          : null,
      transcriptionStatus: "ai_draft",
    });
  }
  builder.addNote(
    { id: miller, kind: "person" },
    "In den deutschen Quellen Johann Heinrich Müller, in allen amerikanischen John Henry Miller. Der Sohn Heinrich aus erster Ehe blieb in Mecklenburg."
  );
  builder.addNote(
    { id: context.person("sf05"), kind: "person" },
    "Zuletzt im Sommer 1812 in einem Brief aus Wilna erwähnt. Kein Sterbeeintrag, keine Todeserklärung bekannt."
  );
  builder.addTask({
    priority: "high",
    target: { id: context.person("sf05"), kind: "person" },
    title: "Verlustlisten der sächsischen Armee 1812/13 durchsehen",
  });
  builder.addEvent({
    date: parseDate("2.2.2005"),
    description: "Glückwunsch des Bundespräsidenten zum 100. Geburtstag",
    placeId: context.place("stuttgart"),
    principalId: context.person("friedaLa"),
    type: "custom",
    customLabel: "100. Geburtstag",
  });
};

export const migration: ShowcaseModule = {
  cases: [
    {
      demonstrates:
        "Johann Heinrich Müller emigrates in 1856 as a widower, becomes John Henry Miller (name type „immigrant“), serves in the Civil War, is naturalised and founds a second family in Wisconsin. Emigration, immigration, three censuses and a passenger list with transcription.",
      id: "emigrant-name-change",
      kinship: [{ from: "heinrichMue2", term: "Halbbruder", to: "williamMi" }],
      lookAt: "Person Johann Heinrich Müller → Namen, Zeitleiste, Karte",
      persons: [
        "heinrichMue",
        "sophiaPe",
        "minnieSch",
        "heinrichMue2",
        "williamMi",
      ],
      title: "Emigration with a name change and a second family",
    },
    {
      demonstrates:
        "Peter Klein from Rebenheim settles near São Leopoldo in 1829 and is recorded there as Pedro Klein; his descendants carry Portuguese given names.",
      family: "brFamily",
      id: "brazil-branch",
      lookAt: "Person Peter Klein → Namen; Orte → Brasilien",
      persons: ["peterKl", "catharinaDr", "joaoKl"],
      title: "Brazilian branch",
    },
    {
      demonstrates:
        "Last seen with the army in 1812; no death is recorded and it is unknown whether he was alive later (isLiving = unknown).",
      expected: "Hinweis probably_dead_no_death.",
      id: "lost-person",
      lookAt:
        "Person Carl Gottlob Seifert → Ereignisse, Aufgaben, Plausibilität",
      persons: ["sf05"],
      sanity: [{ code: "probably_dead_no_death", persons: ["sf05"] }],
      title: "Lost person without a death",
    },
    {
      demonstrates:
        "Frieda Brenner lived to 103. Old, but below the limit of 110: no finding.",
      expected: "Keine Meldung age_over_limit.",
      id: "centenarian",
      lookAt: "Person Frieda Lang → Lebensdaten",
      persons: ["friedaLa", "karlBre"],
      title: "Centenarian",
    },
    {
      demonstrates:
        "A negated emigration: family lore says he went to America, the registers prove that he never left.",
      id: "negated-emigration",
      lookAt: "Person Heinrich Müller (1846) → Ereignisse",
      persons: ["heinrichMue2"],
      title: "Negated event: did not emigrate",
    },
  ],
  extras,
  families: [
    family(
      "emFirst",
      "heinrichMue",
      "sophiaPe",
      "9.11.1845",
      ["heinrichMue2", "marieMue"],
      { at: "fhChurch" }
    ),
    family(
      "emSecond",
      "heinrichMue",
      "minnieSch",
      "3.10.1858",
      ["williamMi", "emmaMi", "charlesMi"],
      { at: "nlChurch" }
    ),
    family(
      "brFamily",
      "peterKl",
      "catharinaDr",
      "1832",
      ["joaoKl", "mariaKl2"],
      {
        at: "pcChurch",
      }
    ),
    family(
      "ctFamily",
      "karlBre",
      "friedaLa",
      "14.6.1930",
      ["karlHBre", "ursulaB"],
      {
        at: "hbChurch",
      }
    ),
  ],
  home: FH,
  persons: [
    person(
      "heinrichMue",
      "M",
      "Johann Heinrich",
      "Müller",
      "11.7.1821",
      "30.3.1895",
      {
        call: "Heinrich",
        diedAt: NL,
        facts: [
          { date: "2.6.1856", place: "castleGarden", type: "immigration" },
          {
            date: "von 1862 bis 1865",
            type: "military",
            value: "26th Wisconsin Volunteer Infantry",
          },
          { date: "1862", place: "milwaukee", type: "naturalization" },
          {
            date: "1857",
            place: NL,
            type: "residence",
            value: "Farm, Section 14",
          },
        ],
        names: [
          {
            call: "Henry",
            date: "ab 1856",
            given: "John Henry",
            language: "en",
            surname: "Miller",
            type: "immigrant",
          },
        ],
        occ: "Tagelöhner, später Farmer",
        parents: FH,
      }
    ),
    person("sophiaPe", "F", "Maria Sophia", "Peters", "4.4.1824", "17.1.1851", {
      parents: FH,
    }),
    person("heinrichMue2", "M", "Heinrich", "Müller", "20.8.1846", "1921", {
      continues: FH,
      facts: [
        {
          description:
            "Nach Familienüberlieferung dem Vater nach Amerika gefolgt – nachweislich nicht ausgewandert.",
          negated: true,
          type: "emigration",
        },
      ],
    }),
    person("marieMue", "F", "Marie", "Müller", "12.3.1849", "9.9.1852"),
    person("minnieSch", "F", "Wilhelmina", "Schmidt", "um 1835", "1908", {
      at: "pommern",
      call: "Minnie",
      culture: "us",
      diedAt: NL,
      names: [
        { given: "Minnie", language: "en", surname: "Miller", type: "married" },
      ],
      plain: true,
    }),
    person("williamMi", "M", "William", "Miller", "18.9.1859", "1933", {
      at: NL,
      continues: NL,
      culture: "us",
      plain: true,
    }),
    person("emmaMi", "F", "Emma", "Miller", "2.12.1861", "1940", {
      at: NL,
      continues: NL,
      culture: "us",
      plain: true,
    }),
    person("charlesMi", "M", "Charles", "Miller", "25.5.1864", "1941", {
      at: NL,
      culture: "us",
      plain: true,
    }),
    // Brazil
    person("catharinaDr", "F", "Catharina", "Dreher", "um 1810", "1884", {
      at: PC,
      culture: "br",
      plain: true,
    }),
    person("joaoKl", "M", "João", "Klein", "1834", "1902", {
      at: PC,
      continues: PC,
      culture: "br",
      plain: true,
    }),
    person("mariaKl2", "F", "Maria", "Klein", "1837", "1910", {
      at: PC,
      continues: PC,
      culture: "br",
      plain: true,
    }),
    // Centenarian
    person("karlBre", "M", "Karl", "Brenner", "8.8.1901", "Januar 1943", {
      at: HB,
      cause: "gefallen",
      diedAt: "wolgograd",
      facts: [
        {
          date: "von 1940 bis 1943",
          type: "military",
          value: "Wehrmacht, 305. Infanterie-Division",
        },
      ],
      occ: "Schreiner",
      parents: HB,
    }),
    person("friedaLa", "F", "Frieda", "Lang", "2.2.1905", "19.6.2008", {
      at: HB,
      diedAt: "stuttgart",
      names: [{ given: "Frieda", surname: "Brenner", type: "married" }],
      parents: HB,
    }),
    person("karlHBre", "M", "Karl-Heinz", "Brenner", "5.3.1932", "2010", {
      at: HB,
      continues: HB,
    }),
  ],
  topic: "migration",
};
