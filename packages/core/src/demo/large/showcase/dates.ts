import { parseDate } from "../../../dates";
import { family, person } from "./dsl";
import type { ShowcaseContext, ShowcaseModule } from "./dsl";

/*
 * Dates: every kind of `HistoricalDate`, Julian dates before the switch of
 * 1700, a dual-year date, a date with a phrase, a text-only date, French
 * Republican dates in the Rhineland, Hebrew dates of a Jewish family, and
 * conflicting evidence for one birth.
 */

const NL = "niederlinda";
const RB = "rebenheim";

const extras = (context: ShowcaseContext): void => {
  const { builder } = context;
  const christiane = context.person("christianeU");
  const bible = builder.addSource({
    author: "Familie Hartmann",
    note: "Im Besitz von Clara Hartmann. Einträge 1830–1926 von mindestens vier Händen.",
    title: "Familienbibel Hartmann",
    type: "book",
  });
  const second = builder.addEvent({
    date: parseDate("12.8.1809"),
    description: "Abweichende Angabe der Familienbibel.",
    isPrimary: false,
    placeId: context.place(NL),
    principalId: christiane,
    sortOrder: 1,
    type: "birth",
  });
  builder.addCitation({
    note: "Eintrag von späterer Hand, vermutlich aus dem Gedächtnis.",
    page: "Vorsatzblatt, 3. Eintrag",
    quality: 1,
    sourceId: bible,
    targets: [{ id: second, kind: "event" }],
    transcription: "Christiane Friederike geb. Uhligin, geb. d. 12. Aug. 1809.",
  });
  builder.addNote(
    { id: christiane, kind: "person" },
    "Widersprüchliche Geburtsangaben: Taufbuch Niederlinda 21.8.1808 (bevorzugt, zeitnaher Eintrag) gegen Familienbibel 12.8.1809."
  );
  builder.addCitation({
    page: "Vorsatzblatt",
    quality: 1,
    sourceId: bible,
    targets: [
      { id: context.person("jgH"), kind: "person" },
      { id: context.person("friedrichA"), kind: "person" },
      { id: context.person("gustavA"), kind: "person" },
    ],
  });
  builder.addEvent({
    customLabel: "Brit Mila",
    date: parseDate("21 Adar 5558"),
    placeId: context.place("rbSynagogue"),
    principalId: context.person("leopoldRo"),
    type: "custom",
  });
  builder.addEvent({
    date: parseDate("13 Tevet 5600"),
    placeId: context.place("rbJewishCemetery"),
    principalId: context.person("mosesRo"),
    type: "burial",
  });
  builder.addNote(
    { id: context.person("mosesRo"), kind: "person" },
    "Bis 1808 als Mosche ben Löb geführt; mit dem napoleonischen Namensdekret nahm die Familie den festen Namen Rosenthal an."
  );
  builder.addTask({
    description:
      "Der Tag „Lichtmess 1701“ ist nur aus einer Abschrift bekannt. Original im Pfarrarchiv prüfen.",
    priority: "low",
    target: { id: context.person("mariaUh"), kind: "person" },
    title: "Taufeintrag Maria Uhlig 1701 im Original prüfen",
  });
};

