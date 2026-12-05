import { capitalize } from "./dates";
import type { MoveFacts, StoryFacts, StoryRef, UnionFacts } from "./facts";
import { eventsInLife } from "./history";
import { inOrder, join, sentence, withNumber, word } from "./kit";
import type {
  Choose,
  Cover,
  StoryContext,
  StorySentence,
  Teller,
  Timed,
  Voice,
} from "./kit";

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

const deVoice = (self: StoryRef): Voice => {
  if (self.sex === "M") {
    return { object: "ihn", possessive: "seinen", subject: "er" };
  }
  if (self.sex === "F") {
    return { object: "sie", possessive: "ihren", subject: "sie" };
  }
  return { object: self.short, possessive: "den", subject: self.short };
};

/** "sein" / "ihr" before a neuter noun ("sein ganzes Leben"). */
const his = (self: StoryRef): string => {
  if (self.sex === "M") {
    return "sein";
  }
  return self.sex === "F" ? "ihr" : "das";
};

/** "ein Jahr", "neun Jahre", "35 Jahre". */
const deYears = (years: number): string =>
  years === 1 ? "ein Jahr" : `${word(DE_COUNTS, years)} Jahre`;

const deKids = (count: number): string =>
  count === 1 ? "ein Kind" : `${word(DE_COUNTS, count)} Kinder`;

const CAPITAL = /^\p{Lu}/u;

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

const deRank = (facts: StoryFacts): string | null => {
  const rank = facts.siblingRank;
  if (!rank) {
    return null;
  }
  if (rank.of === 1) {
    return "einziges Kind";
  }
  if (rank.rank === rank.of) {
    return `jüngste von ${word(DE_COUNTS, rank.of)} Kindern`;
  }
  return `${word(DE_ORDINALS, rank.rank).slice(0, -1)} von ${word(DE_COUNTS, rank.of)} Kindern`;
};

/** "drittes von fünf Kindern" after "als", "dritte" after "das". */
const strong = (rank: string): string =>
  rank === "einziges Kind" ? rank : rank.replace(" von ", "s von ");

/** ", als drittes von fünf Kindern von Emil Hartmann und Anna Seidel". */
const deParentsTail = (facts: StoryFacts): string | null => {
  const [first, second] = facts.parents;
  if (!first) {
    return null;
  }
  const names = second
    ? `${withNumber(first)} und ${withNumber(second)}`
    : withNumber(first);
  const rank = deRank(facts);
  return rank ? `als ${strong(rank)} von ${names}` : `als Kind von ${names}`;
};

/** "Sein Vater war Emil Hartmann, seine Mutter Anna Seidel." */
const deParentsApart = (
  facts: StoryFacts,
  voice: Voice
): StorySentence | null => {
  const father = facts.parents.find((parent) => parent.sex === "M");
  const mother = facts.parents.find((parent) => parent.sex === "F");
  if (!(father && mother)) {
    return null;
  }
  const own = voice.possessive === "seinen" ? "sein" : "ihr";
  const rank = deRank(facts);
  const second = rank
    ? `; ${voice.subject} war ${rank === "einziges Kind" ? "ihr einziges Kind" : `das ${rank}`}`
    : "";
  return sentence(
    `${own} Vater war ${withNumber(father)}, ${own}e Mutter ${withNumber(mother)}${second}`
  );
};

/** " und wurde zwei Tage später getauft", when the baptism was soon after. */
const soonBaptised = (facts: StoryFacts): string | null => {
  const days = facts.baptismDays;
  const { baptism, birth } = facts;
  if (
    days === null ||
    days < 0 ||
    days > 14 ||
    !baptism ||
    (baptism.place && baptism.place !== birth?.place)
  ) {
    return null;
  }
  if (days === 0) {
    return "noch am selben Tag";
  }
  return days === 1 ? "am Tag darauf" : `${word(DE_COUNTS, days)} Tage später`;
};

