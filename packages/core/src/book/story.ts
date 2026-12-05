import type { Locale } from "../locale";
import type { TreeSnapshot } from "../snapshot";
import { capitalize } from "./dates";
import type { StoryLocale } from "./dates";
import { collectFacts } from "./facts";
import type { StoryFacts, StoryRef, UnionFacts } from "./facts";

export type { Happening } from "./facts";

/** One sentence and the footnotes that back it. */
export interface StorySentence {
  text: string;
  notes: number[];
}

export interface PersonStory {
  personId: string;
  /** Origin, life, end: each a paragraph of sentences; empty ones left out. */
  paragraphs: StorySentence[][];
  footnotes: string[];
  /** The language the story is written in. */
  locale: StoryLocale;
}

/**
 * Remembers which wording each kind of sentence used last, so two
 * neighbouring lives in a book never open the same way. The choice itself
 * is fixed by the person, so the same book comes out the same every time.
 */
export interface Variety {
  last: Map<string, number>;
}

export const createVariety = (): Variety => ({ last: new Map() });

const hash = (text: string): number => {
  let value = 2_166_136_261;
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.codePointAt(index) ?? 0;
    value = Math.imul(value, 16_777_619);
  }
  return Math.abs(value);
};

const pick = (
  variety: Variety,
  personId: string,
  kind: string,
  options: readonly string[]
): string => {
  const count = options.length;
  let index = hash(`${personId}:${kind}`) % count;
  if (count > 1 && variety.last.get(kind) === index) {
    index = (index + 1) % count;
  }
  variety.last.set(kind, index);
  return options[index] ?? "";
};

const withNumber = (ref: StoryRef): string =>
  ref.number === undefined ? ref.name : `${ref.name} (${ref.number})`;

/* ---------------------------------------------------------------- German */

const DE_ORDINALS = [
  "",
  "erstes",
  "zweites",
  "drittes",
  "viertes",
  "fünftes",
  "sechstes",
  "siebtes",
  "achtes",
  "neuntes",
  "zehntes",
  "elftes",
  "zwölftes",
];
const DE_COUNTS = [
  "kein",
  "ein",
  "zwei",
  "drei",
  "vier",
  "fünf",
  "sechs",
  "sieben",
  "acht",
  "neun",
  "zehn",
  "elf",
  "zwölf",
];
const DE_UNION_ORDINALS = ["", "erster", "zweiter", "dritter", "vierter"];

const EN_ORDINALS = [
  "",
  "first",
  "second",
  "third",
  "fourth",
  "fifth",
  "sixth",
  "seventh",
  "eighth",
  "ninth",
  "tenth",
  "eleventh",
  "twelfth",
];
const EN_COUNTS = [
  "no",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
];

const word = (table: readonly string[], value: number): string =>
  table[value] ?? String(value);

interface Voice {
  /** "er", "sie", or the name where the sex is not known. */
  subject: string;
  /** "ihn" / "sie" / "him" / "her". */
  object: string;
  /** "seinen" / "ihren", "his" / "her". */
  possessive: string;
}

const deVoice = (self: StoryRef): Voice => {
  if (self.sex === "M") {
    return { object: "ihn", possessive: "seinen", subject: "er" };
  }
  if (self.sex === "F") {
    return { object: "sie", possessive: "ihren", subject: "sie" };
  }
  return { object: self.short, possessive: "den", subject: self.short };
};

const enVoice = (self: StoryRef): Voice => {
  if (self.sex === "M") {
    return { object: "him", possessive: "his", subject: "he" };
  }
  if (self.sex === "F") {
    return { object: "her", possessive: "her", subject: "she" };
  }
  return {
    object: self.short,
    possessive: `${self.short}'s`,
    subject: self.short,
  };
};

const join = (...parts: (string | null | undefined | false)[]): string =>
  parts
    .filter(
      (part) =>
        part !== null && part !== undefined && part !== false && part !== ""
    )
    .join(" ");

