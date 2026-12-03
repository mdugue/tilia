import type { LegalSection, SiteText } from "../content/types";
import { html } from "../html";
import type { Markup } from "../html";
import { OPERATOR } from "../operator";
import { titled } from "./layout";
import type { PageContent } from "./layout";

const section = (item: LegalSection): Markup => html`
  <h2>${item.title}</h2>
  ${item.paragraphs.map((paragraph) => html`<p>${paragraph}</p>`)}
`;

/** A mail to the operator with the subject already filled in. */
const mailLink = (subject: string): Markup =>
  html`<a href="mailto:${OPERATOR.email}?subject=${encodeURIComponent(subject)}"
    >${OPERATOR.email}</a
  >`;

const contact = (item: {
  subject: string;
  text: string;
  title: string;
}): Markup => html`
  <h2>${item.title}</h2>
  <p>${item.text}</p>
  <p>${mailLink(item.subject)}</p>
`;

/** The questions and their answers, as search engines read them. */
const faqData = (text: SiteText): object => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: text.faq.items.map((item) => ({
    "@type": "Question",
    acceptedAnswer: { "@type": "Answer", text: item.paragraphs.join(" ") },
    name: item.title,
  })),
});

export const faqPage = (text: SiteText): PageContent => ({
  body: html`
    <article class="prose">
      <h1>${text.faq.title}</h1>
      <p class="lead">${text.faq.intro}</p>
      ${text.faq.items.map((item) => section(item))}
      ${contact(text.faq.contact)}
    </article>
  `,
  description: text.faq.description,
  structured: faqData(text),
  title: titled(text.faq.title),
});

export const pressPage = (text: SiteText): PageContent => ({
  body: html`
    <article class="prose">
      <h1>${text.press.title}</h1>
      <p class="lead">${text.press.intro}</p>
      ${section(text.press.summary)}
      <h2>${text.press.facts.title}</h2>
      <dl class="facts">
        ${text.press.facts.items.map(
          (fact) =>
            html`<dt>${fact.title}</dt>
              <dd>${fact.text}</dd>`
        )}
      </dl>
      <h2>${text.press.images.title}</h2>
      <p>${text.press.images.text}</p>
      <ul>
        ${text.press.images.items.map(
          (image) =>
            html`<li>
              <a href="${image.file}">${image.label}</a>
            </li>`
        )}
      </ul>
      ${contact(text.press.contact)}
    </article>
  `,
  description: text.press.description,
  title: titled(text.press.title),
});