/* ------------------------------------------------------------- opening */

interface Opening {
  kind: string;
  text: string;
  covers: Cover[];
}

const LONG_LIFE = 90;
const SHORT_LIFE = 35;
const CHILD_YEARS = 5;
const MANY_CHILDREN = 8;
const LONG_ALONE = 25;

const emigrationOpening = (facts: StoryFacts): Opening | null => {
  const move = facts.moves.find((candidate) => candidate.kind === "emigration");
  if (!move?.place) {
    return null;
  }
  const { name } = facts.self;
  return {
    covers: ["emigration"],
    kind: "emigration",
    text: move.date
      ? `${move.date} wagte ${name} den Schritt nach ${move.place}`
      : `${name} wagte den Schritt nach ${move.place}`,
  };
};

const ageOpening = (facts: StoryFacts, context: StoryContext): Opening[] => {
  const age = facts.death?.age;
  if (!age || age.approximate) {
    return [];
  }
  const { name } = facts.self;
  if (age.years >= LONG_LIFE) {
    return [
      {
        covers: ["age"],
        kind: "old",
        text: context.oldest
          ? `${name} wurde ${age.years} Jahre alt, älter als alle anderen in diesem Buch`
          : `${name} erreichte ein Alter von ${age.years} Jahren`,
      },
    ];
  }
  if (age.years < SHORT_LIFE && age.years >= CHILD_YEARS) {
    return [
      {
        covers: ["age"],
        kind: "young",
        text: `${name} wurde nur ${age.years} Jahre alt`,
      },
    ];
  }
  return [];
};

const childrenOpening = (facts: StoryFacts): Opening | null => {
  let children = 0;
  let young = 0;
  for (const union of facts.unions) {
    children += union.children;
    young += union.diedYoung;
  }
  if (children < MANY_CHILDREN) {
    return null;
  }
  const { name, sex } = facts.self;
  const count = word(DE_COUNTS, children);
  const lost =
    young === 0
      ? ""
      : `; ${young === 1 ? "eines" : word(DE_COUNTS, young)} davon ${young === 1 ? "starb" : "starben"} früh`;
  return {
    covers: ["children"],
    kind: "children",
    text:
      sex === "F"
        ? `${name} brachte ${count} Kinder zur Welt${lost}`
        : `${name} wurde Vater von ${count} Kindern${lost}`,
  };
};

const aloneOpening = (facts: StoryFacts): Opening | null => {
  const alone = facts.outlived;
  if (!alone || alone.years < LONG_ALONE) {
    return null;
  }
  const { name, sex } = facts.self;
  return {
    covers: ["outlived"],
    kind: "alone",
    text: `${capitalize(deYears(alone.years))} lang lebte ${name} nach dem Tod von ${alone.spouse.short} als ${sex === "F" ? "Witwe" : "Witwer"}`,
  };
};

/** Every event of the life in one place, and no move in between. */
const onePlace = (facts: StoryFacts): string | null => {
  const place = facts.birth?.place;
  if (!place || facts.death?.place !== place || facts.moves.length > 0) {
    return null;
  }
  const elsewhere = facts.unions.some(
    (union) => union.marriage?.place && union.marriage.place !== place
  );
  return elsewhere ? null : place;
};

const placeOpening = (facts: StoryFacts): Opening | null => {
  const place = onePlace(facts);
  if (!place) {
    return null;
  }
  return {
    covers: ["place"],
    kind: "place",
    text: `${facts.self.name} verbrachte ${his(facts.self)} ganzes Leben in ${place}`,
  };
};

const wayOpening = (facts: StoryFacts): Opening | null => {
  const from = facts.birth?.place;
  const to = facts.death?.place;
  if (!(from && to) || from === to) {
    return null;
  }
  return {
    covers: ["birthplace"],
    kind: "way",
    text: `Von ${from} führte ${facts.self.name}s Weg nach ${to}`,
  };
};

