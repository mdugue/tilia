import type { LegalSection, SiteLocale, SiteText } from "../content/types";
import { html } from "../html";
import type { Markup } from "../html";
import type { Operator } from "../operator";

const section = (item: LegalSection): Markup => html`
  <h2>${item.title}</h2>
  ${item.paragraphs.map((paragraph) => html`<p>${paragraph}</p>`)}
`;

/** A field of the operator, or a visible gap while it is not filled in. */
const field = (value: string, missing: string): Markup =>
  value.trim() === "" ? html`<mark>${missing}</mark>` : html`${value}`;

const address = (
  operator: Operator,
  locale: SiteLocale,
  missing: string
): Markup => html`
  <address>
    ${field(operator.name, missing)}<br />
    ${field(operator.street, missing)}<br />
    ${field(operator.city, missing)}<br />
    ${operator.country[locale]}
  </address>
`;

const email = (operator: Operator, missing: string): Markup =>
  operator.email.trim() === ""
    ? html`<mark>${missing}</mark>`
    : html`<a href="mailto:${operator.email}">${operator.email}</a>`;

export const imprint = (
  text: SiteText,
  locale: SiteLocale,
  operator: Operator
): Markup => html`
  <article class="prose">
    <h1>${text.imprint.title}</h1>
    <h2>${text.imprint.provider}</h2>
    ${address(operator, locale, text.imprint.missing)}
    <h2>${text.imprint.contact}</h2>
    <p>${email(operator, text.imprint.missing)}</p>
    ${
      operator.vatId.trim() === ""
        ? null
        : html`<h2>${text.imprint.vatId}</h2>
            <p>${operator.vatId}</p>`
    }
    <h2>${text.imprint.responsible}</h2>
    ${address(operator, locale, text.imprint.missing)}
    ${section(text.imprint.liability)}
  </article>
`;

export const privacy = (
  text: SiteText,
  locale: SiteLocale,
  operator: Operator
): Markup => html`
  <article class="prose">
    <h1>${text.privacy.title}</h1>
    <p class="lead">${text.privacy.intro}</p>
    <h2>${text.privacy.controller}</h2>
    ${address(operator, locale, text.imprint.missing)}
    <p>${email(operator, text.imprint.missing)}</p>
    ${text.privacy.sections.map((item) => section(item))}
    <p class="muted">${text.privacy.updated}</p>
  </article>
`;

export const notFound = (text: SiteText, homePath: string): Markup => html`
  <article class="prose">
    <h1>${text.notFound.title}</h1>
    <p class="lead">${text.notFound.text}</p>
    <p><a href="${homePath}">${text.notFound.home}</a></p>
  </article>
`;
