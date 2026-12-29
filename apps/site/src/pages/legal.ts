import type { LegalSection, SiteText } from "../content/types";
import { html } from "../html";
import type { Markup } from "../html";
import { OPERATOR } from "../operator";
import { pagePath } from "../routes";
import type { SiteLocale } from "../site-locales";
import { titled } from "./layout";
import type { PageContent } from "./layout";

/** A heading with its paragraphs. */
export const section = (item: LegalSection): Markup => html`
  <h2>${item.title}</h2>
  ${item.paragraphs.map((paragraph) => html`<p>${paragraph}</p>`)}
`;

const address = (locale: SiteLocale): Markup => html`
  <address>
    ${OPERATOR.name}<br />
    ${OPERATOR.street}<br />
    ${OPERATOR.city}<br />
    ${OPERATOR.country[locale]}
  </address>
`;

const email = (): Markup =>
  html`<a href="mailto:${OPERATOR.email}">${OPERATOR.email}</a>`;

export const imprintPage = (
  text: SiteText,
  locale: SiteLocale
): PageContent => ({
  body: html`
    <article class="prose">
      <h1>${text.imprint.title}</h1>
      <h2>${text.imprint.provider}</h2>
      ${address(locale)}
      <h2>${text.imprint.contact}</h2>
      <p>${email()}</p>
      ${
        OPERATOR.vatId === ""
          ? null
          : html`<h2>${text.imprint.vatId}</h2>
              <p>${OPERATOR.vatId}</p>`
      }
      <h2>${text.imprint.responsible}</h2>
      ${address(locale)} ${section(text.imprint.liability)}
      ${section(text.imprint.credits)}
    </article>
  `,
  description: text.imprint.description,
  title: titled(text.imprint.title),
});

export const privacyPage = (
  text: SiteText,
  locale: SiteLocale
): PageContent => ({
  body: html`
    <article class="prose">
      <h1>${text.privacy.title}</h1>
      <p class="lead">${text.privacy.intro}</p>
      <h2>${text.privacy.controller}</h2>
      ${address(locale)}
      <p>${email()}</p>
      ${text.privacy.sections.map((item) => section(item))}
      <p class="muted">${text.privacy.updated}</p>
    </article>
  `,
  description: text.privacy.description,
  title: titled(text.privacy.title),
});

/** Shown for every address that does not exist. */
export const notFoundPage = (
  text: SiteText,
  locale: SiteLocale
): PageContent => ({
  body: html`
    <article class="prose">
      <h1>${text.notFound.title}</h1>
      <p class="lead">${text.notFound.text}</p>
      <p><a href="${pagePath(locale, "home")}">${text.notFound.home}</a></p>
    </article>
  `,
  description: text.notFound.text,
  title: titled(text.notFound.title),
});