/**
 * The opening of a life: what sets it apart, said first. Which of the
 * openings that fit is chosen like any other wording, and "none" is always
 * one of them, so the lives of a book do not all start the same way.
 */
const deHook = (
  facts: StoryFacts,
  context: StoryContext
): StorySentence | null => {
  const openings = [
    emigrationOpening(facts),
    ...ageOpening(facts, context),
    childrenOpening(facts),
    aloneOpening(facts),
    placeOpening(facts),
    wayOpening(facts),
  ].filter((opening): opening is Opening => opening !== null);
  const [occupation, ...more] = facts.occupations;
  const role =
    occupation && more.length === 0 && facts.self.sex !== "U" && facts.birth
      ? occupation
      : null;
  // A life that stands out does not start without saying so.
  const strongKinds = new Set(["emigration", "old", "children"]);
  const standsOut = openings.some((opening) => strongKinds.has(opening.kind));
  const kinds = [
    ...(standsOut ? [] : ["none"]),
    ...openings.map((opening) => opening.kind),
    ...(role ? ["role"] : []),
  ];
  const kind = context.choose("opening", kinds);
  if (kind === "role" && role) {
    context.role = role;
    context.covered.add("occupation");
    return null;
  }
  const opening = openings.find((candidate) => candidate.kind === kind);
  if (!opening) {
    return null;
  }
  for (const cover of opening.covers) {
    context.covered.add(cover);
  }
  context.named = true;
  return sentence(opening.text);
};

/* --------------------------------------------------------------- unions */

interface UnionTold {
  spouse: string;
  voice: Voice;
  context: StoryContext;
  /** "in zweiter Ehe" when there were several unions. */
  nth: string | null;
}

