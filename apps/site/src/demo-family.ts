/**
 * The persons of the small demo family of Urahn (Lindner, Brandt, Wolf)
 * that the companions of the lexicon draw, as `packages/core/src/demo/demo.ts`
 * holds them. The site has no packages, so the few facts it needs stand
 * here; `__tests__/demo-family.test.ts` holds them against the demo.
 */

/** How sure a year is, as the demo writes it: "um", "vor", "nach", "errechnet", "geschätzt". */
export type YearQualifier =
  | "about"
  | "before"
  | "after"
  | "calculated"
  | "estimated";

export interface DemoPerson {
  born?: number;
  bornQ?: YearQualifier;
  died?: number;
  diedQ?: YearQualifier;
  /** "zwischen `diedFrom` und `died`" */
  diedFrom?: number;
  given: string;
  /** The name a person was called by, where the demo knows one. */
  call?: string;
  sex: "F" | "M";
  surname: string;
}

export const DEMO_PERSONS = {
  ad: {
    born: 1733,
    call: "Dorothea",
    died: 1799,
    given: "Anna Dorothea",
    sex: "F",
    surname: "Lindner",
  },
  ak: { born: 1879, died: 1958, given: "Alfred", sex: "M", surname: "Kunze" },
  am: {
    born: 1860,
    bornQ: "about",
    given: "Anna Martha",
    sex: "F",
    surname: "Krause",
  },
  ar: {
    born: 1706,
    bornQ: "calculated",
    died: 1742,
    diedFrom: 1740,
    given: "Anna Rosina",
    sex: "F",
    surname: "Vogel",
  },
  aw: {
    born: 1788,
    call: "Wilhelm",
    died: 1857,
    given: "August Wilhelm",
    sex: "M",
    surname: "Lindner",
  },
  ca: {
    born: 1818,
    call: "August",
    died: 1889,
    given: "Carl August",
    sex: "M",
    surname: "Lindner",
  },
  cf: {
    born: 1744,
    died: 1812,
    given: "Carl Friedrich",
    sex: "M",
    surname: "Lindner",
  },
  cs: {
    born: 1735,
    bornQ: "about",
    died: 1795,
    given: "Christiana Sophia",
    sex: "F",
    surname: "Berger",
  },
  ct: {
    born: 1830,
    died: 1905,
    given: "Clara Therese",
    sex: "F",
    surname: "Neumann",
  },
  dw: { born: 1935, died: 2010, given: "Dieter", sex: "M", surname: "Wolf" },
  ea: {
    born: 1822,
    died: 1900,
    diedQ: "after",
    given: "Emilie Auguste",
    sex: "F",
    surname: "Lindner",
  },
  ek: {
    born: 1880,
    bornQ: "about",
    died: 1961,
    given: "Emma",
    sex: "F",
    surname: "Kretschmer",
  },
  em: {
    born: 1882,
    call: "Elsa",
    died: 1965,
    given: "Elsa Marie",
    sex: "F",
    surname: "Lindner",
  },
  fb: {
    born: 1879,
    died: 1945,
    given: "Friedrich Wilhelm",
    sex: "M",
    surname: "Brandt",
  },
  fe: { born: 1995, given: "Felix", sex: "M", surname: "Engelhardt" },
  fw: {
    born: 1791,
    died: 1870,
    given: "Friederike Wilhelmine",
    sex: "F",
    surname: "Lindner",
  },
  ge: {
    born: 1911,
    died: 1999,
    given: "Gertrud Elsa",
    sex: "F",
    surname: "Brandt",
  },
  gh: {
    born: 1728,
    died: 1788,
    diedQ: "after",
    given: "Georg Heinrich",
    sex: "M",
    surname: "Richter",
  },
  gp: { born: 1910, died: 1994, given: "Gerda", sex: "F", surname: "Pietsch" },
  ha: {
    born: 1794,
    died: 1849,
    given: "Henriette Amalie",
    sex: "F",
    surname: "Schubert",
  },
  hb: {
    born: 1908,
    call: "Hans",
    died: 1987,
    given: "Hans Friedrich",
    sex: "M",
    surname: "Brandt",
  },
  hl: { born: 1886, died: 1970, given: "Hedwig", sex: "F", surname: "Lorenz" },
  ho: {
    born: 1847,
    call: "Otto",
    died: 1921,
    given: "Hermann Otto",
    sex: "M",
    surname: "Lindner",
  },
  hp: { born: 1876, died: 1932, given: "Hugo", sex: "M", surname: "Pietsch" },
  im: {
    born: 1853,
    died: 1930,
    given: "Ida Marie",
    sex: "F",
    surname: "Hoffmann",
  },
  iw: {
    born: 1912,
    died: 2001,
    given: "Ilse Margarete",
    sex: "F",
    surname: "Winkler",
  },
  jc: {
    born: 1702,
    bornQ: "about",
    died: 1768,
    diedQ: "before",
    given: "Johann Christoph",
    sex: "M",
    surname: "Lindner",
  },
  jch: {
    born: 1761,
    died: 1763,
    given: "Johanna Christiana",
    sex: "F",
    surname: "Lindner",
  },
  je: { born: 1992, given: "Johanna", sex: "F", surname: "Engelhardt" },
  jg: {
    born: 1730,
    call: "Gottfried",
    died: 1801,
    given: "Johann Gottfried",
    sex: "M",
    surname: "Lindner",
  },
  jgl: {
    born: 1758,
    call: "Gottlieb",
    died: 1825,
    given: "Johann Gottlieb",
    sex: "M",
    surname: "Lindner",
  },
  jp: { born: 1940, died: 2019, given: "Jürgen", sex: "M", surname: "Peschel" },
  kb: { born: 1941, died: 2015, given: "Klaus", sex: "M", surname: "Brandt" },
  kw: {
    born: 1907,
    call: "Kurt",
    died: 1978,
    given: "Kurt Paul",
    sex: "M",
    surname: "Wolf",
  },
  lb: {
    born: 1824,
    died: 1851,
    given: "Louise Bertha",
    sex: "F",
    surname: "Franke",
  },
  me: {
    born: 1715,
    died: 1790,
    given: "Maria Elisabeth",
    sex: "F",
    surname: "Kühn",
  },
  me2: { born: 1963, given: "Martin", sex: "M", surname: "Engelhardt" },
  mr: {
    born: 1760,
    died: 1831,
    given: "Maria Rosina",
    sex: "F",
    surname: "Richter",
  },
  ms: { born: 1943, given: "Michael", sex: "M", surname: "Sommer" },
  mse: { born: 1882, died: 1945, given: "Martha", sex: "F", surname: "Seidel" },
  mw: { born: 1881, died: 1943, given: "Max", sex: "M", surname: "Winkler" },
  pr: {
    born: 1856,
    died: 1931,
    given: "Paul Richard",
    sex: "M",
    surname: "Lindner",
  },
  pw: { born: 1879, died: 1940, given: "Paul", sex: "M", surname: "Wolf" },
  rb: { born: 1938, given: "Renate", sex: "F", surname: "Brandt" },
  sp: { born: 1977, given: "Stefan", sex: "M", surname: "Peschel" },
  sw: { born: 1965, given: "Sabine", sex: "F", surname: "Wolf" },
  wh: {
    born: 1878,
    call: "Walter",
    died: 1916,
    given: "Walter Hermann",
    sex: "M",
    surname: "Lindner",
  },
  wk: {
    born: 1838,
    bornQ: "estimated",
    given: "Wilhelmine",
    sex: "F",
    surname: "Krause",
  },
} as const satisfies Readonly<Record<string, DemoPerson>>;