const sentence = (text: string, notes: number[] = []): StorySentence => ({
  notes,
  text: `${capitalize(text.replaceAll(/\s+/gu, " ").trim())}.`,
});

interface Teller {
  origin: (facts: StoryFacts, choose: Choose) => StorySentence[];
  life: (facts: StoryFacts, choose: Choose) => StorySentence[];
  end: (facts: StoryFacts, choose: Choose) => StorySentence[];
}

type Choose = (kind: string, options: readonly string[]) => string;

/** Sentences that belong to a year: unions and moves, told in time. */
interface Timed {
  year: number | null;
  sentences: StorySentence[];
}

/** By year; an undated part stays after the part before it. */
const inOrder = (timed: readonly Timed[]): StorySentence[] => {
  let last = Number.NEGATIVE_INFINITY;
  return timed
    .map((part) => {
      last = part.year ?? last;
      return { ...part, key: last };
    })
    .toSorted((a, b) => a.key - b.key)
    .flatMap((part) => part.sentences);
};

const deIn = (place: string | null): string | null =>
  place ? `in ${place}` : null;

const deParents = (facts: StoryFacts): string | null => {
  const [first, second] = facts.parents;
  if (!first) {
    return null;
  }
  const names = second
    ? `${withNumber(first)} und ${withNumber(second)}`
    : withNumber(first);
  const rank = facts.siblingRank;
  if (!rank) {
    return `als Kind von ${names}`;
  }
  if (rank.of === 1) {
    return `als einziges Kind von ${names}`;
  }
  if (rank.rank === rank.of) {
    return `als jüngstes von ${word(DE_COUNTS, rank.of)} Kindern von ${names}`;
  }
  return `als ${word(DE_ORDINALS, rank.rank)} von ${word(DE_COUNTS, rank.of)} Kindern von ${names}`;
};

interface UnionTold {
  union: UnionFacts;
  spouse: string;
  voice: Voice;
  choose: Choose;
  /** "in zweiter Ehe" when there were several unions. */
  nth: string | null;
}

const deMarriage = (
  marriage: NonNullable<UnionFacts["marriage"]>,
  { spouse, voice, choose, nth }: UnionTold
): StorySentence => {
  const where = deIn(marriage.place);
  const age = marriage.age === null ? null : `mit ${marriage.age} Jahren`;
  return sentence(
    choose("marriage", [
      (age ?? nth)
        ? join(
            age ?? nth,
            "heiratete",
            voice.subject,
            marriage.date,
            where,
            spouse
          )
        : join(
            marriage.date ?? voice.subject,
            "heiratete",
            marriage.date ? voice.subject : null,
            where,
            spouse
          ),
      join(
        marriage.date ?? voice.subject,
        "heiratete",
        marriage.date ? voice.subject : null,
        nth,
        where,
        spouse
      ) +
        (age && marriage.date
          ? `, da war ${voice.subject} ${marriage.age}`
          : ""),
      nth
        ? join(
            marriage.date ?? "",
            "ging",
            voice.subject,
            where,
            `${voice.possessive === "seinen" ? "seine" : "ihre"} ${nth.replace("in ", "").replace("er Ehe", "e Ehe")} mit`,
            spouse,
            "ein"
          )
        : join(
            marriage.date ?? "",
            "schloss",
            voice.subject,
            where,
            "die Ehe mit",
            spouse
          ),
    ]),
    marriage.notes
  );
};

const deCohabitation = ({
  spouse,
  voice,
  choose,
  nth,
}: UnionTold): StorySentence =>
  sentence(
    choose("union", [
      join(nth, voice.subject, "war mit", spouse, "verbunden"),
      join(
        spouse,
        "war",
        nth
          ? `${voice.possessive === "seinen" ? "seine" : "ihre"} Partnerin oder Partner ${nth}`
          : `${voice.possessive === "seinen" ? "sein" : "ihr"} Lebensgefährte`
      ),
    ])
  );

