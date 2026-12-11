import { family, person } from "./dsl";
import type { ShowcaseModule } from "./dsl";

/*
 * The backbone of the tree: the Hartmann line from Oberlinda to today's
 * home person, with a cousin marriage on the way, plus the classic sources
 * of pedigree collapse in three other villages.
 */

const L = "leipzig";
const SV = "stveit";
const HB = "hirschbronn";
const RB = "rebenheim";

export const HOME_PERSON_KEY = "clara";

export const collapse: ShowcaseModule = {
  cases: [
    {
      demonstrates:
        "Home person of the project. Her great-great-grandparents were first cousins, so Johann Gottlob Hartmann and Christiane Uhlig fill four ancestor slots in generation 6 (implex).",
      expected:
        "implexStats(Clara, 8): generation 6 has fewer distinct ancestors than known slots.",
      id: "home-person",
      lookAt: "Fächer / Ahnentafel ab Clara, Zahlen „Ahnenschwund“",
      persons: ["clara", "thomas", "sabine"],
      title: "Home person with implex",
    },
    {
      demonstrates:
        "Marriage between first cousins: the fathers Friedrich August and Gustav Adolph are brothers.",
      expected: "Partner; zusätzlich Blutsverwandtschaft Cousine.",
      family: "hkCousins",
      id: "cousin-marriage",
      kinship: [
        { all: ["Cousine"], from: "emil", term: "Ehefrau", to: "annaH" },
      ],
      lookAt: "Verwandtschaft: Emil ↔ Anna; Stammbaum um Familie Hartmann",
      persons: ["emil", "annaH", "friedrichA", "gustavA"],
      title: "Cousin marriage",
    },
    {
      demonstrates:
        "A man marries the daughter of his elder brother (with dispensation).",
      expected: "Partner; zusätzlich Nichte.",
      family: "unMarriage",
      id: "uncle-niece",
      kinship: [
        { all: ["Nichte"], from: "nikolausW", term: "Ehefrau", to: "annaMW" },
      ],
      lookAt: "Verwandtschaft: Nikolaus ↔ Anna Maria Weber",
      persons: ["nikolausW", "annaMW", "matthiasW"],
      title: "Uncle–niece marriage",
    },
    {
      demonstrates:
        "Two brothers marry two sisters; their children are related through both parents.",
      expected: "Zwei Verwandtschaftslinien, jeweils Cousine.",
      id: "double-cousins",
      kinship: [
        {
          all: ["Cousine", "Cousine"],
          from: "wilhelmK",
          term: "Cousine",
          to: "karolineK",
        },
      ],
      lookAt: "Verwandtschaft: Wilhelm ↔ Karoline Keller (alle Wege)",
      persons: [
        "wilhelmK",
        "karolineK",
        "georgK",
        "jakobK2",
        "christinaS",
        "rosinaS",
      ],
      title: "Double first cousins",
    },
    {
      demonstrates:
        "Endogamous village cluster: sibling exchange between Mayr and Huber, a marriage of double cousins and a cousin marriage in the next generation. Franz Xaver has only 6 different great-grandparents in 8 slots, and the loss grows with every generation.",
      expected:
        "implexStats(Franz Xaver, 4): generation 3 → 8 known, 6 distinct.",
      id: "endogamy",
      lookAt: "Fächer ab Franz Xaver Mayr; Stammbaum Sankt Veit im Moos",
      persons: ["franzX", "michaelM", "ursulaG", "johannM", "annaHu"],
      title: "Endogamous village with several loops",
    },
  ],
  families: [
    // Hartmann backbone
    family("hk1", "jgH", "christianeU", "12.10.1830", [
      "wilhelmineH",
      "friedrichA",
      "carlHH",
      "gustavA",
      "ernstLH",
      "augusteHH",
    ]),
    family("hk2", "friedrichA", "emilieR", "24.5.1864", [
      "claraEH",
      "emil",
      "brunoH",
      "marthaH",
    ]),
    family("hk3", "gustavA", "augusteS", "7.11.1869", [
      "maxH",
      "annaH",
      "paulH",
    ]),
    family(
      "hkCousins",
      "emil",
      "annaH",
      "19.10.1895",
      ["elseH", "kurt", "hansH"],
      {
        at: L,
      }
    ),
    family("hk5", "kurt", "marthaS", "4.9.1926", ["giselaH", "werner"], {
      at: L,
    }),
    family("hk6", "werner", "ingridV", "12.5.1956", ["thomas", "petra"], {
      at: L,
    }),
    family("hk7", "thomas", "sabine", "6.7.1985", ["clara", "jonas"], {
      at: L,
    }),
    family("kl1", "helmutK", "ursulaB", "17.5.1958", ["andreasK", "sabine"], {
      at: "stuttgart",
    }),
    // Uncle and niece, Rebenheim
    family(
      "un1",
      "johannW",
      "katharinaSch",
      "8.2.1779",
      ["matthiasW", "nikolausW"],
      { at: "rbChurch" }
    ),
    family("un2", "matthiasW", "gertrudB", "20.11.1806", ["annaMW"], {
      at: "rbChurch",
    }),
    family("unMarriage", "nikolausW", "annaMW", "15.6.1830", ["jakobW"], {
      at: "rbChurch",
    }),
    // Double first cousins, Hirschbronn
    family("dc1", "jakobK", "annaBM", "3.5.1818", ["georgK", "jakobK2"], {
      at: "hbChurch",
    }),
    family(
      "dc2",
      "michaelS",
      "margarethaB",
      "11.2.1822",
      ["christinaS", "rosinaS"],
      { at: "hbChurch" }
    ),
    family("dc3", "georgK", "christinaS", "9.6.1846", ["wilhelmK"], {
      at: "hbChurch",
    }),
    family("dc4", "jakobK2", "rosinaS", "14.5.1850", ["karolineK"], {
      at: "hbChurch",
    }),
    // Endogamy, Sankt Veit im Moos
    family("en1", "mathiasM", "barbaraN", "9.1.1732", ["josefM", "theresiaM"], {
      at: "svChurch",
    }),
    family(
      "en2",
      "andreasHu",
      "elisabethSt",
      "6.2.1735",
      ["simonHu", "mariaHu"],
      {
        at: "svChurch",
      }
    ),
    family("en3", "josefM", "mariaHu", "22.1.1765", ["johannM", "katharinaM"], {
      at: "svChurch",
    }),
    family("en4", "simonHu", "theresiaM", "3.2.1767", ["annaHu"], {
      at: "svChurch",
    }),
    family("en5", "johannM", "annaHu", "28.1.1793", ["michaelM"], {
      at: "svChurch",
    }),
    family("en6", "georgG", "katharinaM", "11.2.1794", ["ursulaG"], {
      at: "svChurch",
    }),
    family("en7", "michaelM", "ursulaG", "7.2.1820", ["franzX"], {
      at: "svChurch",
    }),
  ],
  home: "oberlinda",
  persons: [
    person("jgH", "M", "Johann Gottlob", "Hartmann", "3.3.1802", "17.11.1871", {
      call: "Gottlob",
      occ: "Gutsbesitzer",
      parents: "oberlinda",
    }),
    person(
      "christianeU",
      "F",
      "Christiane Friederike",
      "Uhlig",
      "21.8.1808",
      "2.2.1880",
      {
        at: "niederlinda",
        call: "Christiane",
        diedAt: "oberlinda",
      }
    ),
    person("wilhelmineH", "F", "Wilhelmine", "Hartmann", "9.5.1832", "1899", {
      continues: "oberlinda",
    }),
    person(
      "friedrichA",
      "M",
      "Friedrich August",
      "Hartmann",
      "9.7.1835",
      "4.1.1902",
      {
        call: "August",
        occ: "Gutsbesitzer",
      }
    ),
    person("carlHH", "M", "Carl Heinrich", "Hartmann", "20.9.1837", "3.4.1838"),
    person(
      "gustavA",
      "M",
      "Gustav Adolph",
      "Hartmann",
      "1.4.1840",
      "9.9.1911",
      {
        call: "Gustav",
        occ: "Müller",
      }
    ),
    person("ernstLH", "M", "Ernst Louis", "Hartmann", "14.6.1843", "1907", {
      continues: "oberlinda",
    }),
    person(
      "augusteHH",
      "F",
      "Auguste Henriette",
      "Hartmann",
      "14.2.1846",
      "30.3.1921",
      {
        facts: [{ negated: true, type: "marriage" }],
      }
    ),
    person(
      "emilieR",
      "F",
      "Emilie Louise",
      "Richter",
      "15.2.1842",
      "30.6.1915",
      {
        names: [
          { given: "Emilie Louise", surname: "Hartmann", type: "married" },
        ],
        parents: "oberlinda",
      }
    ),
    person("claraEH", "F", "Clara Emilie", "Hartmann", "2.4.1865", "1938", {
      continues: "oberlinda",
    }),
    person("emil", "M", "Emil", "Hartmann", "12.6.1868", "8.3.1941", {
      diedAt: L,
      occ: "Kaufmann",
    }),
    person("brunoH", "M", "Bruno", "Hartmann", "22.8.1871", "1944", {
      continues: "oberlinda",
    }),
    person("marthaH", "F", "Martha", "Hartmann", "5.10.1874", "17.2.1875"),
    person(
      "augusteS",
      "F",
      "Auguste Pauline",
      "Hartmann",
      "3.12.1847",
      "11.5.1924",
      {
        at: "niederlinda",
        diedAt: "oberlinda",
        nameType: "married",
        names: [
          { given: "Auguste Pauline", surname: "Seifert", type: "maiden" },
        ],
      }
    ),
    person("maxH", "M", "Max", "Hartmann", "30.9.1870", "1935", {
      continues: "oberlinda",
    }),
    person("annaH", "F", "Anna", "Hartmann", "2.10.1872", "14.12.1950", {
      diedAt: L,
    }),
    person("paulH", "M", "Paul", "Hartmann", "18.3.1875", "1949", {
      continues: "oberlinda",
    }),
    person("elseH", "F", "Else", "Hartmann", "7.8.1896", "1978", {
      at: L,
      continues: "oberlinda",
    }),
    person("kurt", "M", "Kurt", "Hartmann", "11.2.1899", "23.5.1971", {
      at: L,
      occ: "Buchhändler",
    }),
    person("hansH", "M", "Hans", "Hartmann", "3.11.1902", "1980", {
      at: L,
      continues: "oberlinda",
    }),
    person("marthaS", "F", "Martha", "Seidel", "6.6.1903", "12.1.1989", {
      diedAt: L,
      parents: "oberlinda",
      names: [{ given: "Martha", surname: "Hartmann", type: "married" }],
    }),
    person("giselaH", "F", "Gisela", "Hartmann", "15.10.1927", "2014", {
      at: L,
      continues: "oberlinda",
    }),
    person("werner", "M", "Werner", "Hartmann", "28.1.1930", "5.10.2011", {
      at: L,
      occ: "Maschinenbauingenieur",
    }),
    person("ingridV", "F", "Ingrid", "Vogt", "9.9.1934", "21.4.2020", {
      at: "fischerhagen",
      diedAt: L,
      names: [{ given: "Ingrid", surname: "Hartmann", type: "married" }],
      parents: "fischerhagen",
    }),
    person("thomas", "M", "Thomas", "Hartmann", "17.3.1958", undefined, {
      at: L,
      living: true,
      occ: "Architekt",
    }),
    person("petra", "F", "Petra", "Hartmann", "4.4.1961", undefined, {
      at: L,
      living: true,
    }),
    person("sabine", "F", "Sabine", "Keller", "30.11.1961", undefined, {
      at: "stuttgart",
      living: true,
      names: [{ given: "Sabine", surname: "Hartmann", type: "married" }],
      occ: "Ärztin",
    }),
    person("clara", "F", "Clara", "Hartmann", "14.5.1988", undefined, {
      at: L,
      living: true,
      occ: "Historikerin",
    }),
    person("jonas", "M", "Jonas", "Hartmann", "2.9.1991", undefined, {
      at: L,
      living: true,
    }),
    person("helmutK", "M", "Helmut", "Keller", "8.7.1932", "19.3.2015", {
      at: HB,
      diedAt: "stuttgart",
      parents: HB,
    }),
    person("ursulaB", "F", "Ursula", "Brenner", "25.2.1936", undefined, {
      at: HB,
      living: true,
    }),
    person("andreasK", "M", "Andreas", "Keller", "1.6.1959", undefined, {
      at: "stuttgart",
      living: true,
    }),
    // Uncle and niece
    person("johannW", "M", "Johann", "Weber", "4.4.1752", "9.12.1818", {
      at: RB,
      occ: "Winzer",
      parents: RB,
    }),
    person(
      "katharinaSch",
      "F",
      "Katharina",
      "Schmitz",
      "17.9.1756",
      "2.3.1822",
      {
        at: RB,
        parents: RB,
      }
    ),
    person("matthiasW", "M", "Matthias", "Weber", "30.1.1780", "5.5.1851", {
      at: RB,
      occ: "Winzer",
    }),
    person("nikolausW", "M", "Nikolaus", "Weber", "6.12.1792", "14.8.1860", {
      at: RB,
      occ: "Küfer",
    }),
    person("gertrudB", "F", "Gertrud", "Becker", "2.2.1784", "19.10.1840", {
      at: RB,
      parents: RB,
    }),
    person("annaMW", "F", "Anna Maria", "Weber", "11.3.1808", "27.7.1871", {
      at: RB,
    }),
    person("jakobW", "M", "Jakob", "Weber", "9.9.1832", "1901", {
      at: RB,
      continues: RB,
    }),
    // Double first cousins
    person("jakobK", "M", "Jakob", "Keller", "12.1.1790", "3.3.1861", {
      at: HB,
      occ: "Bauer",
      parents: HB,
    }),
    person("annaBM", "F", "Anna Barbara", "Maier", "8.8.1795", "21.12.1859", {
      at: HB,
      parents: HB,
    }),
    person(
      "georgK",
      "M",
      "Georg Friedrich",
      "Keller",
      "25.2.1820",
      "6.6.1889",
      {
        at: HB,
        call: "Georg",
      }
    ),
    person(
      "jakobK2",
      "M",
      "Johann Jakob",
      "Keller",
      "17.4.1823",
      "30.10.1894",
      {
        at: HB,
        call: "Jakob",
      }
    ),
    person("michaelS", "M", "Michael", "Schäfer", "19.10.1795", "8.1.1866", {
      at: HB,
      occ: "Schäfer",
      parents: HB,
    }),
    person("margarethaB", "F", "Margaretha", "Bauer", "1.5.1799", "14.4.1870", {
      at: HB,
      parents: HB,
    }),
    person("christinaS", "F", "Christina", "Schäfer", "3.3.1824", "12.9.1892", {
      at: HB,
    }),
    person("rosinaS", "F", "Rosina", "Schäfer", "28.6.1827", "2.2.1901", {
      at: HB,
    }),
    person("wilhelmK", "M", "Wilhelm", "Keller", "14.8.1848", "1920", {
      at: HB,
      continues: HB,
    }),
    person("karolineK", "F", "Karoline", "Keller", "5.1.1852", "1931", {
      at: HB,
      continues: HB,
    }),
    // Endogamy
    person("mathiasM", "M", "Mathias", "Mayr", "24.2.1705", "13.6.1771", {
      at: SV,
      names: [
        { given: "Matthias", language: "la", surname: "Mayr", type: "variant" },
        { given: "Mathias", surname: "Mair", type: "variant" },
        { given: "Mathias", surname: "Meier", type: "variant" },
        { given: "Mathias", surname: "Mayer", type: "variant" },
        { given: "Mathes", surname: "Meyr", type: "variant" },
      ],
      occ: "Bauer zu Moos",
      parents: SV,
    }),
    person("barbaraN", "F", "Barbara", "", "um 1710", "4.11.1775", {
      at: SV,
    }),
    person("andreasHu", "M", "Andreas", "Huber", "30.11.1708", "2.2.1779", {
      at: SV,
      occ: "Wirt",
      parents: SV,
    }),
    person(
      "elisabethSt",
      "F",
      "Elisabeth",
      "Stadler",
      "19.11.1712",
      "8.8.1780",
      {
        at: SV,
        parents: SV,
      }
    ),
    person("josefM", "M", "Josef", "Mayr", "19.3.1738", "1.1.1804", {
      at: SV,
      names: [
        { given: "Josephus", language: "la", surname: "Mayr", type: "variant" },
      ],
    }),
    person("theresiaM", "F", "Theresia", "Mayr", "15.10.1742", "9.5.1799", {
      at: SV,
    }),
    person("simonHu", "M", "Simon", "Huber", "28.10.1739", "12.12.1806", {
      at: SV,
    }),
    person("mariaHu", "F", "Maria", "Huber", "8.9.1741", "20.3.1802", {
      at: SV,
      names: [{ given: "Maria", surname: "Huberin", type: "variant" }],
    }),
    person("johannM", "M", "Johann", "Mayr", "24.6.1768", "7.7.1831", {
      at: SV,
      names: [
        { given: "Joannes", language: "la", surname: "Mayr", type: "variant" },
      ],
    }),
    person("katharinaM", "F", "Katharina", "Mayr", "25.11.1770", "3.3.1835", {
      at: SV,
    }),
    person("annaHu", "F", "Anna", "Huber", "26.7.1771", "18.1.1840", {
      at: SV,
    }),
    person("georgG", "M", "Georg", "Gruber", "23.4.1765", "30.9.1828", {
      at: SV,
      parents: SV,
    }),
    person("michaelM", "M", "Michael", "Mayr", "29.9.1795", "11.11.1862", {
      at: SV,
    }),
    person("ursulaG", "F", "Ursula", "Gruber", "21.10.1798", "5.5.1869", {
      at: SV,
    }),
    person("franzX", "M", "Franz Xaver", "Mayr", "3.12.1822", "1895", {
      at: SV,
      call: "Xaver",
      continues: SV,
    }),
  ],
  topic: "collapse",
};
