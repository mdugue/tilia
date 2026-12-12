import type { StoryLocale } from "./dates";

/**
 * Events of history a life in the book can be set against, written as the
 * end of a sentence ("…, als der Erste Weltkrieg begann"). Kept by hand and
 * short on purpose: a book names at most one per person, and only events
 * that touched everyday life where the person lived. `where` is the country
 * as the tree names it; "world" fits everyone.
 */
export interface HistoryEvent {
  key: string;
  year: number;
  where: "germany" | "world";
  text: Record<StoryLocale, string>;
}

export const HISTORY: readonly HistoryEvent[] = [
  {
    key: "thirty-years-war",
    text: {
      de: "der Dreißigjährige Krieg begann",
      en: "the Thirty Years' War began",
    },
    where: "germany",
    year: 1618,
  },
  {
    key: "peace-of-westphalia",
    text: {
      de: "der Westfälische Frieden den Dreißigjährigen Krieg beendete",
      en: "the Peace of Westphalia ended the Thirty Years' War",
    },
    where: "germany",
    year: 1648,
  },
  {
    key: "seven-years-war",
    text: {
      de: "der Siebenjährige Krieg begann",
      en: "the Seven Years' War began",
    },
    where: "germany",
    year: 1756,
  },
  {
    key: "french-revolution",
    text: {
      de: "in Paris die Revolution ausbrach",
      en: "revolution broke out in Paris",
    },
    where: "world",
    year: 1789,
  },
  {
    key: "end-of-empire",
    text: {
      de: "das Heilige Römische Reich zu Ende ging",
      en: "the Holy Roman Empire came to an end",
    },
    where: "germany",
    year: 1806,
  },
  {
    key: "battle-of-leipzig",
    text: {
      de: "bei Leipzig die Völkerschlacht geschlagen wurde",
      en: "the Battle of the Nations was fought at Leipzig",
    },
    where: "germany",
    year: 1813,
  },
  {
    key: "year-without-summer",
    text: {
      de: "das „Jahr ohne Sommer“ Missernten und Hunger brachte",
      en: "the “year without a summer” brought failed harvests and hunger",
    },
    where: "germany",
    year: 1816,
  },
  {
    key: "first-railway",
    text: {
      de: "zwischen Nürnberg und Fürth die erste deutsche Eisenbahn fuhr",
      en: "the first German railway ran between Nuremberg and Fürth",
    },
    where: "germany",
    year: 1835,
  },
  {
    key: "march-revolution",
    text: {
      de: "die Märzrevolution ausbrach",
      en: "the March Revolution broke out",
    },
    where: "germany",
    year: 1848,
  },
  {
    key: "german-empire",
    text: {
      de: "das Deutsche Reich gegründet wurde",
      en: "the German Empire was founded",
    },
    where: "germany",
    year: 1871,
  },
  {
    key: "first-world-war",
    text: {
      de: "der Erste Weltkrieg begann",
      en: "the First World War began",
    },
    where: "world",
    year: 1914,
  },
  {
    key: "end-of-first-world-war",
    text: {
      de: "der Erste Weltkrieg endete",
      en: "the First World War ended",
    },
    where: "world",
    year: 1918,
  },
  {
    key: "inflation",
    text: {
      de: "das Geld in der Inflation seinen Wert verlor",
      en: "money lost its value in the great inflation",
    },
    where: "germany",
    year: 1923,
  },
  {
    key: "nazi-seizure",
    text: {
      de: "die Nationalsozialisten an die Macht kamen",
      en: "the Nazis came to power",
    },
    where: "germany",
    year: 1933,
  },
  {
    key: "second-world-war",
    text: {
      de: "der Zweite Weltkrieg begann",
      en: "the Second World War began",
    },
    where: "world",
    year: 1939,
  },
  {
    key: "end-of-second-world-war",
    text: {
      de: "der Zweite Weltkrieg zu Ende ging",
      en: "the Second World War came to an end",
    },
    where: "world",
    year: 1945,
  },
  {
    key: "two-german-states",
    text: {
      de: "die beiden deutschen Staaten gegründet wurden",
      en: "the two German states were founded",
    },
    where: "germany",
    year: 1949,
  },
  {
    key: "berlin-wall",
    text: {
      de: "in Berlin die Mauer gebaut wurde",
      en: "the Berlin Wall was built",
    },
    where: "germany",
    year: 1961,
  },
  {
    key: "moon-landing",
    text: {
      de: "zum ersten Mal Menschen den Mond betraten",
      en: "people first walked on the moon",
    },
    where: "world",
    year: 1969,
  },
  {
    key: "fall-of-the-wall",
    text: {
      de: "die Mauer fiel",
      en: "the Berlin Wall fell",
    },
    where: "germany",
    year: 1989,
  },
];

const GERMANY = new Set(["deutschland", "germany", "deutsches reich"]);

/** Youngest and oldest age at which an event is worth a sentence. */
const AGE_FROM = 6;
const AGE_TO = 70;

/**
 * The events a life went through, with the age the person had then:
 * those of the world, and those of Germany for a life that began there.
 */
export const eventsInLife = (
  born: number,
  died: number,
  country: string | null
): { event: HistoryEvent; age: number }[] => {
  const german = country !== null && GERMANY.has(country.toLowerCase());
  return HISTORY.filter(
    (event) =>
      (event.where === "world" || german) &&
      event.year - born >= AGE_FROM &&
      event.year - born <= AGE_TO &&
      event.year <= died
  ).map((event) => ({ age: event.year - born, event }));
};