/** ", die alle früh starben": the children who died young, if any. */
const deYoung = (union: UnionFacts): string => {
  if (union.diedYoung === 0) {
    return "";
  }
  if (union.diedYoung === union.children) {
    return union.children === 1
      ? ", das noch als Kleinkind starb"
      : ", die alle früh starben";
  }
  return union.diedYoung === 1
    ? ", von denen eines im Kindesalter starb"
    : `, von denen ${word(DE_COUNTS, union.diedYoung)} im Kindesalter starben`;
};

const deChildren = (
  union: UnionFacts,
  voice: Voice,
  choose: Choose
): StorySentence => {
  const count =
    union.children === 1
      ? "ein Kind"
      : `${word(DE_COUNTS, union.children)} Kinder`;
  const subjectPlural = union.spouse ? "das Paar" : voice.subject;
  return sentence(
    `${choose("children", [
      union.children === 1
        ? `Aus der Verbindung ging ein Kind hervor`
        : `Aus der Verbindung gingen ${count} hervor`,
      `${capitalize(subjectPlural)} bekam ${count}`,
      `Gemeinsam hatten sie ${count}`,
    ])}${deYoung(union)}`
  );
};

const deUnion = (
  facts: StoryFacts,
  union: UnionFacts,
  voice: Voice,
  choose: Choose
): StorySentence[] => {
  const result: StorySentence[] = [];
  const spouse = union.spouse ? withNumber(union.spouse) : null;
  const nth =
    facts.unions.length > 1
      ? `in ${word(DE_UNION_ORDINALS, union.ordinal)} Ehe`
      : null;
  if (spouse) {
    const told: UnionTold = { choose, nth, spouse, union, voice };
    result.push(
      union.marriage ? deMarriage(union.marriage, told) : deCohabitation(told)
    );
  }
  if (union.children > 0) {
    result.push(deChildren(union, voice, choose));
  }
  return result;
};

const CAPITAL = /^\p{Lu}/u;

/** "ein Jahr", "neun Jahre", "35 Jahre". */
const deYears = (years: number): string =>
  years === 1 ? "ein Jahr" : `${word(DE_COUNTS, years)} Jahre`;

/**
 * A cause of death as the tree has it: an illness reads "an Typhus", a
 * state ("gefallen", "ertrunken") is no illness and is said apart; a
 * soldier "fiel".
 */
const deCause = (
  text: string | null
): { cause: string | null; verb: string } => {
  if (!text) {
    return { cause: null, verb: "starb" };
  }
  if (text.toLowerCase() === "gefallen") {
    return { cause: null, verb: "fiel" };
  }
  const illness = CAPITAL.test(text);
  return { cause: illness ? `an ${text}` : `(${text})`, verb: "starb" };
};

