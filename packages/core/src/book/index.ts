export { capitalize, datePhrase } from "./dates";
export type { StoryLocale } from "./dates";
export { collectFacts } from "./facts";
export type { StoryFacts, StoryRef } from "./facts";
export {
  marriagesToldBy,
  MAX_BOOK_GENERATIONS,
  planAncestorBook,
} from "./plan";
export type { BookChapter, BookEntry, BookPlan } from "./plan";
export { createVariety, nextWording, storyLocaleOf, tellLife } from "./story";
export type {
  PersonStory,
  StoryAdjustments,
  StoryChoice,
  StoryPart,
  StorySentence,
  StoryStyle,
  Variety,
} from "./story";
export { anniversaries } from "./anniversaries";
export type { DayAnniversary } from "./anniversaries";
