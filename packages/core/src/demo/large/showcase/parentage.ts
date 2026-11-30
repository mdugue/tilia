import { parseDate } from "../../../dates";
import { family, person } from "./dsl";
import type { ShowcaseContext, ShowcaseModule } from "./dsl";

/*
 * Parent–child links that are not (only) biological, and children whose
 * origin is incomplete: adoption, foster care, guardianship, a recorded
 * step-child, a foundling, an unknown father, legitimation and a
 * posthumous birth.
 */

const L = "leipzig";
const RB = "rebenheim";
const FH = "fischerhagen";
const HB = "hirschbronn";

const extras = (context: ShowcaseContext): void => {
  const { builder } = context;
  builder.addEvent({
    date: parseDate("14.10.1924"),
    description:
      "Annahme an Kindes statt durch die Eheleute Paul und Margarete Schubert, Amtsgericht Leipzig",
    placeId: context.place(L),
    principalId: context.person("herbertSc"),
    type: "adoption",
  });
  builder.addNote(
    { id: context.person("herbertSc"), kind: "person" },
    "Leibliche Eltern laut Adoptionsakte: Frieda Lehmann, Kontoristin, und Arthur Zimmer. Beide Familien sind im Baum verknüpft; der Geburtsname Lehmann ist als weiterer Name erfasst."
  );
  builder.addEvent({
    customLabel: "Auffindung",
    date: parseDate("22.7.1774"),
    description:
      "Als etwa drei Wochen altes Kind vor der Kirchentür von St. Kastor gefunden; Eltern unbekannt.",
    placeId: context.place("rbChurch"),
    principalId: context.person("mariaFund"),
    type: "custom",
  });
  builder.addNote(
    { id: context.person("ernstBoe"), kind: "person" },
    "Im Taufeintrag: „Vater unbekannt“. Die Mutter gab den Namen des Vaters auch auf Befragen des Pfarrers nicht an."
  );
  builder.addNote(
    { id: context.family("lgFamily"), kind: "family" },
    "Johann wurde 1826 vor der Ehe geboren und durch die Heirat der Eltern 1827 legitimiert (per subsequens matrimonium). Im Taufbuch nachträglicher Vermerk des Pfarrers."
  );
  builder.addNote(
    { id: context.person("christianHa2"), kind: "person" },
    "Nachgeborenes Kind (Posthumus): geboren 143 Tage nach dem Tod des Vaters."
  );
  builder.addTask({
    description:
      "Vormundschaftsakte im Amtsarchiv suchen: Bestellung von Johann Samuel Pfeifer 1794.",
    target: { id: context.person("carlNa"), kind: "person" },
    title: "Vormundschaftsakte Naumann 1794",
  });
};

