import { watchCalculators } from "./calculators";
import { WIDGET_VIEWS, widgetView } from "./widgets";
import type { WidgetName } from "./widgets";

/**
 * Runs in the visitor's browser on the lexicon and the pages of its terms
 * only: answers the calculators and the companions while something is
 * typed or picked, and explains the words of a source that is tapped.
 * Nothing leaves the page.
 */

const isWidget = (name: string | undefined): name is WidgetName =>
  name !== undefined && name in WIDGET_VIEWS;

const valuesOf = (form: HTMLFormElement): Record<string, string> => {
  const values: Record<string, string> = {};
  for (const [key, value] of new FormData(form)) {
    if (typeof value === "string") {
      values[key] = value;
    }
  }
  return values;
};

const textsOf = (form: HTMLFormElement): unknown => {
  try {
    return JSON.parse(form.dataset.texts ?? "{}");
  } catch {
    return {};
  }
};

/**
 * Shows a new answer. The `<output>` stays in the page and only its content
 * changes: a screen reader announces a change in a live region it knows, but
 * may miss one that arrives with its words already in it.
 */
const show = (view: Element, markup: string): void => {
  const next = document.createElement("template");
  next.innerHTML = markup;
  const shown = view.querySelector("output");
  const answer = next.content.querySelector("output");
  if (!(shown && answer)) {
    view.innerHTML = markup;
    return;
  }
  shown.replaceChildren(...answer.childNodes);
  answer.remove();
  while (shown.nextSibling) {
    shown.nextSibling.remove();
  }
  shown.after(next.content);
};

const redraw = (form: HTMLFormElement): void => {
  const name = form.dataset.widget;
  const view = form.querySelector(".widget-view");
  if (!(isWidget(name) && view)) {
    return;
  }
  const values = valuesOf(form);
  for (const shown of form.querySelectorAll<HTMLOutputElement>(
    ".calc-range-value"
  )) {
    const input = shown.htmlFor.value
      ? document.querySelector(`#${CSS.escape(shown.htmlFor.value)}`)
      : null;
    if (input instanceof HTMLInputElement) {
      shown.value = input.value;
    }
  }
  const { markup } = widgetView(
    name,
    values,
    textsOf(form),
    document.documentElement.lang,
    new Date().getFullYear()
  );
  show(view, markup);
};

const formOf = (target: EventTarget | null): HTMLFormElement | null => {
  if (!(target instanceof Element)) {
    return null;
  }
  const form = target.closest("form[data-widget]");
  return form instanceof HTMLFormElement ? form : null;
};

const onInput = (event: Event): void => {
  const form = formOf(event.target);
  if (form) {
    redraw(form);
  }
};

/** A shortcut fills the fields it names and answers for them. */
const fillFrom = (chip: HTMLButtonElement, form: HTMLFormElement): void => {
  let parsed: unknown = {};
  try {
    parsed = JSON.parse(chip.dataset.values ?? "{}");
  } catch {
    return;
  }
  if (typeof parsed !== "object" || parsed === null) {
    return;
  }
  const values: Record<string, unknown> = { ...parsed };
  for (const [name, value] of Object.entries(values)) {
    if (typeof value !== "string") {
      continue;
    }
    const field = form.elements.namedItem(name);
    if (field instanceof RadioNodeList) {
      field.value = value;
    } else if (
      field instanceof HTMLInputElement ||
      field instanceof HTMLSelectElement
    ) {
      field.value = value;
    }
  }
  redraw(form);
};

/** A word of a source that explains itself below the text. */
const explain = (word: HTMLButtonElement): void => {
  const box = word.closest(".gloss");
  const out = box?.querySelector(".gloss-out");
  if (!(box && out)) {
    return;
  }
  for (const other of box.querySelectorAll(".gloss-word")) {
    other.setAttribute("aria-pressed", String(other === word));
  }
  out.textContent = word.dataset.gloss ?? "";
};

const onClick = (event: MouseEvent): void => {
  if (!(event.target instanceof Element)) {
    return;
  }
  const chip = event.target.closest("button.calc-chip");
  const form = formOf(chip);
  if (chip instanceof HTMLButtonElement && form) {
    fillFrom(chip, form);
    return;
  }
  const word = event.target.closest("button.gloss-word");
  if (word instanceof HTMLButtonElement) {
    explain(word);
  }
};

watchCalculators();
document.addEventListener("input", onInput);
document.addEventListener("click", onClick);