const german: Teller = {
  end: (facts, choose) => {
    const voice = deVoice(facts.self);
    const result: StorySentence[] = [];
    if (facts.outlived) {
      const { spouse, year } = facts.outlived;
      const years = deYears(facts.outlived.years);
      result.push(
        sentence(
          choose("outlived", [
            `${spouse.short} starb bereits ${year}, ${voice.subject} überlebte ${spouse.sex === "F" ? "sie" : "ihn"} um ${years}`,
            `nach dem Tod von ${spouse.short} ${year} lebte ${voice.subject} noch ${years} als ${facts.self.sex === "F" ? "Witwe" : "Witwer"}`,
            `${years} lang lebte ${voice.subject} nach dem Tod von ${spouse.short} weiter`,
          ])
        )
      );
    }
    const { death } = facts;
    if (death && (death.date || death.place)) {
      const where = deIn(death.place);
      const age = death.age
        ? `${death.age.approximate ? "etwa " : ""}${death.age.years}`
        : null;
      const { cause, verb } = deCause(death.cause);
      const name = facts.outlived ? voice.subject : facts.self.short;
      result.push(
        sentence(
          choose("death", [
            join(
              name,
              verb,
              death.date,
              where,
              cause,
              age ? `im Alter von ${age} Jahren` : null
            ),
            join(death.date ?? "", verb, name, where, cause) +
              (age ? `, ${age} Jahre alt` : ""),
            join(
              name,
              verb === "starb" ? "verstarb" : verb,
              death.date,
              where,
              cause
            ) + (age ? `; ${voice.subject} wurde ${age} Jahre alt` : ""),
          ]),
          death.notes
        )
      );
    }
    if (facts.burial?.place) {
      result.push(
        sentence(
          choose("burial", [
            join(
              "beigesetzt wurde",
              voice.subject,
              facts.burial.date,
              deIn(facts.burial.place)
            ),
            join(
              voice.subject,
              "fand",
              facts.burial.date,
              deIn(facts.burial.place),
              "die letzte Ruhe"
            ),
          ]),
          facts.burial.notes
        )
      );
    }
    return result;
  },
  life: (facts, choose) => {
    const voice = deVoice(facts.self);
    const result: StorySentence[] = [];
    const [occupation, ...more] = facts.occupations;
    if (occupation) {
      const all =
        more.length > 0
          ? `${occupation}, später als ${more.join(" und ")}`
          : occupation;
      result.push(
        sentence(
          choose("occupation", [
            `${voice.subject} arbeitete als ${all}`,
            `${voice.possessive === "den" ? `${facts.self.short} verdiente den` : `${voice.subject} verdiente ${voice.possessive}`} Lebensunterhalt als ${all}`,
            `von Beruf war ${voice.subject} ${all}`,
          ])
        )
      );
    }
    const timed: Timed[] = [];
    for (const union of facts.unions) {
      timed.push({
        sentences: deUnion(facts, union, voice, choose),
        year: union.marriage?.year ?? null,
      });
    }
    for (const move of facts.moves) {
      const before = result.length;
      const when = move.date ?? "";
      if (move.kind === "emigration") {
        result.push(
          sentence(
            choose("emigration", [
              join(
                when,
                "verließ",
                voice.subject,
                "die Heimat in Richtung",
                move.place
              ),
              join(when, "wanderte", voice.subject, "nach", move.place, "aus"),
            ]),
            move.notes
          )
        );
      } else if (move.kind === "immigration") {
        result.push(
          sentence(
            join(when, "kam", voice.subject, "nach", move.place),
            move.notes
          )
        );
      } else {
        result.push(
          sentence(
            choose("residence", [
              join(when, "lebte", voice.subject, "in", move.place),
              join(when, "wohnte", voice.subject, "in", move.place),
              join(
                when,
                "ist",
                voice.subject,
                "in",
                move.place,
                "nachgewiesen"
              ),
            ]),
            move.notes
          )
        );
      }
      timed.push({ sentences: result.splice(before), year: move.year });
    }
    return [...result, ...inOrder(timed)];
  },
  origin: (facts, choose) => {
    const voice = deVoice(facts.self);
    const result: StorySentence[] = [];
    const { name } = facts.self;
    const parents = deParents(facts);
    const { birth } = facts;
    if (birth && (birth.date || birth.place)) {
      const where = deIn(birth.place);
      const tail = parents ? `, ${parents}` : "";
      result.push(
        sentence(
          choose("birth", [
            `${join(name, "kam", birth.date, where, "zur Welt")}${tail}`,
            `${join(name, "wurde", birth.date, where, "geboren")}${tail}`,
            `${join(birth.date ?? "geboren", birth.date ? `wurde ${name}` : name, where, birth.date ? "geboren" : null)}${tail}`,
          ]),
          birth.notes
        )
      );
    } else if (parents) {
      result.push(sentence(`${name} kam ${parents} zur Welt`));
    }
    const { baptism } = facts;
    if (baptism && (baptism.date || baptism.place)) {
      const where = deIn(baptism.place);
      const subject = birth ? voice.subject : name;
      result.push(
        sentence(
          choose("baptism", [
            join("getauft wurde", subject, baptism.date, where),
            join(subject, "wurde", baptism.date, where, "getauft"),
            join(baptism.date ?? "", "empfing", subject, where, "die Taufe"),
          ]) + (!birth && parents ? `, ${parents}` : ""),
          baptism.notes
        )
      );
    }
    return result;
  },
};

