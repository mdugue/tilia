import { calendarAnswer } from "../calendar";
import type { CalendarDay } from "../calendar";
import type { GlossaryId, SiteLocale, SiteText } from "../content/types";
import { html } from "../html";
import type { Markup } from "../html";
import { kekuleAnswer } from "../kekule";

/**
 * The small calculators under some terms of the lexicon. They answer in the
 * visitor's browser (`calculators.ts`) from the texts the form carries. The
 * page holds their first answer, so nothing moves when the script takes
 * over; without the script they stay hidden.
 */

/** The number the Kekulé calculator starts with: far enough out to need a path. */
export const KEKULE_START = 27;

/** The day the calendar calculator starts with, the one the definition names. */
export const CALENDAR_START: CalendarDay = { day: 3, month: 2, year: 1700 };

const answer = (result = "", facts = ""): Markup =>
  html`<output aria-live="polite">
    <span class="calc-result">${result}</span>
    <span class="calc-facts">${facts}</span>
  </output>`;

const kekuleCalculator = (text: SiteText, locale: SiteLocale): Markup => {
  const texts = text.glossary.calculators.kekule;
  const [result, facts] = kekuleAnswer(KEKULE_START, texts, locale);
  return html`<form
    class="calc"
    data-calc="kekule"
    data-facts="${texts.facts}"
    data-invalid="${texts.invalid}"
    data-one="${texts.one}"
    data-order="${texts.order}"
    data-result="${texts.result}"
    data-father="${texts.words.father}"
    data-father-of="${texts.words.fatherOf}"
    data-mother="${texts.words.mother}"
    data-mother-of="${texts.words.motherOf}"
    aria-labelledby="calc-kekule"
  >
    <p class="calc-title" id="calc-kekule">${texts.title}</p>
    <div class="calc-fields">
      <label>
        <span>${texts.label}</span>
        <input
          name="number"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          maxlength="10"
          size="10"
          value="${KEKULE_START}"
        />
      </label>
    </div>
    ${answer(result, facts)}
  </form>`;
};

const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

/** The names of the months in a language. */
const monthNames = (locale: SiteLocale): string[] => {
  const format = new Intl.DateTimeFormat(locale, {
    month: "long",
    timeZone: "UTC",
  });
  return MONTHS.map((month) => format.format(Date.UTC(2001, month - 1, 1)));
};

const calendarCalculator = (text: SiteText, locale: SiteLocale): Markup => {
  const texts = text.glossary.calculators.calendar;
  const [result, facts] = calendarAnswer(
    CALENDAR_START,
    "julian",
    texts,
    locale
  );
  const names = monthNames(locale);
  return html`<form
    class="calc"
    data-calc="calendar"
    data-before="${texts.before}"
    data-gap="${texts.gap}"
    data-from-gregorian="${texts.fromGregorian}"
    data-from-julian="${texts.fromJulian}"
    data-invalid="${texts.invalid}"
    aria-labelledby="calc-calendar"
  >
    <p class="calc-title" id="calc-calendar">${texts.title}</p>
    <div class="calc-fields">
      <label>
        <span>${texts.day}</span>
        <input
          name="day"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          maxlength="2"
          size="2"
          value="${CALENDAR_START.day}"
        />
      </label>
      <label>
        <span>${texts.month}</span>
        <select name="month">
          ${MONTHS.map(
            (month) =>
              html`<option
                value="${month}"
                ${month === CALENDAR_START.month ? html`selected` : null}
              >
                ${names[month - 1]}
              </option>`
          )}
        </select>
      </label>
      <label>
        <span>${texts.year}</span>
        <input
          name="year"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          maxlength="4"
          size="4"
          value="${CALENDAR_START.year}"
        />
      </label>
    </div>
    <fieldset class="calc-choice">
      <legend>${texts.given}</legend>
      <label
        ><input type="radio" name="from" value="julian" checked />
        ${texts.julian}</label
      >
      <label
        ><input type="radio" name="from" value="gregorian" />
        ${texts.gregorian}</label
      >
    </fieldset>
    ${answer(result, facts)}
  </form>`;
};

/** The calculator under a term, if it has one. */
export const glossaryCalculator = (
  id: GlossaryId,
  text: SiteText,
  locale: SiteLocale
): Markup | null => {
  if (id === "kekule") {
    return kekuleCalculator(text, locale);
  }
  if (id === "kalender") {
    return calendarCalculator(text, locale);
  }
  return null;
};
