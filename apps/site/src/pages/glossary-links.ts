import type { ArticleId, SiteText } from "../content/types";
import { articleTerms, isTermPage, termAnchor } from "../glossary";
import { html } from "../html";
import type { Markup } from "../html";
import { pagePath } from "../routes";
import type { SiteLocale } from "../site-locales";

/**
 * The end of an article: the terms it uses, each a link to its own page or
 * its entry in the lexicon. The lexicon links back with "Ausführlich".
 */
export const glossaryLinks = (
  id: ArticleId,
  text: SiteText,
  locale: SiteLocale
): Markup | null => {
  const collator = new Intl.Collator(locale);
  const lexicon = pagePath(locale, "glossary");
  const terms = articleTerms(id)
    .map((term) => {
      const name = text.glossary.terms[term].term;
      // A term with a page of its own leads there, the others to their entry.
      const href = isTermPage(term)
        ? pagePath(locale, term)
        : `${lexicon}#${termAnchor(name)}`;
      return { href, name };
    })
    .toSorted((a, b) => collator.compare(a.name, b.name));
  if (terms.length === 0) {
    return null;
  }
  return html`<p class="related">
    ${text.glossary.labels.explained}
    ${terms.map(
      ({ href, name }, index) =>
        html`${index > 0 ? ", " : ""}<a href="${href}">${name}</a>`
    )}
  </p>`;
};
