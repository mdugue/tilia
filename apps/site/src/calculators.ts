import { calendarAnswer } from "./calendar";
import type { CalendarTexts } from "./calendar";
import { toKurrent } from "./kurrent";

/**
 * Answers the calculators of the lexicon in the visitor's browser, while
 * something is typed. Their texts stand on the form
 * (`pages/glossary-calculators.ts`); nothing leaves the page.
 */

const calendarTexts = (data: DOMStringMap): CalendarTexts => ({
  before: data.before ?? "",
  fromGregorian: data.fromGregorian ?? "",
  fromJulian: data.fromJulian ?? "",
  gap: data.gap ?? "",
  invalid: data.invalid ?? "",
});

const WHOLE = /^\d{1,4}$/u;

/** A whole number typed into a field, or NaN. */
const whole = (form: HTMLFormElement, name: string): number => {
  const field = form.elements.namedItem(name);
  const value =
    field instanceof HTMLInputElement || field instanceof HTMLSelectElement
      ? field.value.trim()
      : "";
  return WHOLE.test(value) ? Number(value) : Number.NaN;
};

const typed = (form: HTMLFormElement, name: string): string => {
  const field = form.elements.namedItem(name);
  return field instanceof HTMLInputElement ? field.value : "";
};

const chosen = (form: HTMLFormElement, name: string): string => {
  const field = form.elements.namedItem(name);
  return field instanceof RadioNodeList ? field.value : "";
};

/** The sentences a form answers with as it stands now. */
const answerOf = (form: HTMLFormElement): readonly string[] => {
  const { lang } = document.documentElement;
  const day = {
    day: whole(form, "day"),
    month: whole(form, "month"),
    year: whole(form, "year"),
  };
  const from = chosen(form, "from") === "gregorian" ? "gregorian" : "julian";
  return calendarAnswer(day, from, calendarTexts(form.dataset), lang);
};

const answer = (event: Event): void => {
  if (!(event.target instanceof Element)) {
    return;
  }
  const form = event.target.closest("form[data-calc]");
  if (!(form instanceof HTMLFormElement)) {
    return;
  }
  if (form.dataset.calc === "kurrent") {
    const written = form.querySelector(".kurrent-out");
    if (written) {
      written.textContent = toKurrent(typed(form, "text"));
    }
    return;
  }
  const [result = "", facts = ""] = answerOf(form);
  const resultLine = form.querySelector(".calc-result");
  const factsLine = form.querySelector(".calc-facts");
  if (resultLine && factsLine) {
    resultLine.textContent = result;
    factsLine.textContent = facts;
  }
};

/** Enter in a calculator stays on the page. */
const stay = (event: SubmitEvent): void => {
  const form = event.target;
  if (
    form instanceof HTMLFormElement &&
    (form.dataset.calc || form.dataset.widget)
  ) {
    event.preventDefault();
  }
};

export const watchCalculators = (): void => {
  document.addEventListener("input", answer);
  document.addEventListener("submit", stay);
};
