import { parseDate } from "../../../dates";
import { family, person } from "./dsl";
import type { ShowcaseContext, ShowcaseModule } from "./dsl";

/*
 * Births: a weaver's family with seventeen children (twins, a stillbirth,
 * several infant deaths), triplets, a childless marriage and an explicit
 * "never married".
 */

const NL = "niederlinda";
const SV = "stveit";

const GODPARENTS = ["gottfriedKr", "annaRPo", "christianLa"] as const;

/** Children of the weaver whose baptisms name the recurring godparents. */
const SPONSORED = [
  "sf01",
  "sf03",
  "sf05",
  "sf06",
  "sf08",
  "sf10",
  "sf11",
  "sf13",
  "sf14",
  "sf16",
] as const;

const extras = (context: ShowcaseContext): void => {
  const { builder } = context;
  for (const [index, child] of SPONSORED.entries()) {
    const eventId = context.baptism(child);
    const first = GODPARENTS[index % GODPARENTS.length] ?? "gottfriedKr";
    const second = GODPARENTS[(index + 1) % GODPARENTS.length] ?? "annaRPo";
    builder.addParticipant(
      eventId,
      { personId: context.person(first), role: "godparent" },
      1
    );
    builder.addParticipant(
      eventId,
      { personId: context.person(second), role: "godparent" },
      2
    );
  }
  builder.addEvent({
    date: parseDate("5.5.1799"),
    description:
      "Ein todtgebohrnes Kind, ohne Nahmen, in der Stille beygesetzt.",
    placeId: context.place("nlDorfkirche"),
    principalId: context.person("sf15"),
    type: "burial",
  });
  builder.addNote(
    { id: context.family("sfFamily"), kind: "family" },
    "17 Geburten in 25 Jahren, darunter Zwillinge (1787) und eine Totgeburt (1799). Sechs Kinder starben vor dem zehnten Lebensjahr."
  );
  builder.addNote(
    { id: context.family("clFamily"), kind: "family" },
    "Die Ehe blieb kinderlos; im Erbvertrag von 1851 werden die Kinder des Bruders als Erben eingesetzt."
  );
};

