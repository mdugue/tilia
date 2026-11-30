import type { Rng } from "../kit/prng";
import type { Culture } from "../model";

/*
 * Name and occupation pools by culture, era and sex. Each era list is only
 * a sample of what was common; the generator mixes compound names
 * ("Johann Gottlieb", called Gottlieb) into the older German eras.
 */

export type { Culture } from "../model";
export type Confession = "lutheran" | "catholic";
export type BinarySex = "M" | "F";

interface EraNames {
  /** First year (of birth) this list applies to. */
  from: number;
  M: readonly string[];
  F: readonly string[];
}

const split = (list: string): string[] => list.split(" ");

const GERMAN: readonly EraNames[] = [
  {
    F: split(
      "Anna Maria Rosina Elisabeth Catharina Margaretha Barbara Dorothea Christina Sabina Regina Ursula Eva Susanna Magdalena Sophia Justina Agnes"
    ),
    M: split(
      "Georg Christoph Michael Andreas Gottfried Christian Jacob Martin Peter Samuel Daniel Matthäus Caspar Melchior Tobias Elias Friedrich Heinrich"
    ),
    from: 0,
  },
  {
    F: split(
      "Christiane Friederike Wilhelmine Henriette Caroline Auguste Amalie Johanne Louise Emilie Pauline Sophie Ernestine Juliane Charlotte Therese Bertha Rosine"
    ),
    M: split(
      "Friedrich Wilhelm Carl August Heinrich Gottlieb Gottlob Ernst Ferdinand Louis Gustav Hermann Eduard Julius Franz Adolph Robert Traugott Moritz"
    ),
    from: 1780,
  },
  {
    F: split(
      "Anna Martha Emma Frieda Clara Elsa Hedwig Gertrud Minna Ida Helene Margarethe Erna Else Olga Selma Lina Marie Bertha Charlotte"
    ),
    M: split(
      "Paul Max Otto Emil Hermann Richard Arthur Bruno Kurt Walter Erich Fritz Willy Alfred Oskar Hugo Georg Karl Hans Ernst"
    ),
    from: 1870,
  },
  {
    F: split(
      "Ursula Ingrid Helga Gisela Renate Christa Erika Ilse Inge Waltraud Brigitte Karin Monika Gerda Hannelore Edith Anneliese Elfriede"
    ),
    M: split(
      "Hans Günter Horst Werner Heinz Helmut Gerhard Klaus Dieter Manfred Jürgen Wolfgang Peter Rolf Siegfried Joachim Karl-Heinz Rudolf"
    ),
    from: 1925,
  },
  {
    F: split(
      "Sabine Petra Susanne Birgit Andrea Kerstin Claudia Heike Martina Anja Katrin Nicole Stefanie Tanja Silke Antje Julia Sandra"
    ),
    M: split(
      "Thomas Michael Andreas Stefan Frank Jörg Uwe Torsten Matthias Christian Markus Sven Martin Alexander Daniel Jens Oliver Ralf"
    ),
    from: 1960,
  },
  {
    F: split(
      "Lena Laura Anna Marie Sophie Lea Hannah Emma Mia Johanna Clara Leonie Julia Sarah Lisa Emilia Charlotte Nele"
    ),
    M: split(
      "Lukas Jonas Leon Paul Finn Felix Maximilian Elias Noah Ben Tim Jan Niklas Moritz Luca David Jannik Emil"
    ),
    from: 1990,
  },
];

/** Mixed into the German lists for Catholic parishes before 1900. */
const CATHOLIC: Record<BinarySex, readonly string[]> = {
  F: split(
    "Maria Theresia Kreszenz Walburga Notburga Katharina Franziska Monika Apollonia Viktoria"
  ),
  M: split(
    "Joseph Franz Alois Sebastian Korbinian Simon Mathias Anton Leonhard Ignaz Xaver Vitus"
  ),
};