export const dates: ShowcaseModule = {
  cases: [
    {
      demonstrates:
        "Every date kind in one family: about (um 1668), calculated (errechnet 1672), estimated (geschätzt 1698), before (vor 1732), after (nach 1760), between (zwischen 1735 und 1740), a period (von 1695 bis 1730) and a date with a phrase.",
      id: "date-kinds",
      lookAt: "Personen Hans Georg, Anna und Christoph Uhlig → Ereignisse",
      persons: ["hansGU", "annaTe", "christophU"],
      title: "All kinds of uncertain dates",
    },
    {
      demonstrates:
        "Julian dates in Protestant Saxony before 1 March 1700: marriage on 12 February 1695 (jul.) and a baptism with dual year 3 February 1699/1700 (jul.).",
      id: "julian-dual-year",
      lookAt: "Familie Uhlig/Teichmann → Heirat; Person Rosina Uhlig → Geburt",
      persons: ["rosinaUh", "hansGU"],
      title: "Julian calendar and dual year",
    },
    {
      demonstrates:
        "The only date known is a feast day that cannot be converted: „Lichtmess 1701“ is stored as text-only date.",
      id: "text-date",
      lookAt: "Person Maria Uhlig → Geburt",
      persons: ["mariaUh"],
      title: "Person with only a text date",
    },
    {
      demonstrates:
        "Two birth events with different dates and different sources (parish register vs. family bible); the register date is the primary one.",
      id: "conflicting-evidence",
      lookAt: "Person Christiane Friederike Uhlig → Ereignisse, Quellen",
      persons: ["christianeU"],
      title: "Conflicting evidence",
    },
    {
      demonstrates:
        "French Republican calendar during the French period of the Rhineland (1798–1805): civil marriage on 13 Vendémiaire VII and three births, followed by a Gregorian one in 1807.",
      family: "fdFamily",
      id: "french-republican",
      lookAt: "Familie Klein/Fund → Zeitleiste",
      persons: ["jakobKl", "peterKl", "annaMKl", "johannKl"],
      title: "French Republican dates",
    },
    {
      demonstrates:
        "A Jewish family with dates in the Hebrew calendar, a circumcision as custom event, burial on the Jewish cemetery and the adoption of a fixed surname in 1808.",
      family: "jwFamily",
      id: "hebrew-dates",
      lookAt: "Familie Rosenthal → Zeitleiste; Person Moses Rosenthal → Namen",
      persons: ["mosesRo", "gitelRo", "leopoldRo", "saraRo", "abrahamRo"],
      title: "Hebrew calendar dates",
    },
  ],
  extras,
  families: [
    family(
      "uh1",
      "hansGU",
      "annaTe",
      "12.2.1695 (jul.)",
      ["christophU", "rosinaUh", "mariaUh"],
      { at: "nlDorfkirche" }
    ),
    family("uh2", "christophU", "evaMU", "1728", ["jGottfriedU"], {
      at: "nlDorfkirche",
    }),
    family("uh3", "jGottfriedU", "annaRLo", "22.10.1765", ["carlGU"], {
      at: "nlDorfkirche",
    }),
    family(
      "uh4",
      "carlGU",
      "johannaSW",
      "6.11.1798",
      ["augustU", "christianeU"],
      { at: "nlDorfkirche" }
    ),
    family(
      "jwFamily",
      "mosesRo",
      "gitelRo",
      "15 Av 5557",
      ["leopoldRo", "saraRo", "abrahamRo"],
      { at: "rbSynagogue", offRecord: true }
    ),
  ],
  home: NL,
  persons: [
    person("hansGU", "M", "Hans Georg", "Uhlig", "um 1668", "vor 1732", {
      facts: [
        {
          date: "von 1695 bis 1730",
          place: NL,
          type: "residence",
          value: "Halbhufengut Nr. 7",
        },
      ],
      occ: "Halbhüfner",
      plain: true,
    }),
    person(
      "annaTe",
      "F",
      "Anna",
      "Teichmann",
      "errechnet 1672",
      "zwischen 1735 und 1740",
      {
        plain: true,
      }
    ),
    person(
      "christophU",
      "M",
      "Christoph",
      "Uhlig",
      "geschätzt 1698",
      "nach 1760",
      {
        occ: "Halbhüfner",
        plain: true,
      }
    ),
    person(
      "rosinaUh",
      "F",
      "Rosina",
      "Uhlig",
      "3.2.1699/1700 (jul.)",
      "1.9.1771 (laut Leichenpredigt)"
    ),
    person("mariaUh", "F", "Maria", "Uhlig", "Lichtmess 1701", undefined, {
      plain: true,
    }),
    person("evaMU", "F", "Eva Maria", "Uhlig", "um 1705", "1770", {
      nameType: "married",
      plain: true,
    }),
    person(
      "jGottfriedU",
      "M",
      "Johann Gottfried",
      "Uhlig",
      "14.9.1735",
      "3.3.1803",
      {
        call: "Gottfried",
        occ: "Halbhüfner",
      }
    ),
    person("annaRLo", "F", "Anna Regina", "Lorenz", "5.4.1742", "17.6.1809", {
      parents: NL,
    }),
    person("carlGU", "M", "Carl Gottfried", "Uhlig", "2.6.1770", "29.9.1838", {
      occ: "Halbhüfner und Kirchvater",
    }),
    person(
      "johannaSW",
      "F",
      "Johanna Sophia",
      "Winkler",
      "16.1.1778",
      "4.4.1850",
      {
        parents: NL,
      }
    ),
    person("augustU", "M", "August", "Uhlig", "30.9.1800", "1872", {
      continues: NL,
    }),
    // Jewish family in Rebenheim
    person(
      "mosesRo",
      "M",
      "Moses",
      "Rosenthal",
      "5 Nisan 5530",
      "12 Tevet 5600",
      {
        at: RB,
        facts: [{ type: "religion", value: "jüdisch" }],
        names: [
          {
            date: "bis 1808",
            given: "Mosche ben Löb",
            language: "yi",
            type: "birth",
          },
        ],
        occ: "Viehhändler",
        offRecord: true,
        plain: true,
      }
    ),
    person("gitelRo", "F", "Gitel", "Rosenthal", "5535 (hebr.)", "1846", {
      at: RB,
      nameType: "married",
      names: [{ given: "Henriette", surname: "Rosenthal", type: "aka" }],
      plain: true,
    }),
    person("leopoldRo", "M", "Leopold", "Rosenthal", "14 Adar 5558", "1869", {
      at: RB,
      names: [{ given: "Löb", language: "yi", type: "aka" }],
      occ: "Kaufmann",
      plain: true,
    }),
    person("saraRo", "F", "Sara", "Rosenthal", "9 Av 5561", "1880", {
      at: RB,
      plain: true,
    }),
    person("abrahamRo", "M", "Abraham", "Rosenthal", "1 Tishrei 5565", "1887", {
      at: RB,
      diedAt: "milwaukee",
      facts: [
        { date: "1849", place: "bremerhaven", type: "emigration" },
        { date: "1855", place: "milwaukee", type: "naturalization" },
      ],
      plain: true,
    }),
  ],
  topic: "dates",
};
