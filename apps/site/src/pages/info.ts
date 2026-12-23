import type {
  FaqGroup,
  FaqItem,
  FaqPart,
  LegalSection,
  SiteText,
} from "../content/types";
import { html } from "../html";
import type { Markup } from "../html";
import { OPERATOR } from "../operator";
import { pagePath } from "../routes";
import type { SiteLocale } from "../site-locales";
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

type IconName = FaqGroup["icon"] | "browser" | "desktop" | "important" | "note";

/** Line drawings on a 24 unit grid, in the colour of the text around them. */
const ICON_PATHS: Readonly<Record<IconName, Markup>> = {
  apps: html`<rect x="3" y="5" width="13" height="10" rx="1.5" />
    <path d="M6 19h6" />
    <rect x="17.5" y="9" width="4" height="10" rx="1" />`,
  basics: html`<path d="M5 4h9l5 5v11H5zM14 4v5h5M8.5 13h7M8.5 16.5h5" />`,
  beta: html`<path
    d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"
  />`,
  browser: html`<rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="M3 9h18" />`,
  data: html`<rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />`,
  desktop: html`<rect x="3" y="4" width="18" height="12" rx="2" />
    <path d="M8 20h8M12 16v4" />`,
  exchange: html`<path d="M4 8h13M14 5l3 3-3 3M20 16H7M10 13l-3 3 3 3" />`,
  important: html`<path d="M12 4l9 15H3zM12 10v4M12 17h.01" />`,
  note: html`<circle cx="12" cy="12" r="9" /> <path d="M12 11v5M12 8h.01" />`,
};

const icon = (name: IconName): Markup =>
  html`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
    ${ICON_PATHS[name]}
  </svg>`;

type FaqLabels = SiteText["faq"]["labels"];

const faqPart = (
  part: FaqPart,
  labels: FaqLabels,
  locale: SiteLocale
): Markup => {
  if (part.kind === "link") {
    return html`<p class="faq-more">
      <a href="${pagePath(locale, part.page)}">${part.text}</a>
    </p>`;
  }
  if (part.kind === "pair") {
    return html`
      <div class="faq-pair">
        <div>
          <p class="faq-label">${icon("browser")}${labels.browser}</p>
          <p>${part.browser}</p>
        </div>
        <div>
          <p class="faq-label">${icon("desktop")}${labels.desktop}</p>
          <p>${part.desktop}</p>
        </div>
      </div>
    `;
  }
  if (part.kind === "text") {
    return html`<p class="faq-more">${part.text}</p>`;
  }
  return html`
    <p class="faq-note" data-kind="${part.kind}">
      ${icon(part.kind)}
      <span><strong>${labels[part.kind]}</strong> ${part.text}</span>
    </p>
  `;
};

const faqItem = (
  item: FaqItem,
  labels: FaqLabels,
  locale: SiteLocale
): Markup => html`
  <section class="faq-item">
    <h3>${item.title}</h3>
    <p class="faq-short">${item.short}</p>
    ${item.parts.map((part) => faqPart(part, labels, locale))}
  </section>
`;

const faqGroup = (
  group: FaqGroup,
  labels: FaqLabels,
  locale: SiteLocale
): Markup => html`
  <section class="faq-group" id="${group.id}">
    <h2>${icon(group.icon)}${group.title}</h2>
    <div class="faq-items">
      ${group.items.map((item) => faqItem(item, labels, locale))}
    </div>
  </section>
`;

/** An answer as one run of text, for search engines. */
const answerText = (item: FaqItem, labels: FaqLabels): string =>
  [
    item.short,
    ...item.parts
      .filter((part) => part.kind !== "link")
      .map((part) =>
        part.kind === "pair"
          ? `${labels.browser}: ${part.browser} ${labels.desktop}: ${part.desktop}`
          : part.text
      ),
  ].join(" ");

/** The questions and their answers, as search engines read them. */
const faqData = ({ faq }: SiteText): object => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faq.groups
    .flatMap((group) => group.items)
    .map((item) => ({
      "@type": "Question",
      acceptedAnswer: {
        "@type": "Answer",
        text: answerText(item, faq.labels),
      },
      name: item.title,
    })),
});

export const faqPage = (text: SiteText, locale: SiteLocale): PageContent => ({
  body: html`
    <article class="prose faq">
      <h1>${text.faq.title}</h1>
      <p class="lead">${text.faq.intro}</p>
      <nav class="faq-topics" aria-label="${text.faq.labels.topics}">
        ${text.faq.groups.map(
          (group) =>
            html`<a href="#${group.id}">${icon(group.icon)}${group.title}</a>`
        )}
      </nav>
      ${text.faq.groups.map((group) => faqGroup(group, text.faq.labels, locale))}
      <section class="faq-contact">${contact(text.faq.contact)}</section>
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