const AMERICAN: readonly EraNames[] = [
  {
    F: split(
      "Mary Anna Emma Minnie Louise Bertha Clara Ida Lena Amelia Caroline Augusta"
    ),
    M: split(
      "John William Henry Charles George Frederick Louis Edward Albert Herman August Frank"
    ),
    from: 0,
  },
  {
    F: split(
      "Dorothy Helen Margaret Ruth Mildred Evelyn Betty Lois Shirley Marion"
    ),
    M: split(
      "Robert James Walter Harold Raymond Arthur Donald Richard Kenneth Earl"
    ),
    from: 1900,
  },
  {
    F: split(
      "Linda Susan Karen Deborah Lisa Jennifer Julie Amy Kimberly Nancy"
    ),
    M: split("David Michael Mark Steven Jeffrey Scott Brian Kevin Gary Thomas"),
    from: 1950,
  },
  {
    F: split("Emily Ashley Madison Hannah Olivia Abigail Megan Chloe"),
    M: split("Tyler Jacob Ryan Ethan Logan Mason Austin Dylan"),
    from: 1990,
  },
];

const BRAZILIAN: readonly EraNames[] = [
  {
    F: split(
      "Maria Catharina Elisabetha Margarida Carolina Luiza Guilhermina Christina Bárbara Anna"
    ),
    M: split(
      "João Pedro Jacob Felipe Guilherme Henrique Carlos Germano Frederico Adão"
    ),
    from: 0,
  },
  {
    F: split("Hilda Olga Irma Selma Edith Wilma Nelly Lúcia Ilse Erna"),
    M: split("José Arnaldo Alfredo Osvaldo Erno Waldemar Lothar Egon Arno Ivo"),
    from: 1900,
  },
  {
    F: split(
      "Ana Cláudia Fernanda Juliana Patrícia Camila Larissa Beatriz Mariana Letícia"
    ),
    M: split(
      "Marcelo Paulo Ricardo Fernando Rodrigo Gustavo Rafael Lucas Mateus Gabriel"
    ),
    from: 1960,
  },
];

const BY_CULTURE: Record<Culture, readonly EraNames[]> = {
  br: BRAZILIAN,
  de: GERMAN,
  us: AMERICAN,
};

const eraOf = (eras: readonly EraNames[], year: number): EraNames => {
  let [match] = eras;
  for (const era of eras) {
    if (era.from <= year) {
      match = era;
    }
  }
  if (!match) {
    throw new Error("No name list for this culture");
  }
  return match;
};

const COMPOUND_FIRST: Record<BinarySex, readonly string[]> = {
  F: ["Anna", "Maria", "Johanna", "Eva"],
  M: ["Johann", "Johann", "Hans", "Carl"],
};

const COMPOUND_UNTIL = 1870;
const COMPOUND_CHANCE = 0.55;
const CATHOLIC_UNTIL = 1900;
const CATHOLIC_CHANCE = 0.45;

export interface GivenName {
  given: string;
  /** The name in daily use, when it is not the first given name. */
  callName?: string;
}

export interface NameContext {
  culture: Culture;
  confession: Confession;
  sex: BinarySex;
  year: number;
}

export const pickGiven = (rng: Rng, context: NameContext): GivenName => {
  const { culture, confession, sex, year } = context;
  const isOldCatholic =
    culture === "de" && confession === "catholic" && year < CATHOLIC_UNTIL;
  const pool =
    isOldCatholic && rng.chance(CATHOLIC_CHANCE)
      ? CATHOLIC[sex]
      : eraOf(BY_CULTURE[culture], year)[sex];
  const name = rng.pick(pool);
  const isCompound =
    culture === "de" && year < COMPOUND_UNTIL && rng.chance(COMPOUND_CHANCE);
  if (!isCompound) {
    return { given: name };
  }
  const first = rng.pick(COMPOUND_FIRST[sex]);
  return first === name
    ? { given: name }
    : { callName: name, given: `${first} ${name}` };
};

