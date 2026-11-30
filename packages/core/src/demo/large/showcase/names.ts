import { family, person } from "./dsl";
import type { ShowcaseModule } from "./dsl";

/*
 * Names: noble title and particle, alias ("genannt"), religious name,
 * maiden / married names, call names, spelling variants, Latinised forms,
 * a person with a given name only and one with no name at all.
 */

const SV = "stveit";

export const names: ShowcaseModule = {
  cases: [
    {
      demonstrates:
        "Title as name prefix, particle „von“ as surname prefix, and a later name of type „nobility“ after the elevation to count (valid from 1810).",
      id: "noble-name",
      lookAt:
        "Person Freiherr Carl Wilhelm von Lindenau → Namen; Suche „Lindenau“",
      persons: ["carlVL", "sophieVT", "carolineVL"],
      title: "Noble title and particle",
    },
    {
      demonstrates:
        "Farm name as alias: Johann Heinrich Schulte „genannt Brinkmann“ (name type „aka“ plus nickname).",
      id: "alias",
      lookAt: "Person Johann Heinrich Schulte → Namen; Suche „Brinkmann“",
      persons: ["heinrichSchu"],
      title: "Alias (genannt-Name)",
    },
    {
      demonstrates:
        "A nun with her religious name (type „religious“, prefix „Sr.“, suffix „OSB“) next to the birth name.",
      id: "religious-name",
      lookAt: "Person Maria Theresia Huber → Namen",
      persons: ["theresiaHu"],
      title: "Religious name",
    },
    {
      demonstrates:
        "Married women: birth name primary plus married name (Emilie Louise Richter), and the reverse with an explicit maiden name (Auguste Pauline Hartmann geb. Seifert).",
      id: "married-maiden",
      lookAt:
        "Personen Emilie Louise Richter und Auguste Pauline Hartmann → Namen",
      persons: ["emilieR", "augusteS", "margareteSc"],
      title: "Married and maiden names",
    },
    {
      demonstrates:
        "The call name („Rufname“) is not the first given name: Johann Gottlob is called Gottlob, Friedrich August is called August.",
      id: "call-name",
      lookAt:
        "Person Johann Gottlob Hartmann → Kurzname in Listen und im Graph",
      persons: ["jgH", "friedrichA", "franzX"],
      title: "Call name differs from first given name",
    },
    {
      demonstrates:
        "One man, five spellings in the registers: Mayr, Mair, Meier, Mayer, Meyr – all recorded as name variants and found by the phonetic search.",
      id: "spelling-variants",
      lookAt: "Suche „Meier“ → findet Mathias Mayr; Person → Namen",
      persons: ["mathiasM"],
      title: "Spelling variants",
    },
    {
      demonstrates:
        "Latin register forms as variants with language „la“: Josephus, Joannes, Matthias; and the feminine surname form „Huberin“.",
      id: "latin-forms",
      lookAt: "Personen Josef und Johann Mayr, Maria Huber → Namen",
      persons: ["josefM", "johannM", "mariaHu"],
      title: "Latinised church-book forms",
    },
    {
      demonstrates: "A wife known by her given name only (no surname).",
      id: "given-only",
      lookAt: "Person Barbara (Ehefrau von Mathias Mayr)",
      persons: ["barbaraN"],
      title: "Person with only a given name",
    },
    {
      demonstrates:
        "A person without any name row: the stillborn child of the Seifert family.",
      id: "no-name",
      lookAt: "Personenliste → Eintrag ohne Namen",
      persons: ["sf15"],
      title: "Person with no name at all",
    },
  ],
  families: [
    family(
      "nbFamily",
      "carlVL",
      "sophieVT",
      "4.6.1788",
      ["carolineVL", "ottoVL"],
      {
        at: "olChurch",
      }
    ),
  ],
  home: "oberlinda",
  persons: [
    person("carlVL", "M", "Carl Wilhelm", "Lindenau", "9.11.1760", "2.2.1831", {
      at: "olManor",
      facts: [
        {
          date: "1790",
          place: "olManor",
          type: "title",
          value: "Erb-, Lehn- und Gerichtsherr auf Oberlinda",
        },
      ],
      names: [
        {
          call: "Carl",
          date: "ab 1810",
          given: "Carl Wilhelm",
          prefix: "Graf",
          surname: "Lindenau",
          surnamePrefix: "von",
          type: "nobility",
        },
      ],
      occ: "Rittergutsbesitzer",
      prefix: "Freiherr",
      surnamePrefix: "von",
    }),
    person(
      "sophieVT",
      "F",
      "Sophie Charlotte",
      "Tannfeld",
      "30.3.1767",
      "18.12.1840",
      {
        at: "dresden",
        diedAt: "olManor",
        names: [
          {
            given: "Sophie Charlotte",
            surname: "Lindenau",
            surnamePrefix: "von",
            type: "married",
          },
        ],
        surnamePrefix: "von",
      }
    ),
    person("carolineVL", "F", "Caroline", "Lindenau", "1.7.1790", "1862", {
      at: "olManor",
      surnamePrefix: "von",
    }),
    person(
      "ottoVL",
      "M",
      "Otto Heinrich",
      "Lindenau",
      "12.12.1793",
      "16.10.1813",
      {
        at: "olManor",
        cause: "gefallen in der Völkerschlacht",
        diedAt: "leipzig",
        surnamePrefix: "von",
      }
    ),
    person(
      "heinrichSchu",
      "M",
      "Johann Heinrich",
      "Schulte",
      "um 1765",
      "1834",
      {
        at: "westfalen",
        call: "Heinrich",
        diedAt: "rebenheim",
        names: [
          {
            given: "Johann Heinrich",
            nickname: "genannt Brinkmann",
            surname: "Brinkmann",
            type: "aka",
          },
        ],
        occ: "Kolon",
      }
    ),
    person(
      "theresiaHu",
      "F",
      "Maria Theresia",
      "Huber",
      "15.10.1830",
      "7.3.1904",
      {
        at: SV,
        call: "Theresia",
        diedAt: "frauenchiemsee",
        facts: [
          { date: "1852", place: "frauenchiemsee", type: "residence" },
          { type: "religion", value: "römisch-katholisch" },
        ],
        names: [
          {
            date: "ab 1853",
            given: "Maria Benedicta",
            prefix: "Sr.",
            suffix: "OSB",
            type: "religious",
          },
        ],
        occ: "Benediktinerin",
        parents: SV,
      }
    ),
  ],
  topic: "names",
};