const deMarriage = (
  marriage: NonNullable<UnionFacts["marriage"]>,
  { spouse, voice, context, nth }: UnionTold
): StorySentence => {
  const where = context.at(marriage.place);
  const age = marriage.age === null ? null : `mit ${marriage.age} Jahren`;
  return sentence(
    context.choose("marriage", [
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
  context,
  nth,
}: UnionTold): StorySentence =>
  sentence(
    context.choose("union", [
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
  const count = deKids(union.children);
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

/** "Seit 1956 war sie mit Werner Hartmann (4) verheiratet." */
const deToldWith = (
  union: UnionFacts,
  spouse: string,
  voice: Voice
): StorySentence => {
  const year = union.marriage?.year;
  return sentence(
    year
      ? `seit ${year} war ${voice.subject} mit ${spouse} verheiratet`
      : `${voice.subject} war mit ${spouse} verheiratet`
  );
};

const deUnion = (
  facts: StoryFacts,
  union: UnionFacts,
  voice: Voice,
  context: StoryContext
): StorySentence[] => {
  const result: StorySentence[] = [];
  const spouse = union.spouse ? withNumber(union.spouse) : null;
  if (spouse && union.spouse?.id === context.toldWith) {
    return [deToldWith(union, spouse, voice)];
  }
  const nth =
    facts.unions.length > 1
      ? `in ${word(DE_UNION_ORDINALS, union.ordinal)} Ehe`
      : null;
  if (spouse) {
    const told: UnionTold = { context, nth, spouse, voice };
    result.push(
      union.marriage ? deMarriage(union.marriage, told) : deCohabitation(told)
    );
  }
  if (union.children > 0 && !context.covered.has("children")) {
    result.push(deChildren(union, voice, context.choose));
  }
  return result;
};

/* ---------------------------------------------------------- the stories */

const deMove = (
  move: MoveFacts,
  voice: Voice,
  context: StoryContext
): StorySentence | null => {
  const when = move.date ?? "";
  const { choose } = context;
  // A move leaves the last place: "dort" must not point back past it.
  context.at(move.place);
  if (move.kind === "emigration") {
    if (context.covered.has("emigration")) {
      return null;
    }
    return sentence(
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
    );
  }
  if (move.kind === "immigration") {
    return sentence(
      join(when, "kam", voice.subject, "nach", move.place),
      move.notes
    );
  }
  return sentence(
    choose("residence", [
      join(when, "lebte", voice.subject, "in", move.place),
      join(when, "wohnte", voice.subject, "in", move.place),
      join(when, "ist", voice.subject, "in", move.place, "nachgewiesen"),
    ]),
    move.notes
  );
};

const deOccupation = (
  facts: StoryFacts,
  voice: Voice,
  choose: Choose
): StorySentence | null => {
  const [occupation, ...more] = facts.occupations;
  if (!occupation) {
    return null;
  }
  const all =
    more.length > 0
      ? `${occupation}, später als ${more.join(" und ")}`
      : occupation;
  if (facts.fatherOccupations.includes(occupation) && facts.self.sex === "M") {
    return sentence(
      choose("occupation-father", [
        `wie schon sein Vater arbeitete er als ${all}`,
        `er wurde ${occupation} wie sein Vater${more.length > 0 ? `, später ${more.join(" und ")}` : ""}`,
      ])
    );
  }
  return sentence(
    choose("occupation", [
      `${voice.subject} arbeitete als ${all}`,
      `${voice.possessive === "den" ? `${facts.self.short} verdiente den` : `${voice.subject} verdiente ${voice.possessive}`} Lebensunterhalt als ${all}`,
      `von Beruf war ${voice.subject} ${all}`,
    ])
  );
};

/** At most one event of history, set against the age the person had. */
const deHistory = (
  facts: StoryFacts,
  voice: Voice,
  context: StoryContext
): Timed | null => {
  const born = facts.birth?.year;
  if (!born) {
    return null;
  }
  const died = facts.death?.year ?? born + 80;
  const candidates = eventsInLife(born, died, facts.country);
  // Not every life is set against history, or it reads like a formula.
  if (
    candidates.length === 0 ||
    context.choose("history-told", ["yes", "no", "yes"]) === "no"
  ) {
    return null;
  }
  const chosen =
    candidates[context.history(candidates.map((item) => item.event.key))];
  if (!chosen) {
    return null;
  }
  const { age, event } = chosen;
  const aged = facts.self.sex === "F" ? "Jährige" : "Jähriger";
  const text = event.text.de;
  return {
    sentences: [
      sentence(
        context.choose("history", [
          `als ${text}, war ${voice.subject} ${age} Jahre alt`,
          `${voice.subject} war ${age}, als ${text}`,
          facts.self.sex === "U"
            ? `${voice.subject} war ${age} Jahre alt, als ${text}`
            : `als ${age}-${aged} erlebte ${voice.subject}, wie ${text}`,
        ])
      ),
    ],
    year: event.year,
  };
};

const deBirth = (
  facts: StoryFacts,
  voice: Voice,
  context: StoryContext,
  apart: boolean
): StorySentence | null => {
  const { birth } = facts;
  const parents = apart ? null : deParentsTail(facts);
  const tail = parents ? `, ${parents}` : "";
  const role = context.role
    ? `${facts.self.sex === "F" ? "die spätere" : "der spätere"} ${context.role} `
    : "";
  const name = context.named ? voice.subject : `${role}${facts.self.name}`;
  if (!(birth && (birth.date || birth.place))) {
    return parents ? sentence(`${name} kam ${parents} zur Welt`) : null;
  }
  const where = context.covered.has("birthplace")
    ? null
    : context.at(birth.place);
  const baptised = soonBaptised(facts);
  const andBaptised = baptised ? `und wurde ${baptised} getauft` : null;
  const born = context.choose("birth", [
    `${join(name, "kam", birth.date, where, "zur Welt", andBaptised)}${tail}`,
    `${join(name, "wurde", birth.date, where, "geboren", baptised ? `und ${baptised} getauft` : null)}${tail}`,
    `${join(birth.date ?? "geboren", birth.date ? `wurde ${name}` : name, where, birth.date ? "geboren" : null, baptised && birth.date ? `und ${baptised} getauft` : null)}${tail}`,
  ]);
  return sentence(born, birth.notes);
};

interface Later {
  year: number | null;
  tell: () => StorySentence[];
}

/** By year; an undated part stays after the part before it. */
const inTime = (parts: readonly Later[]): Later[] => {
  let last = Number.NEGATIVE_INFINITY;
  return parts
    .map((part) => {
      last = part.year ?? last;
      return { key: last, part };
    })
    .toSorted((a, b) => a.key - b.key)
    .map(({ part }) => part);
};

const german: Teller = {
  end: (facts, context) => {
    const { choose, covered } = context;
    const voice = deVoice(facts.self);
    const result: StorySentence[] = [];
    if (facts.outlived && !covered.has("outlived")) {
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
      const where = context.at(death.place);
      const age =
        death.age && !covered.has("age")
          ? `${death.age.approximate ? "etwa " : ""}${death.age.years}`
          : null;
      const { cause, verb } = deCause(death.cause);
      const name =
        facts.outlived && !covered.has("outlived")
          ? voice.subject
          : facts.self.short;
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
      const where = context.at(facts.burial.place);
      result.push(
        sentence(
          choose("burial", [
            join("beigesetzt wurde", voice.subject, facts.burial.date, where),
            join(
              voice.subject,
              "fand",
              facts.burial.date,
              where,
              "die letzte Ruhe"
            ),
          ]),
          facts.burial.notes
        )
      );
    }
    return result;
  },
  hook: deHook,
  life: (facts, context) => {
    const voice = deVoice(facts.self);
    const result: StorySentence[] = [];
    if (!context.covered.has("occupation")) {
      const occupation = deOccupation(facts, voice, context.choose);
      if (occupation) {
        result.push(occupation);
      }
    }
    // Places are said in reading order ("dort" points back), so the parts
    // are put in order of time first and told after.
    const parts: Later[] = [];
    for (const union of facts.unions) {
      parts.push({
        tell: () => deUnion(facts, union, voice, context),
        year: union.marriage?.year ?? null,
      });
    }
    for (const move of facts.moves) {
      parts.push({
        tell: () => {
          const told = deMove(move, voice, context);
          return told ? [told] : [];
        },
        year: move.year,
      });
    }
    const history = deHistory(facts, voice, context);
    if (history) {
      parts.push({ tell: () => history.sentences, year: history.year });
    }
    const timed: Timed[] = inTime(parts).map((part) => ({
      sentences: part.tell(),
      year: part.year,
    }));
    return [...result, ...inOrder(timed)];
  },
  origin: (facts, context) => {
    const voice = deVoice(facts.self);
    const result: StorySentence[] = [];
    // A birth sentence that also tells the baptism is long enough
    // without the parents at its end.
    const baptisedSoon = soonBaptised(facts) !== null;
    const parentsApart =
      baptisedSoon || context.choose("parents", ["tail", "apart"]) === "apart"
        ? deParentsApart(facts, voice)
        : null;
    const birth = deBirth(facts, voice, context, parentsApart !== null);
    if (birth) {
      result.push(birth);
    }
    context.named = false;
    if (parentsApart) {
      result.push(parentsApart);
    }
    const { baptism } = facts;
    const toldWithBirth = soonBaptised(facts) !== null && facts.birth?.date;
    if (baptism && (baptism.date || baptism.place) && !toldWithBirth) {
      const where = context.at(baptism.place);
      const subject = facts.birth ? voice.subject : facts.self.name;
      result.push(
        sentence(
          context.choose("baptism", [
            join("getauft wurde", subject, baptism.date, where),
            join(subject, "wurde", baptism.date, where, "getauft"),
            join(baptism.date ?? "", "empfing", subject, where, "die Taufe"),
          ]),
          baptism.notes
        )
      );
    }
    return result;
  },
};

export { german };
