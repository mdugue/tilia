import { family, person } from "./dsl";
import type { ShowcaseContext, ShowcaseModule } from "./dsl";

/*
 * DELIBERATE data problems, so that the plausibility check has something
 * to find. Everything is confined to the fictional Irrgang family of
 * Niederlinda; nothing else in the tree may raise errors or warnings.
 */

const extras = (context: ShowcaseContext): void => {
  context.builder.addNote(
    { id: context.person("samuelIr"), kind: "person" },
    "Demo-Hinweis: Die Angaben zur Familie Irrgang widersprechen sich absichtlich, damit die Prüfung etwas zu zeigen hat (siehe docs/DEMO_FAMILIES.md)."
  );
};

export const PROBLEM_HOME = "niederlinda";

export const problems: ShowcaseModule = {
  cases: [
    {
      demonstrates: "Death (1785) recorded before the birth (1790).",
      expected: "Widerspruch birth_after_death.",
      id: "problem-birth-after-death",
      lookAt: "Prüfung → Widersprüche; Person Gottlieb Irrgang",
      persons: ["gottliebIr"],
      sanity: [{ code: "birth_after_death", persons: ["gottliebIr"] }],
      title: "Birth after death",
    },
    {
      demonstrates: "A mother aged 60 at the birth of her son.",
      expected: "Auffälligkeit mother_too_old.",
      id: "problem-mother-too-old",
      lookAt: "Prüfung → Auffälligkeiten; Familie Rosina Irrgang",
      persons: ["rosinaIr", "johannIr"],
      sanity: [{ code: "mother_too_old", persons: ["rosinaIr", "johannIr"] }],
      title: "Mother too old",
    },
    {
      demonstrates: "A bride who is twelve years old at her wedding.",
      expected: "Auffälligkeit marriage_too_young.",
      family: "irChildBride",
      id: "problem-marriage-at-12",
      lookAt: "Prüfung → Auffälligkeiten; Familie Töpfer/Irrgang",
      persons: ["annaIr", "carlToe"],
      sanity: [{ code: "marriage_too_young", persons: ["annaIr"] }],
      title: "Marriage at the age of 12",
    },
    {
      demonstrates: "A child born three years after the father's death.",
      expected: "Widerspruch child_after_father_death.",
      family: "irFirst",
      id: "problem-child-after-father",
      lookAt: "Prüfung → Widersprüche; Familie Samuel Irrgang",
      persons: ["benjaminIr", "samuelIr"],
      sanity: [
        {
          code: "child_after_father_death",
          persons: ["benjaminIr", "samuelIr"],
        },
      ],
      title: "Child born three years after the father's death",
    },
    {
      demonstrates: "Two children of one mother born four months apart.",
      expected: "Auffälligkeit sibling_too_close.",
      id: "problem-siblings-too-close",
      lookAt: "Prüfung → Auffälligkeiten; Person Eva Irrgang",
      persons: ["emilIr", "ernstIr", "evaIr"],
      sanity: [
        { code: "sibling_too_close", persons: ["emilIr", "ernstIr", "evaIr"] },
      ],
      title: "Siblings four months apart",
    },
    {
      demonstrates:
        "The same man entered twice from two sources with slightly different spelling and birth year.",
      expected: "Anregung duplicate_candidate.",
      id: "problem-duplicate",
      lookAt: "Prüfung → Anregungen → Mögliche Duplikate",
      persons: ["friedrichIr", "fridrichIr"],
      sanity: [
        { code: "duplicate_candidate", persons: ["friedrichIr", "fridrichIr"] },
      ],
      title: "Possible duplicate",
    },
  ],
  extras,
  families: [
    family("irFirst", "samuelIr", "mariaKue", "1730", ["benjaminIr"]),
    family("irRosina", null, "rosinaIr", null, ["johannIr"], {
      type: "unmarried",
    }),
    family("irSecond", "benjaminIr", "christianeIr", "1780", [
      "gottliebIr",
      "evaIr",
      "annaIr",
      "friedrichIr",
    ]),
    family("irChildBride", "carlToe", "annaIr", "3.6.1812"),
    family("irEva", null, "evaIr", null, ["ernstIr", "emilIr"], {
      type: "unmarried",
    }),
  ],
  home: PROBLEM_HOME,
  persons: [
    person("samuelIr", "M", "Samuel", "Irrgang", "1705", "1750", {
      offRecord: true,
      parents: PROBLEM_HOME,
    }),
    person("mariaKue", "F", "Maria", "Kühn", "1710", "1770", {
      offRecord: true,
    }),
    person("benjaminIr", "M", "Benjamin", "Irrgang", "1753", "1820", {
      offRecord: true,
    }),
    person("rosinaIr", "F", "Rosina", "Irrgang", "1700", "1775", {
      offRecord: true,
    }),
    person("johannIr", "M", "Johann", "Irrgang", "1760", "1830", {
      offRecord: true,
    }),
    person("christianeIr", "F", "Christiane", "Irrgang", "1758", "1825", {
      nameType: "married",
      offRecord: true,
    }),
    person("gottliebIr", "M", "Gottlieb", "Irrgang", "1790", "1785", {
      offRecord: true,
    }),
    person("evaIr", "F", "Eva", "Irrgang", "1795", "1860", {
      offRecord: true,
    }),
    person("annaIr", "F", "Anna", "Irrgang", "1.5.1800", "1870", {
      offRecord: true,
      plain: true,
    }),
    person(
      "friedrichIr",
      "M",
      "Johann Friedrich",
      "Irrgang",
      "14.3.1801",
      "1866",
      {
        offRecord: true,
        plain: true,
      }
    ),
    person("fridrichIr", "M", "Johan Fridrich", "Irgang", "1802", "1866", {
      offRecord: true,
    }),
    person("carlToe", "M", "Carl", "Töpfer", "1788", "1850", {
      offRecord: true,
    }),
    person("ernstIr", "M", "Ernst", "Irrgang", "10.1.1820", "1880", {
      offRecord: true,
      plain: true,
    }),
    person("emilIr", "M", "Emil", "Irrgang", "12.5.1820", "1885", {
      offRecord: true,
      plain: true,
    }),
  ],
  topic: "problems",
};
