import type { SiteText, WidgetForm } from "../content/types";
import { html } from "../html";
import type { Markup } from "../html";
import type { SiteLocale } from "../site-locales";
import { widgetView } from "../widgets";
import type { Values, WidgetName } from "../widgets";
import { KEKULE_START } from "./glossary-calculators";

/**
 * The forms of the companions that answer in the visitor's browser
 * (`widgets.ts`, `lexicon.ts`). The page holds their first answer, so
 * nothing moves when the script takes over; without the script they stay
 * hidden like the calculators.
 */

/** The year the site is built in; the archives' deadlines count from it. */
export const BUILD_YEAR = new Date().getFullYear();

type Field =
  | { kind: "text"; name: string; size?: number; numeric?: boolean }
  | { kind: "range"; name: string; min: number; max: number }
  | { kind: "select"; name: string; options: readonly string[] }
  | { kind: "radio"; name: string; options: readonly string[] };

interface WidgetSpec {
  fields: readonly Field[];
  start: Values;
}

const COUNTS = ["0", "1", "2", "3", "4", "5", "6", "7", "8"] as const;

const SPECS: Readonly<Record<WidgetName, WidgetSpec>> = {
  dates: {
    fields: [{ kind: "text", name: "date", size: 24 }],
    start: { date: "" },
  },
  doubling: {
    fields: [{ kind: "range", max: 40, min: 1, name: "generations" }],
    start: { generations: "10" },
  },
  kekule: {
    fields: [{ kind: "text", name: "number", numeric: true, size: 10 }],
    start: { number: String(KEKULE_START) },
  },
  kinship: {
    fields: [
      { kind: "select", name: "up", options: COUNTS },
      { kind: "select", name: "down", options: COUNTS },
      { kind: "radio", name: "sex", options: ["F", "M"] },
    ],
    start: { down: "3", sex: "F", up: "3" },
  },
  names: {
    fields: [
      { kind: "text", name: "a", size: 14 },
      { kind: "text", name: "b", size: 14 },
    ],
    start: { a: "Lindner", b: "Lindtner" },
  },
  register: {
    fields: [
      { kind: "select", name: "kind", options: ["birth", "marriage", "death"] },
      { kind: "text", name: "year", numeric: true, size: 4 },
    ],
    start: { kind: "birth", year: "1907" },
  },
  school: {
    fields: [{ kind: "text", name: "year", numeric: true, size: 4 }],
    start: { year: "1910" },
  },
  sources: {
    fields: [{ kind: "text", name: "year", numeric: true, size: 4 }],
    start: { year: "1848" },
  },
  urahn: {
    fields: [{ kind: "range", max: 12, min: 1, name: "generations" }],
    start: { generations: "9" },
  },
};

const field = (
  spec: Field,
  form: WidgetForm,
  value: string,
  id: string
): Markup => {
  const label = form.fields[spec.name] ?? "";
  const option = (key: string): string => form.options?.[key] ?? key;
  if (spec.kind === "text") {
    return html`<label class="${(spec.size ?? 0) > 12 ? "calc-wide" : ""}">
      <span>${label}</span>
      <input
        name="${spec.name}"
        type="text"
        autocomplete="off"
        spellcheck="false"
        size="${spec.size ?? 8}"
        maxlength="${(spec.size ?? 8) + 20}"
        ${spec.numeric ? html`inputmode="numeric"` : null}
        value="${value}"
      />
    </label>`;
  }
  if (spec.kind === "range") {
    return html`<label class="calc-wide calc-range">
      <span
        >${label}
        <output class="calc-range-value" for="${id}-${spec.name}"
          >${value}</output
        ></span
      >
      <input
        id="${id}-${spec.name}"
        name="${spec.name}"
        type="range"
        min="${spec.min}"
        max="${spec.max}"
        step="1"
        value="${value}"
      />
    </label>`;
  }
  if (spec.kind === "select") {
    return html`<label>
      <span>${label}</span>
      <select name="${spec.name}">
        ${spec.options.map(
          (key) =>
            html`<option
              value="${key}"
              ${key === value ? html`selected` : null}
            >
              ${option(key)}
            </option>`
        )}
      </select>
    </label>`;
  }
  return html`<fieldset class="calc-choice">
    <legend>${label}</legend>
    ${spec.options.map(
      (key) =>
        html`<label
          ><input
            type="radio"
            name="${spec.name}"
            value="${key}"
            ${key === value ? html`checked` : null}
          />
          ${option(key)}</label
        >`
    )}
  </fieldset>`;
};

const chips = (form: WidgetForm): Markup | null =>
  form.chips && form.chips.length > 0
    ? html`<div
        class="calc-chips"
        role="group"
        aria-label="${form.chipsLabel ?? ""}"
      >
        ${form.chips.map(
          (chip) =>
            html`<button
              type="button"
              class="calc-chip"
              data-values="${JSON.stringify(chip.values)}"
            >
              ${chip.label}
            </button>`
        )}
      </div>`
    : null;

/**
 * A companion that answers in the browser. `texts` travel with the form
 * for the script; `form` names its fields and holds its shortcuts.
 */
export const widget = (
  name: WidgetName,
  texts: object,
  form: WidgetForm,
  locale: SiteLocale,
  start: Values = {}
): Markup => {
  const spec = SPECS[name];
  const values = { ...spec.start, ...start };
  const id = `calc-${name}`;
  return html`<form
    class="calc widget"
    data-widget="${name}"
    data-texts="${JSON.stringify(texts)}"
    aria-labelledby="${id}"
  >
    <p class="calc-title" id="${id}">${form.title}</p>
    ${form.intro ? html`<p class="calc-intro">${form.intro}</p>` : null}
    <div class="calc-fields">
      ${spec.fields.map((item) => field(item, form, values[item.name] ?? "", id))}
    </div>
    ${chips(form)}
    <div class="widget-view">
      ${widgetView(name, values, texts, locale, BUILD_YEAR)}
    </div>
    ${form.note ? html`<p class="calc-note">${form.note}</p>` : null}
  </form>`;
};

/** The Kekulé calculator with its tree. */
export const kekuleWidget = (text: SiteText, locale: SiteLocale): Markup => {
  const { form, ...extra } = text.glossary.widgets.kekule;
  return widget(
    "kekule",
    { ...text.glossary.calculators.kekule, ...extra },
    form,
    locale
  );
};
