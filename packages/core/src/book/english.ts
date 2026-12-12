import type { StoryFacts, StoryRef, UnionFacts } from "./facts";
import { inOrder, join, sentence, withNumber, word } from "./kit";
import type { Choose, StorySentence, Teller, Timed, Voice } from "./kit";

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

/** One marriage or union: the wedding, or "was married to" when the
 * partner's life tells it, and the children. */
const enUnion = (
  facts: StoryFacts,
  union: UnionFacts,
  voice: Voice,
  choose: Choose,
  toldWith: string | undefined
): StorySentence[] => {
  const result: StorySentence[] = [];
  const spouse = union.spouse ? withNumber(union.spouse) : null;
  const { marriage } = union;
  const nth =
    facts.unions.length > 1
      ? `in ${voice.possessive} ${word(EN_ORDINALS, union.ordinal)} marriage`
      : null;
  if (spouse && union.spouse?.id === toldWith) {
    // The partner's life in the book tells the marriage and children.
    result.push(
      sentence(
        join(
          voice.subject,
          "was married to",
          spouse,
          marriage?.year ? `from ${marriage.year}` : null
        )
      )
    );
    return result;
  }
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
    result.push(sentence(join(voice.subject, "had a union with", spouse, nth)));
  }
  if (union.children > 0) {
    result.push(enChildren(union, voice.subject, choose));
  }
  return result;
};

export const english: Teller = {
  hook: () => null,
  end: (facts, { choose }) => {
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
  life: (facts, { choose, toldWith }) => {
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
      timed.push({
        sentences: enUnion(facts, union, voice, choose, toldWith),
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
  origin: (facts, { choose }) => {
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