export type DemoKey = keyof typeof DEMO_PERSONS;

/** Whether a string is the key of a person of the demo family. */
export const isDemoKey = (key: string): key is DemoKey => key in DEMO_PERSONS;

export const demoPerson = (key: DemoKey): DemoPerson => DEMO_PERSONS[key];

/** Given name and surname, as the demo writes them. */
export const demoName = (key: DemoKey): string => {
  const person: DemoPerson = DEMO_PERSONS[key];
  return `${person.given} ${person.surname}`;
};

/**
 * Sabine Wolf's ahnentafel: every Kekulé number the demo fills. Johann
 * Christoph Lindner and Anna Rosina Vogel stand twice, because their
 * grandchildren married each other in 1785.
 */
export const SABINE_ANCESTORS: Readonly<Record<number, DemoKey>> = {
  1: "sw",
  2: "dw",
  3: "rb",
  4: "kw",
  5: "gp",
  6: "hb",
  7: "iw",
  8: "pw",
  9: "mse",
  10: "hp",
  11: "ek",
  12: "fb",
  13: "em",
  14: "mw",
  15: "hl",
  26: "ho",
  27: "im",
  52: "ca",
  53: "lb",
  104: "aw",
  105: "ha",
  208: "jgl",
  209: "mr",
  416: "jg",
  417: "cs",
  418: "gh",
  419: "ad",
  832: "jc",
  833: "ar",
  838: "jc",
  839: "ar",
};

/** The Kekulé numbers in Sabine's ahnentafel, in order. */
export const sabineNumbers = (): number[] =>
  Object.keys(SABINE_ANCESTORS)
    .map(Number)
    .toSorted((a, b) => a - b);

/** Every number a person of the demo has in Sabine's ahnentafel. */
export const numbersOf = (key: DemoKey): number[] =>
  sabineNumbers().filter((number) => SABINE_ANCESTORS[number] === key);

/** A child of a couple, with how it belongs to them. */
export interface DemoChild {
  key: DemoKey;
  /** Taken in by the couple, not born to them. */
  adopted?: boolean;
}

/** A couple of the demo, or a parent alone, with their children. */
export interface DemoFamily {
  children: readonly DemoChild[];
  partners: readonly DemoKey[];
}

/**
 * The families below Johann Christoph Lindner, the oldest Lindner of the
 * demo: everyone who descends from him, with the partners they married.
 */
export const LINDNER_FAMILIES: readonly DemoFamily[] = [
  { children: [{ key: "jg" }, { key: "ad" }], partners: ["jc", "ar"] },
  { children: [{ key: "cf" }], partners: ["jc", "me"] },
  { children: [{ key: "jgl" }, { key: "jch" }], partners: ["jg", "cs"] },
  { children: [{ key: "mr" }], partners: ["gh", "ad"] },
  { children: [{ key: "aw" }, { key: "fw" }], partners: ["jgl", "mr"] },
  { children: [{ key: "ca" }, { key: "ea" }], partners: ["aw", "ha"] },
  { children: [{ key: "ho" }], partners: ["ca", "lb"] },
  {
    children: [{ key: "pr" }, { adopted: true, key: "am" }],
    partners: ["ca", "ct"],
  },
  { children: [{ key: "wh" }, { key: "em" }], partners: ["ho", "im"] },
  { children: [{ key: "hb" }, { key: "ge" }], partners: ["fb", "em"] },
  { children: [{ key: "rb" }, { key: "kb" }], partners: ["hb", "iw"] },
  { children: [{ key: "sw" }], partners: ["dw", "rb"] },
  { children: [{ key: "sp" }], partners: ["jp", "rb"] },
  { children: [{ key: "je" }, { key: "fe" }], partners: ["me2", "sw"] },
];