/* --------------------------------------------------------------- English */

const enIn = (place: string | null): string | null =>
  place ? `in ${place}` : null;

const enParents = (facts: StoryFacts): string | null => {
  const [first, second] = facts.parents;
  if (!first) {
    return null;
  }
  const names = second
    ? `${withNumber(first)} and ${withNumber(second)}`
    : withNumber(first);
  const rank = facts.siblingRank;
  if (!rank) {
    return `the child of ${names}`;
  }
  if (rank.of === 1) {
    return `the only child of ${names}`;
  }
  if (rank.rank === rank.of) {
    return `the youngest of ${word(EN_COUNTS, rank.of)} children of ${names}`;
  }
  return `the ${word(EN_ORDINALS, rank.rank)} of ${word(EN_COUNTS, rank.of)} children of ${names}`;
};

/** "the couple had three children, one of whom died in childhood". */
const enChildren = (
  union: UnionFacts,
  subject: string,
  choose: Choose
): StorySentence => {
  const count =
    union.children === 1
      ? "one child"
      : `${word(EN_COUNTS, union.children)} children`;
  const young =
    union.diedYoung === 0
      ? ""
      : `, ${word(EN_COUNTS, union.diedYoung)} of whom died in childhood`;
  return sentence(
    `${choose("children", [
      `${union.spouse ? "the couple" : subject} had ${count}`,
      `together they had ${count}`,
    ])}${young}`
  );
};