const LATIN: ReadonlyMap<string, string> = new Map([
  ["Johann", "Joannes"],
  ["Hans", "Joannes"],
  ["Georg", "Georgius"],
  ["Joseph", "Josephus"],
  ["Josef", "Josephus"],
  ["Franz", "Franciscus"],
  ["Anton", "Antonius"],
  ["Sebastian", "Sebastianus"],
  ["Leonhard", "Leonardus"],
  ["Peter", "Petrus"],
  ["Jacob", "Jacobus"],
  ["Jakob", "Jacobus"],
  ["Mathias", "Matthias"],
  ["Michael", "Michael"],
  ["Simon", "Simon"],
  ["Alois", "Aloysius"],
  ["Ignaz", "Ignatius"],
  ["Xaver", "Xaverius"],
  ["Vitus", "Vitus"],
  ["Korbinian", "Corbinianus"],
  ["Andreas", "Andreas"],
  ["Christoph", "Christophorus"],
  ["Martin", "Martinus"],
  ["Caspar", "Casparus"],
  ["Katharina", "Catharina"],
  ["Elisabeth", "Elisabetha"],
  ["Kreszenz", "Crescentia"],
  ["Walburga", "Walburgis"],
  ["Franziska", "Francisca"],
  ["Margaretha", "Margaretha"],
  ["Theresia", "Theresia"],
  ["Maria", "Maria"],
  ["Anna", "Anna"],
  ["Barbara", "Barbara"],
  ["Ursula", "Ursula"],
  ["Magdalena", "Magdalena"],
]);

/** The church-Latin form of a given name ("Joannes Georgius"). */
export const latinise = (given: string): string =>
  given
    .split(" ")
    .map((part) => LATIN.get(part) ?? part)
    .join(" ");

const ENGLISH_SURNAMES: ReadonlyMap<string, string> = new Map([
  ["Müller", "Miller"],
  ["Schmidt", "Smith"],
  ["Schneider", "Snyder"],
  ["Krüger", "Kruger"],
  ["Fischer", "Fisher"],
  ["Möller", "Moller"],
  ["Schröder", "Schroeder"],
  ["Hartmann", "Hartman"],
  ["Naumann", "Newman"],
  ["Lange", "Lang"],
  ["Böhme", "Boehm"],
  ["Schäfer", "Shafer"],
  ["Bauer", "Bower"],
  ["Wolf", "Wolfe"],
  ["Maier", "Meyer"],
  ["Weber", "Weaver"],
  ["Klein", "Kline"],
  ["Braun", "Brown"],
  ["Koch", "Cook"],
  ["Zimmermann", "Carpenter"],
  ["Schumann", "Shoeman"],
  ["Pfeifer", "Piper"],
  ["Vogel", "Vogel"],
]);

/** The anglicised surname an emigrant family used, if it changed. */
export const anglicise = (surname: string): string =>
  ENGLISH_SURNAMES.get(surname) ?? surname;

const ENGLISH_GIVEN: ReadonlyMap<string, string> = new Map([
  ["Johann", "John"],
  ["Hans", "John"],
  ["Heinrich", "Henry"],
  ["Wilhelm", "William"],
  ["Friedrich", "Frederick"],
  ["Carl", "Charles"],
  ["Georg", "George"],
  ["Ludwig", "Louis"],
  ["Jacob", "Jacob"],
  ["Christian", "Christian"],
  ["Gottlieb", "Godlove"],
  ["Maria", "Mary"],
  ["Catharina", "Catherine"],
  ["Elisabeth", "Elizabeth"],
  ["Wilhelmine", "Minnie"],
  ["Friederike", "Frederica"],
  ["Johanne", "Joanna"],
  ["Christiane", "Christina"],
  ["Sophie", "Sophia"],
  ["Louise", "Louisa"],
]);

export const angliciseGiven = (given: string): string =>
  given
    .split(" ")
    .map((part) => ENGLISH_GIVEN.get(part) ?? part)
    .join(" ");

interface EraJobs {
  from: number;
  M: readonly string[];
  F: readonly string[];
}

