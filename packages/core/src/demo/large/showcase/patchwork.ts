import { family, person } from "./dsl";
import type { ShowcaseModule } from "./dsl";

/*
 * Blended families: both partners bring children, serial marriages of a
 * widower, divorce and remarriage, marrying the late wife's sister, and
 * children from a partnership before a marriage.
 */

const L = "leipzig";
const HB = "hirschbronn";
const FH = "fischerhagen";
const RO = "rostock";

export const patchwork: ShowcaseModule = {
  cases: [
    {
      demonstrates:
        "Modern blended household: Stefan brings Lukas and Marie from his divorced marriage, Katrin brings Finn from an unmarried partnership, together they have Emma and Paul. Full, half and step siblings under one roof.",
      family: "pwBlended",
      id: "patchwork-household",
      kinship: [
        { from: "lukasKr", term: "Schwester", to: "marieKr" },
        { from: "lukasKr", term: "Halbschwester", to: "emmaKr" },
        { from: "lukasKr", term: "Stiefbruder", to: "finnHo" },
        { from: "emmaKr", term: "Halbbruder", to: "finnHo" },
        { from: "finnHo", term: "Stiefvater", to: "stefanKr" },
      ],
      lookAt:
        "Person Stefan Krüger → Familie (drei Verbindungen); Verwandtschaft Lukas ↔ Emma / Finn",
      persons: [
        "stefanKr",
        "katrinHo",
        "tanjaAl",
        "oliverBr",
        "lukasKr",
        "marieKr",
        "finnHo",
        "emmaKr",
        "paulKr",
      ],
      title: "Patchwork family (yours, mine, ours)",
    },
    {
      demonstrates:
        "A farmer who was widowed three times and married four times, with children from the first three marriages.",
      id: "serial-marriages",
      kinship: [
        { from: "jGottfriedR", term: "Halbbruder", to: "christianR" },
        { from: "jGottfriedR", term: "Stiefmutter", to: "dorotheaSch" },
      ],
      lookAt: "Person Johann Michael Richter → Familie; Zeitleiste",
      persons: ["jMichaelR", "annaMKu", "evaRLa", "mariaEFi", "dorotheaSch"],
      title: "Serial marriages (widowed three times)",
    },
    {
      demonstrates:
        "A marriage ends in divorce (1921); both partners marry again and have further children.",
      family: "dvFirst",
      id: "divorce-remarriage",
      kinship: [
        { from: "erichBa", term: "Halbbruder", to: "guenterBa" },
        { from: "erichBa", term: "Halbschwester", to: "ruthFr" },
      ],
      lookAt:
        "Person Richard Baumann / Hedwig Thiele → Familie, Ereignis Scheidung",
      persons: ["richardBa", "hedwigTh", "charlotteWe", "ottoFr"],
      title: "Divorce and remarriage",
    },
    {
      demonstrates:
        "After his wife's death a widower marries her younger sister. The children of the two marriages are half-siblings and first cousins at once.",
      id: "sororate",
      kinship: [
        {
          all: ["Halbbruder", "Cousin"],
          from: "georgBa",
          term: "Halbbruder",
          to: "jakobBa",
        },
        {
          all: ["Tante"],
          from: "georgBa",
          term: "Tante",
          to: "mariaMWo",
        },
      ],
      lookAt: "Verwandtschaft: Georg ↔ Jakob Bauer (alle Wege)",
      persons: ["jGeorgBa", "katharinaWo", "mariaMWo", "georgBa", "jakobBa"],
      title: "Remarriage to the late wife's sister",
    },
    {
      demonstrates:
        "A woman has a son from an unmarried partnership (he bears her surname) and later children from a marriage.",
      id: "partnership-then-marriage",
      kinship: [{ from: "wilhelmFi", term: "Halbschwester", to: "annaPe" }],
      lookAt: "Person Sophie Fischer → Familie (Partnerschaft + Ehe)",
      persons: ["sophieFi", "heinrichMo", "friedrichPe", "wilhelmFi"],
      title: "Partnership children and a later marriage",
    },
  ],
  families: [
    // Modern patchwork
    family(
      "pwFirst",
      "stefanKr",
      "tanjaAl",
      "12.8.1995",
      ["lukasKr", "marieKr"],
      {
        at: RO,
        divorced: "2003",
      }
    ),
    family("pwPartner", "oliverBr", "katrinHo", null, ["finnHo"], {
      type: "partnership",
    }),
    family(
      "pwBlended",
      "stefanKr",
      "katrinHo",
      "20.5.2006",
      ["emmaKr", "paulKr"],
      {
        at: RO,
      }
    ),
    // Serial marriages
    family("sm1", "jMichaelR", "annaMKu", "14.2.1736", [
      "jGottfriedR",
      "annaRR",
      "mariaR",
    ]),
    family("sm2", "jMichaelR", "evaRLa", "9.10.1742", [
      "christianR",
      "johannaR",
      "carlR",
      "sophiaR",
    ]),
    family("sm3", "jMichaelR", "mariaEFi", "27.1.1756", [
      "gottlobR",
      "christianaR",
      "friedrichR",
    ]),
    family("sm4", "jMichaelR", "dorotheaSch", "5.5.1772"),
    // Divorce
    family(
      "dvFirst",
      "richardBa",
      "hedwigTh",
      "2.4.1910",
      ["erichBa", "ilseBa"],
      {
        at: L,
        divorced: "17.3.1921",
      }
    ),
    family(
      "dvSecondHim",
      "richardBa",
      "charlotteWe",
      "9.6.1923",
      ["guenterBa"],
      {
        at: L,
      }
    ),
    family(
      "dvSecondHer",
      "ottoFr",
      "hedwigTh",
      "11.10.1924",
      ["ruthFr", { key: "ilseBa", r1: "step" }],
      { at: L }
    ),
    // Wife's sister
    family(
      "ss0",
      "jakobWo",
      "annaMHa",
      "20.2.1810",
      ["katharinaWo", "mariaMWo"],
      {
        at: "hbChurch",
      }
    ),
    family(
      "ss1",
      "jGeorgBa",
      "katharinaWo",
      "5.5.1835",
      ["georgBa", "barbaraBa", "friederikeBa"],
      { at: "hbChurch" }
    ),
    family(
      "ss2",
      "jGeorgBa",
      "mariaMWo",
      "17.11.1846",
      ["jakobBa", "christineBa"],
      {
        at: "hbChurch",
      }
    ),
    // Partnership, then marriage
    family("pmPartner", "heinrichMo", "sophieFi", null, ["wilhelmFi"], {
      type: "unmarried",
    }),
    family(
      "pmMarriage",
      "friedrichPe",
      "sophieFi",
      "25.10.1867",
      ["annaPe", "karlPe"],
      {
        at: "fhChurch",
      }
    ),
  ],
  home: "oberlinda",
  persons: [
    person("stefanKr", "M", "Stefan", "Krüger", "3.6.1970", undefined, {
      at: FH,
      living: true,
      occ: "Schiffbauingenieur",
      parents: FH,
    }),
    person("tanjaAl", "F", "Tanja", "Albrecht", "19.1.1972", undefined, {
      at: RO,
      living: true,
    }),
    person("katrinHo", "F", "Katrin", "Hoffmann", "8.11.1974", undefined, {
      at: RO,
      living: true,
      names: [{ given: "Katrin", surname: "Krüger", type: "married" }],
      occ: "Lehrerin",
    }),
    person("oliverBr", "M", "Oliver", "Brandt", "27.4.1971", undefined, {
      at: RO,
      living: true,
    }),
    person("lukasKr", "M", "Lukas", "Krüger", "14.9.1996", undefined, {
      at: RO,
      living: true,
    }),
    person("marieKr", "F", "Marie", "Krüger", "2.3.1999", undefined, {
      at: RO,
      living: true,
    }),
    person("finnHo", "M", "Finn", "Hoffmann", "21.7.2001", undefined, {
      at: RO,
      living: true,
    }),
    person("emmaKr", "F", "Emma", "Krüger", "30.4.2007", undefined, {
      at: RO,
      living: true,
      priv: true,
    }),
    person("paulKr", "M", "Paul", "Krüger", "11.12.2010", undefined, {
      at: RO,
      living: true,
      priv: true,
    }),
    // Serial marriages
    person(
      "jMichaelR",
      "M",
      "Johann Michael",
      "Richter",
      "6.3.1712",
      "19.1.1789",
      {
        call: "Michael",
        occ: "Bauer und Gerichtsschöppe",
        parents: "oberlinda",
      }
    ),
    person("annaMKu", "F", "Anna Maria", "Kunze", "22.7.1715", "3.4.1741", {
      facts: [{ cause: "im Kindbett", label: "Todesursache", type: "custom" }],
      parents: "oberlinda",
    }),
    person(
      "jGottfriedR",
      "M",
      "Johann Gottfried",
      "Richter",
      "2.1.1737",
      "1801",
      {
        continues: "oberlinda",
      }
    ),
    person("annaRR", "F", "Anna Rosina", "Richter", "17.2.1739", "1796", {
      continues: "oberlinda",
    }),
    person("mariaR", "F", "Maria", "Richter", "28.3.1741", "9.4.1741"),
    person("evaRLa", "F", "Eva Rosina", "Lange", "1.9.1720", "12.6.1755", {
      parents: "oberlinda",
    }),
    person("christianR", "M", "Christian", "Richter", "30.8.1743", "1810", {
      continues: "oberlinda",
    }),
    person("johannaR", "F", "Johanna", "Richter", "4.5.1746", "21.9.1748"),
    person("carlR", "M", "Carl", "Richter", "13.7.1749", "2.2.1822"),
    person("sophiaR", "F", "Sophia", "Richter", "25.10.1752", "1820", {
      continues: "oberlinda",
    }),
    person(
      "mariaEFi",
      "F",
      "Maria Elisabeth",
      "Fiedler",
      "10.10.1730",
      "28.2.1771",
      {
        parents: "oberlinda",
      }
    ),
    person("gottlobR", "M", "Gottlob", "Richter", "19.12.1757", "1825", {
      continues: "oberlinda",
    }),
    person(
      "christianaR",
      "F",
      "Christiana",
      "Richter",
      "6.6.1760",
      "15.8.1761"
    ),
    person("friedrichR", "M", "Friedrich", "Richter", "1.3.1764", "1830"),
    person("dorotheaSch", "F", "Dorothea", "Schumann", "um 1735", "7.7.1801", {
      nameType: "married",
      names: [{ given: "Dorothea", surname: "Beyer", type: "maiden" }],
    }),
    // Divorce
    person("richardBa", "M", "Richard", "Baumann", "5.5.1885", "30.1.1960", {
      at: L,
      occ: "Prokurist",
    }),
    person("hedwigTh", "F", "Hedwig", "Thiele", "16.8.1888", "2.12.1972", {
      at: L,
    }),
    person("erichBa", "M", "Erich", "Baumann", "9.3.1911", "1994", { at: L }),
    person("ilseBa", "F", "Ilse", "Baumann", "23.6.1914", "2001", { at: L }),
    person("charlotteWe", "F", "Charlotte", "Wendt", "12.2.1896", "8.8.1980", {
      at: L,
    }),
    person("guenterBa", "M", "Günter", "Baumann", "1.5.1925", "2009", {
      at: L,
    }),
    person("ottoFr", "M", "Otto", "Franke", "20.10.1880", "4.4.1950", {
      at: L,
      occ: "Buchhalter",
    }),
    person("ruthFr", "F", "Ruth", "Franke", "7.7.1926", "2015", { at: L }),
    // Wife's sister
    person("jakobWo", "M", "Jakob", "Wolf", "3.3.1785", "12.12.1852", {
      at: HB,
      parents: HB,
    }),
    person("annaMHa", "F", "Anna Maria", "Haug", "9.9.1788", "1.6.1849", {
      at: HB,
      parents: HB,
    }),
    person(
      "katharinaWo",
      "F",
      "Katharina Barbara",
      "Wolf",
      "7.2.1813",
      "22.11.1845",
      {
        at: HB,
      }
    ),
    person(
      "mariaMWo",
      "F",
      "Maria Magdalena",
      "Wolf",
      "30.5.1818",
      "9.3.1890",
      {
        at: HB,
      }
    ),
    person("jGeorgBa", "M", "Johann Georg", "Bauer", "15.6.1810", "28.8.1880", {
      at: HB,
      call: "Georg",
      occ: "Wagner",
      parents: HB,
    }),
    person("georgBa", "M", "Georg", "Bauer", "19.4.1836", "1908", {
      at: HB,
      continues: HB,
    }),
    person("barbaraBa", "F", "Barbara", "Bauer", "2.8.1839", "14.1.1840", {
      at: HB,
    }),
    person("friederikeBa", "F", "Friederike", "Bauer", "11.5.1843", "1915", {
      at: HB,
    }),
    person("jakobBa", "M", "Jakob", "Bauer", "24.9.1847", "1919", {
      at: HB,
      continues: HB,
    }),
    person("christineBa", "F", "Christine", "Bauer", "6.12.1850", "1928", {
      at: HB,
    }),
    // Partnership, then marriage
    person(
      "sophieFi",
      "F",
      "Sophie Dorothea",
      "Fischer",
      "13.3.1840",
      "5.11.1912",
      {
        at: FH,
        call: "Sophie",
        parents: FH,
      }
    ),
    person("heinrichMo", "M", "Heinrich", "Möller", "8.1.1836", "nach 1863", {
      at: FH,
      occ: "Knecht",
    }),
    person("wilhelmFi", "M", "Wilhelm", "Fischer", "29.8.1862", "1934", {
      at: FH,
      continues: FH,
    }),
    person(
      "friedrichPe",
      "M",
      "Friedrich",
      "Peters",
      "17.7.1835",
      "20.2.1905",
      {
        at: FH,
        occ: "Büdner",
        parents: FH,
      }
    ),
    person("annaPe", "F", "Anna", "Peters", "3.9.1868", "1940", {
      at: FH,
      continues: FH,
    }),
    person("karlPe", "M", "Karl", "Peters", "22.11.1871", "1950", { at: FH }),
  ],
  topic: "patchwork",
};