export const parentage: ShowcaseModule = {
  cases: [
    {
      demonstrates:
        "Herbert is linked to his biological parents AND to his adoptive parents (relation „adopted“ to both), with an adoption event and his birth name as a second name.",
      id: "adoption",
      kinship: [
        { from: "herbertSc", term: "Adoptivvater", to: "paulSc" },
        { from: "herbertSc", term: "Mutter", to: "friedaLe" },
      ],
      lookAt: "Person Herbert Schubert → Eltern (zwei Familien)",
      persons: ["herbertSc", "paulSc", "margareteSc", "friedaLe", "arthurZi"],
      title: "Adoption next to known biological parents",
    },
    {
      demonstrates:
        "War orphan raised by a foster family (relation „foster“) next to the foster parents' own son.",
      id: "foster-child",
      kinship: [
        { from: "ernaVo", term: "Pflegemutter", to: "linaKa" },
        { from: "ernaVo", term: "Pflegebruder", to: "fritzKa" },
      ],
      lookAt: "Person Erna Vogel → Eltern",
      persons: ["ernaVo", "hermannKa", "linaKa", "walterVo", "elsaHa"],
      title: "Foster child",
    },
    {
      demonstrates:
        "An orphan with a court-appointed guardian (relation „guardian“) who is not a relative.",
      id: "guardianship",
      kinship: [{ from: "carlNa", term: "Vormund", to: "samuelPf" }],
      lookAt: "Person Carl Gottlieb Naumann → Eltern",
      persons: ["carlNa", "samuelPf", "gottliebNa", "rosinaNa"],
      title: "Guardianship",
    },
    {
      demonstrates:
        "Ilse is recorded explicitly as step-child of her mother's second husband (relation „step“), in addition to her birth family.",
      id: "step-child",
      kinship: [{ from: "ilseBa", term: "Stiefvater", to: "ottoFr" }],
      lookAt: "Person Ilse Baumann → Eltern (zwei Familien)",
      persons: ["ilseBa", "ottoFr", "hedwigTh"],
      title: "Step-child recorded explicitly",
    },
    {
      demonstrates:
        "A foundling: no parents at all, an approximate birth date, a custom event „Auffindung“ and a surname given by the parish.",
      id: "foundling",
      lookAt: "Person Maria Magdalena Fund → Ereignisse",
      persons: ["mariaFund"],
      title: "Foundling without parents",
    },
    {
      demonstrates:
        "Child of an unmarried mother with no father on record: a family with one partner only.",
      id: "unknown-father",
      lookAt: "Person Ernst Julius Böhme → Eltern",
      persons: ["ernstBoe", "johannaBoe"],
      title: "Unknown father",
    },
    {
      demonstrates:
        "Born 21 months before his parents' wedding and legitimised by it; he carries both surnames.",
      family: "lgFamily",
      id: "legitimised",
      lookAt: "Familie Brandt/Schröder → Zeitleiste (Geburt vor Heirat)",
      persons: ["johannBr", "joachimBr", "mariaSchr"],
      title: "Child legitimised by a later marriage",
    },
    {
      demonstrates:
        "Born 143 days after the father's death. This is plausible and must NOT raise a finding.",
      expected: "Keine Plausibilitätsmeldung (Grenze: 306 Tage).",
      id: "posthumous",
      lookAt: "Person Christian Haug (1792) → Plausibilität",
      persons: ["christianHa2", "christianHa", "agnesMa"],
      title: "Posthumous child",
    },
  ],
  extras,
  families: [
    family("adBio", "arthurZi", "friedaLe", null, ["herbertSc"], {
      type: "partnership",
    }),
    family(
      "adAdoptive",
      "paulSc",
      "margareteSc",
      "18.5.1912",
      [{ key: "herbertSc", r1: "adopted", r2: "adopted" }],
      { at: L }
    ),
    family("foBio", "walterVo", "elsaHa", "3.10.1913", ["ernaVo"], { at: L }),
    family(
      "foFoster",
      "hermannKa",
      "linaKa",
      "6.5.1911",
      ["fritzKa", { key: "ernaVo", r1: "foster", r2: "foster" }],
      { at: L }
    ),
    family("guBio", "gottliebNa", "rosinaNa", "11.11.1783", ["carlNa"]),
    family("guGuardian", "samuelPf", null, null, [
      { key: "carlNa", r1: "guardian" },
    ]),
    family(
      "fdFamily",
      "jakobKl",
      "mariaFund",
      "13 Vendémiaire VII",
      ["peterKl", "annaMKl", "johannKl", "margarethaKl"],
      { at: "rbMairie" }
    ),
    family("ufFamily", null, "johannaBoe", null, ["ernstBoe"], {
      type: "unmarried",
    }),
    family(
      "lgFamily",
      "joachimBr",
      "mariaSchr",
      "14.11.1827",
      ["johannBr", "friedrichBr", "sophiaBr"],
      { at: "fhChurch" }
    ),
    family(
      "phFamily",
      "christianHa",
      "agnesMa",
      "21.11.1786",
      ["agnesHa", "christianHa2"],
      { at: "hbChurch" }
    ),
  ],
  home: "oberlinda",
  persons: [
    // Adoption
    person("friedaLe", "F", "Frieda", "Lehmann", "2.2.1900", "1985", {
      at: L,
      occ: "Kontoristin",
    }),
    person("arthurZi", "M", "Arthur", "Zimmer", "19.9.1897", "1962", { at: L }),
    person("paulSc", "M", "Paul", "Schubert", "7.3.1885", "25.11.1957", {
      at: L,
      occ: "Studienrat",
    }),
    person(
      "margareteSc",
      "F",
      "Margarete",
      "Schubert",
      "1.12.1889",
      "14.6.1968",
      {
        at: L,
        nameType: "married",
        names: [{ given: "Margarete", surname: "Winter", type: "maiden" }],
      }
    ),
    person("herbertSc", "M", "Herbert", "Schubert", "8.5.1921", "3.9.1998", {
      at: L,
      nameType: "aka",
      names: [{ given: "Herbert", surname: "Lehmann", type: "birth" }],
    }),
    // Foster child
    person("walterVo", "M", "Walter", "Vogel", "14.4.1888", "März 1916", {
      at: L,
      diedAt: "verdun",
      facts: [
        {
          date: "von 1914 bis 1916",
          type: "military",
          value: "Infanterie-Regiment Nr. 107",
        },
      ],
    }),
    person("elsaHa", "F", "Elsa", "Hahn", "30.6.1891", "4.2.1919", {
      at: L,
      facts: [{ cause: "Grippe", label: "Todesursache", type: "custom" }],
    }),
    person("ernaVo", "F", "Erna", "Vogel", "9.1.1915", "2003", { at: L }),
    person("hermannKa", "M", "Hermann", "Kaiser", "22.2.1884", "1955", {
      at: L,
      occ: "Schlossermeister",
    }),
    person("linaKa", "F", "Lina", "Kaiser", "5.5.1887", "1970", {
      at: L,
      nameType: "married",
    }),
    person("fritzKa", "M", "Fritz", "Kaiser", "13.8.1912", "1991", { at: L }),
    // Guardianship
    person("gottliebNa", "M", "Gottlieb", "Naumann", "9.4.1750", "21.3.1794", {
      parents: "oberlinda",
    }),
    person("rosinaNa", "F", "Rosina", "Naumann", "um 1755", "30.10.1793", {
      nameType: "married",
    }),
    person("carlNa", "M", "Carl Gottlieb", "Naumann", "17.8.1785", "1851", {
      continues: "oberlinda",
    }),
    person("samuelPf", "M", "Johann Samuel", "Pfeifer", "um 1745", "1812", {
      occ: "Erbrichter",
    }),
    // Foundling and her family (French Republican dates)
    person(
      "mariaFund",
      "F",
      "Maria Magdalena",
      "Fund",
      "um Juli 1774",
      "8.8.1841",
      {
        at: RB,
        plain: true,
      }
    ),
    person("jakobKl", "M", "Jakob", "Klein", "2.5.1770", "19.3.1833", {
      at: RB,
      occ: "Schuster",
      parents: RB,
    }),
    person("peterKl", "M", "Peter", "Klein", "22 Floréal VIII", "1871", {
      at: RB,
      diedAt: "picada",
      facts: [
        {
          date: "1829",
          description: "Über Bremen nach Rio Grande do Sul",
          place: "bremerhaven",
          type: "emigration",
        },
        { date: "1829", place: "saoLeopoldo", type: "immigration" },
      ],
      names: [
        { given: "Pedro", language: "pt", surname: "Klein", type: "immigrant" },
      ],
      occ: "Colono",
      plain: true,
    }),
    person("annaMKl", "F", "Anna Maria", "Klein", "3 Brumaire XI", "1870", {
      at: RB,
      continues: RB,
      plain: true,
    }),
    person("johannKl", "M", "Johann", "Klein", "17 Germinal XIII", "2.1.1806", {
      at: RB,
      plain: true,
    }),
    person("margarethaKl", "F", "Margaretha", "Klein", "9.10.1807", "1880", {
      at: RB,
      continues: RB,
    }),
    // Unknown father
    person(
      "johannaBoe",
      "F",
      "Johanna Christiane",
      "Böhme",
      "12.12.1822",
      "1890"
    ),
    person("ernstBoe", "M", "Ernst Julius", "Böhme", "6.6.1845", "1919", {
      continues: "oberlinda",
    }),
    // Legitimised
    person("joachimBr", "M", "Joachim", "Brandt", "3.3.1800", "17.9.1866", {
      at: FH,
      occ: "Tagelöhner",
      parents: FH,
    }),
    person(
      "mariaSchr",
      "F",
      "Maria Dorothea",
      "Schröder",
      "20.8.1804",
      "1.1.1875",
      {
        at: FH,
      }
    ),
    person("johannBr", "M", "Johann", "Brandt", "3.2.1826", "1898", {
      at: FH,
      continues: FH,
      names: [{ given: "Johann", surname: "Schröder", type: "birth" }],
    }),
    person("friedrichBr", "M", "Friedrich", "Brandt", "8.4.1829", "1902", {
      at: FH,
    }),
    person("sophiaBr", "F", "Sophia", "Brandt", "25.6.1832", "1911", {
      at: FH,
    }),
    // Posthumous child
    person("christianHa", "M", "Christian", "Haug", "5.5.1760", "12.9.1791", {
      at: HB,
      occ: "Küfer",
      parents: HB,
    }),
    person("agnesMa", "F", "Agnes", "Maier", "14.1.1764", "3.3.1830", {
      at: HB,
    }),
    person("agnesHa", "F", "Agnes", "Haug", "2.10.1787", "1856", { at: HB }),
    person("christianHa2", "M", "Christian", "Haug", "2.2.1792", "1867", {
      at: HB,
      continues: HB,
    }),
  ],
  topic: "parentage",
};