export const births: ShowcaseModule = {
  cases: [
    {
      demonstrates:
        "A very large family: 17 children between 1780 and 1805 with realistic spacing.",
      family: "sfFamily",
      id: "many-children",
      lookAt: "Familie Seifert/Krause → Kinderliste; Nachkommenansicht",
      persons: ["christianSe", "rosinaKr"],
      title: "Family with 17 children",
    },
    {
      demonstrates:
        "Twins born on the same day; one of them dies as an infant. Must not be reported as „siblings too close“.",
      expected: "Keine Meldung sibling_too_close.",
      id: "twins",
      kinship: [{ from: "sf06", term: "Schwester", to: "sf07" }],
      lookAt: "Familie Seifert/Krause, 12.1.1787",
      persons: ["sf06", "sf07"],
      title: "Twins",
    },
    {
      demonstrates:
        "A stillborn child of unknown sex (U) without any name: birth and death on the same day, cause „totgeboren“.",
      id: "stillbirth",
      lookAt: "Familie Seifert/Krause, 3.5.1799; Personenliste (ohne Namen)",
      persons: ["sf15"],
      title: "Stillbirth, sex unknown, no name",
    },
    {
      demonstrates:
        "Six children of this family died young; two of them within their first year.",
      id: "infant-deaths",
      lookAt: "Familie Seifert/Krause → Kinderliste (Lebensdaten)",
      persons: ["sf02", "sf04", "sf07", "sf09", "sf12"],
      title: "Infant and child deaths",
    },
    {
      demonstrates:
        "Triplets; two of them die within days, the third survives.",
      expected: "Keine Meldung sibling_too_close.",
      family: "trFamily",
      id: "triplets",
      lookAt: "Familie Huber/Obermaier, 6.1.1855",
      persons: ["kasparHu", "melchiorHu", "balthasarHu"],
      title: "Triplets",
    },
    {
      demonstrates: "A long marriage without children, with a family note.",
      family: "clFamily",
      id: "childless",
      lookAt: "Familie Pohl/Lorenz",
      persons: ["traugottPo", "johanneLo"],
      title: "Childless marriage",
    },
    {
      demonstrates:
        "A negated event (GEDCOM 7 `NO MARR`): it is asserted that she never married.",
      id: "never-married",
      lookAt: "Person Auguste Henriette Hartmann → Ereignisse",
      persons: ["augusteHH"],
      title: "Negated event: never married",
    },
  ],
  extras,
  families: [
    family(
      "sfParents",
      "gottfriedKrSen",
      "mariaKr",
      "um 1755",
      ["gottfriedKr", "rosinaKr"],
      { at: "nlDorfkirche" }
    ),
    family(
      "sfFamily",
      "christianSe",
      "rosinaKr",
      "26.4.1779",
      [
        "sf01",
        "sf02",
        "sf03",
        "sf04",
        "sf05",
        "sf06",
        "sf07",
        "sf08",
        "sf09",
        "sf10",
        "sf11",
        "sf12",
        "sf13",
        "sf14",
        "sf15",
        "sf16",
        "sf17",
      ],
      { at: "nlDorfkirche" }
    ),
    family(
      "sfErnst",
      "sf14",
      "johannePo",
      "10.5.1835",
      ["carlESe", "augusteS"],
      {
        at: "nlDorfkirche",
      }
    ),
    family(
      "trFamily",
      "aloisHu",
      "kreszenzOb",
      "12.2.1850",
      ["mariaHu2", "kasparHu", "melchiorHu", "balthasarHu", "josefHu2"],
      { at: "svChurch" }
    ),
    family("clFamily", "traugottPo", "johanneLo", "3.11.1818", [], {
      at: "nlDorfkirche",
    }),
  ],
  home: NL,
  persons: [
    person("gottfriedKrSen", "M", "Gottfried", "Krause", "um 1728", "1790", {
      parents: NL,
    }),
    person("mariaKr", "F", "Maria", "Krause", "um 1733", "1795", {
      nameType: "married",
    }),
    person(
      "gottfriedKr",
      "M",
      "Johann Gottfried",
      "Krause",
      "10.10.1758",
      "4.4.1826",
      {
        call: "Gottfried",
        occ: "Schmied",
      }
    ),
    person("annaRPo", "F", "Anna Rosina", "Pohl", "um 1750", "1818"),
    person(
      "christianLa",
      "M",
      "Christian Friedrich",
      "Lange",
      "um 1748",
      "1815",
      {
        occ: "Bäckermeister",
        prefix: "Meister",
      }
    ),
    person(
      "christianSe",
      "M",
      "Johann Christian",
      "Seifert",
      "8.6.1755",
      "21.1.1829",
      {
        call: "Christian",
        occ: "Leineweber",
        parents: NL,
      }
    ),
    person(
      "rosinaKr",
      "F",
      "Johanna Rosina",
      "Krause",
      "17.5.1761",
      "30.11.1826",
      {
        call: "Rosina",
      }
    ),
    person("sf01", "M", "Johann Gottlieb", "Seifert", "14.3.1780", "1851", {
      call: "Gottlieb",
      continues: NL,
    }),
    person("sf02", "F", "Anna Rosina", "Seifert", "2.7.1781", "19.3.1782"),
    person(
      "sf03",
      "M",
      "Christian Friedrich",
      "Seifert",
      "19.11.1782",
      "1849",
      {
        continues: NL,
      }
    ),
    person(
      "sf04",
      "F",
      "Johanna Christiana",
      "Seifert",
      "8.3.1784",
      "30.8.1784"
    ),
    person("sf05", "M", "Carl Gottlob", "Seifert", "30.6.1785", undefined, {
      facts: [
        {
          date: "1812",
          description:
            "Mit dem sächsischen Kontingent nach Russland gezogen; seit dem Rückzug von der Beresina vermisst.",
          type: "military",
          value: "Königlich Sächsische Armee, Regiment Prinz Clemens",
        },
      ],
      living: null,
      occ: "Webergeselle",
    }),
    person("sf06", "F", "Maria Sophia", "Seifert", "12.1.1787", "1860", {
      continues: NL,
    }),
    person("sf07", "F", "Maria Elisabeth", "Seifert", "12.1.1787", "2.5.1787"),
    person("sf08", "M", "Johann Samuel", "Seifert", "25.5.1788", "1855"),
    person("sf09", "F", "Eva Rosina", "Seifert", "9.10.1789", "14.2.1795"),
    person("sf10", "M", "Gottfried", "Seifert", "3.3.1791", "1862", {
      continues: NL,
    }),
    person(
      "sf11",
      "F",
      "Christiane Friederike",
      "Seifert",
      "17.8.1792",
      "1870"
    ),
    person("sf12", "M", "August", "Seifert", "2.2.1794", "11.6.1794"),
    person("sf13", "F", "Wilhelmine", "Seifert", "21.7.1795", "1868", {
      continues: NL,
    }),
    person("sf14", "M", "Ernst", "Seifert", "5.1.1797", "8.8.1868", {
      occ: "Leineweber",
    }),
    person("sf15", "U", "", "", "3.5.1799", "3.5.1799", {
      cause: "totgeboren",
      plain: true,
    }),
    person("sf16", "F", "Henriette", "Seifert", "19.9.1801", "1880"),
    person("sf17", "M", "Carl August", "Seifert", "11.4.1805", "23.12.1809"),
    person(
      "johannePo",
      "F",
      "Johanne Christiane",
      "Pohl",
      "13.2.1812",
      "6.6.1879",
      {
        parents: NL,
      }
    ),
    person("carlESe", "M", "Carl Ernst", "Seifert", "28.4.1836", "1905", {
      continues: NL,
    }),
    // Triplets
    person("aloisHu", "M", "Alois", "Huber", "21.6.1822", "3.3.1890", {
      at: SV,
      occ: "Bauer",
      parents: SV,
    }),
    person(
      "kreszenzOb",
      "F",
      "Kreszenz",
      "Obermaier",
      "15.4.1828",
      "20.10.1895",
      {
        at: SV,
        parents: SV,
      }
    ),
    person("mariaHu2", "F", "Maria", "Huber", "8.12.1851", "1930", {
      at: SV,
      continues: SV,
    }),
    person("kasparHu", "M", "Kaspar", "Huber", "6.1.1855", "8.1.1855", {
      at: SV,
    }),
    person("melchiorHu", "M", "Melchior", "Huber", "6.1.1855", "1921", {
      at: SV,
      continues: SV,
    }),
    person("balthasarHu", "M", "Balthasar", "Huber", "6.1.1855", "15.1.1855", {
      at: SV,
    }),
    person("josefHu2", "M", "Josef", "Huber", "19.3.1858", "1935", { at: SV }),
    // Childless marriage
    person("traugottPo", "M", "Traugott", "Pohl", "1.1.1790", "5.5.1863", {
      occ: "Müller",
      parents: NL,
    }),
    person("johanneLo", "F", "Johanne", "Lorenz", "9.9.1795", "12.12.1860", {
      parents: NL,
    }),
  ],
  topic: "births",
};