const commaSplit = (list: string): string[] => list.split(", ");

const GERMAN_JOBS: readonly EraJobs[] = [
  {
    F: commaSplit("Hebamme, Magd, Spinnerin, Näherin"),
    M: commaSplit(
      "Bauer, Halbhüfner, Häusler, Gärtner, Schmied, Leineweber, Schuhmacher, Müller, Zimmermann, Böttcher, Wagner, Schneider, Tagelöhner, Hirte, Schulmeister, Bäcker, Fleischer, Maurer, Gastwirt"
    ),
    from: 0,
  },
  {
    F: commaSplit("Hebamme, Dienstmagd, Näherin, Weberin, Wäscherin"),
    M: commaSplit(
      "Bauer, Gutsbesitzer, Häusler, Strumpfwirker, Weber, Fabrikarbeiter, Bergmann, Tischler, Sattler, Handelsmann, Lehrer, Chausseewärter, Schmied, Müller, Maurer, Schuhmacher, Böttcher"
    ),
    from: 1800,
  },
  {
    F: commaSplit(
      "Näherin, Dienstmädchen, Verkäuferin, Köchin, Lehrerin, Hebamme, Kontoristin, Schneiderin"
    ),
    M: commaSplit(
      "Schlosser, Eisenbahner, Lokomotivführer, Kaufmann, Buchhalter, Lehrer, Maschinenbauer, Postbeamter, Elektriker, Landwirt, Bäckermeister, Tischlermeister, Bergmann, Fabrikarbeiter, Schriftsetzer"
    ),
    from: 1880,
  },
  {
    F: commaSplit(
      "Krankenschwester, Erzieherin, Bankkauffrau, Ärztin, Lehrerin, Verwaltungsangestellte, Physiotherapeutin, Journalistin, Softwareentwicklerin, Apothekerin, Buchhändlerin"
    ),
    M: commaSplit(
      "Ingenieur, Informatiker, Bankkaufmann, Arzt, Lehrer, Elektriker, Mechatroniker, Architekt, Landwirt, Tischler, Polizist, Krankenpfleger, Busfahrer"
    ),
    from: 1950,
  },
];

const AMERICAN_JOBS: readonly EraJobs[] = [
  {
    F: commaSplit("seamstress, housekeeper, teacher, midwife"),
    M: commaSplit(
      "farmer, brewer, carpenter, blacksmith, storekeeper, cooper, miller, railroad worker, dairy farmer, teamster"
    ),
    from: 0,
  },
  {
    F: commaSplit("teacher, nurse, bookkeeper, librarian, software engineer"),
    M: commaSplit(
      "machinist, dairy farmer, engineer, accountant, truck driver, teacher, electrician, salesman, software engineer"
    ),
    from: 1920,
  },
];

const BRAZILIAN_JOBS: readonly EraJobs[] = [
  {
    F: commaSplit("costureira, parteira, professora"),
    M: commaSplit(
      "colono, ferreiro, comerciante, sapateiro, carpinteiro, moleiro"
    ),
    from: 0,
  },
  {
    F: commaSplit("professora, enfermeira, médica, engenheira, advogada"),
    M: commaSplit(
      "agricultor, comerciante, professor, médico, engenheiro, motorista"
    ),
    from: 1930,
  },
];

const JOBS: Record<Culture, readonly EraJobs[]> = {
  br: BRAZILIAN_JOBS,
  de: GERMAN_JOBS,
  us: AMERICAN_JOBS,
};

const ADULT_AGE = 22;

/** An occupation typical for someone born in `birthYear`. */
export const pickOccupation = (
  rng: Rng,
  culture: Culture,
  sex: BinarySex,
  birthYear: number
): string => {
  let [match] = JOBS[culture];
  for (const era of JOBS[culture]) {
    if (era.from <= birthYear + ADULT_AGE) {
      match = era;
    }
  }
  if (!match) {
    throw new Error("No occupation list for this culture");
  }
  return rng.pick(match[sex]);
};