const english: Teller = {
  end: (facts, choose) => {
    const voice = enVoice(facts.self);
    const result: StorySentence[] = [];
    if (facts.outlived) {
      const { spouse, years, year } = facts.outlived;
      result.push(
        sentence(
          choose("outlived", [
            `${spouse.short} had died in ${year}; ${voice.subject} outlived ${spouse.sex === "F" ? "her" : "him"} by ${years} years`,
            `after ${spouse.short}'s death in ${year}, ${voice.subject} lived another ${years} years as a ${facts.self.sex === "F" ? "widow" : "widower"}`,
          ])
        )
      );
    }
    const { death } = facts;
    if (death && (death.date || death.place)) {
      const where = enIn(death.place);
      const age = death.age
        ? `${death.age.approximate ? "about " : ""}${death.age.years}`
        : null;
      const fallen = death.cause?.toLowerCase() === "gefallen";
      const cause = death.cause && !fallen ? `of ${death.cause}` : null;
      const name = facts.outlived ? voice.subject : facts.self.short;
      result.push(
        sentence(
          choose("death", [
            join(
              name,
              fallen ? "was killed in action" : "died",
              cause,
              death.date,
              where,
              age ? `at the age of ${age}` : null
            ),
            join(
              death.date ? `${death.date},` : null,
              name,
              fallen ? "was killed in action" : "died",
              cause,
              where
            ) + (age ? `, aged ${age}` : ""),
          ]),
          death.notes
        )
      );
    }
    if (facts.burial?.place) {
      result.push(
        sentence(
          join(
            voice.subject,
            "was buried",
            facts.burial.date,
            enIn(facts.burial.place)
          ),
          facts.burial.notes
        )
      );
    }
    return result;
  },
  life: (facts, choose) => {
    const voice = enVoice(facts.self);
    const result: StorySentence[] = [];
    const [occupation, ...more] = facts.occupations;
    if (occupation) {
      const all =
        more.length > 0
          ? `${occupation} and later as ${more.join(" and ")}`
          : occupation;
      result.push(
        sentence(
          choose("occupation", [
            `${voice.subject} worked as ${all}`,
            `${voice.subject} earned ${voice.possessive} living as ${all}`,
          ])
        )
      );
    }
    const timed: Timed[] = [];
    for (const union of facts.unions) {
      const before = result.length;
      const spouse = union.spouse ? withNumber(union.spouse) : null;
      const { marriage } = union;
      const nth =
        facts.unions.length > 1
          ? `in ${voice.possessive} ${word(EN_ORDINALS, union.ordinal)} marriage`
          : null;
      if (marriage && spouse) {
        const age = marriage.age === null ? null : `, aged ${marriage.age}`;
        result.push(
          sentence(
            choose("marriage", [
              join(
                voice.subject,
                "married",
                spouse,
                marriage.date,
                enIn(marriage.place)
              ) + (age ?? ""),
              join(
                marriage.date ? `${marriage.date},` : null,
                voice.subject,
                "married",
                spouse,
                enIn(marriage.place),
                nth
              ),
            ]),
            marriage.notes
          )
        );
      } else if (spouse) {
        result.push(
          sentence(join(voice.subject, "had a union with", spouse, nth))
        );
      }
      if (union.children > 0) {
        result.push(enChildren(union, voice.subject, choose));
      }
      timed.push({
        sentences: result.splice(before),
        year: union.marriage?.year ?? null,
      });
    }
    for (const move of facts.moves) {
      const before = result.length;
      const when = move.date ? `${move.date},` : null;
      if (move.kind === "emigration") {
        result.push(
          sentence(
            join(when, voice.subject, "emigrated to", move.place),
            move.notes
          )
        );
      } else if (move.kind === "immigration") {
        result.push(
          sentence(
            join(when, voice.subject, "arrived in", move.place),
            move.notes
          )
        );
      } else {
        result.push(
          sentence(
            choose("residence", [
              join(when, voice.subject, "lived in", move.place),
              join(when, voice.subject, "made a home in", move.place),
            ]),
            move.notes
          )
        );
      }
      timed.push({ sentences: result.splice(before), year: move.year });
    }
    return [...result, ...inOrder(timed)];
  },
  origin: (facts, choose) => {
    const voice = enVoice(facts.self);
    const result: StorySentence[] = [];
    const { name } = facts.self;
    const parents = enParents(facts);
    const { birth } = facts;
    if (birth && (birth.date || birth.place)) {
      const tail = parents ? `, ${parents}` : "";
      result.push(
        sentence(
          choose("birth", [
            `${join(name, "was born", birth.date, enIn(birth.place))}${tail}`,
            `${join(name, "came into the world", birth.date, enIn(birth.place))}${tail}`,
          ]),
          birth.notes
        )
      );
    } else if (parents) {
      result.push(sentence(`${name} was ${parents}`));
    }
    const { baptism } = facts;
    if (baptism && (baptism.date || baptism.place)) {
      result.push(
        sentence(
          join(
            birth ? voice.subject : name,
            "was baptised",
            baptism.date,
            enIn(baptism.place)
          ),
          baptism.notes
        )
      );
    }
    return result;
  },
};

const TELLERS: Record<StoryLocale, Teller> = { de: german, en: english };

export const storyLocaleOf = (locale: Locale): StoryLocale =>
  locale === "de" ? "de" : "en";

/**
 * A person's life as a few paragraphs of prose, built from what the tree
 * knows: no model, only facts, counts that follow from them ("the third of
 * seven children", "aged 67", "outlived him by 14 years") and several
 * wordings per kind of sentence, chosen per person and never the same as
 * the life told just before (`variety`).
 */
export const tellLife = (
  snapshot: TreeSnapshot,
  personId: string,
  options: {
    locale: Locale;
    numberOf?: (personId: string) => number | undefined;
    variety?: Variety;
  }
): PersonStory => {
  const locale = storyLocaleOf(options.locale);
  const facts = collectFacts(snapshot, personId, locale, options.numberOf);
  const variety = options.variety ?? createVariety();
  const choose: Choose = (kind, choices) =>
    pick(variety, personId, kind, choices);
  const teller = TELLERS[locale];
  const paragraphs = [
    teller.origin(facts, choose),
    teller.life(facts, choose),
    teller.end(facts, choose),
  ].filter((paragraph) => paragraph.length > 0);
  return { footnotes: facts.footnotes, locale, paragraphs, personId };
};
