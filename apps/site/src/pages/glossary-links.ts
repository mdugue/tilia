import type { ArticleId, SiteLocale, SiteText } from "../content/types";
import { articleTerms, termAnchor } from "../glossary";
import { html } from "../html";
import type { Markup } from "../html";
import { pagePath } from "../routes";

/**
 * The end of an article: the terms it uses, each a link to its entry in the
 * lexicon. The lexicon links back with "Ausführlich".
 */
export const glossaryLinks = (
  id: ArticleId,
  text: SiteText,
  locale: SiteLocale
): Markup | null => {
  const collator = new Intl.Collator(locale);
  const terms = articleTerms(id)
    .map((term) => text.glossary.terms[term].term)
    .toSorted((a, b) => collator.compare(a, b));
  if (terms.length === 0) {
    return null;
  }
  const lexicon = pagePath(locale, "glossary");
  return html`<p class="related">
    ${text.glossary.labels.explained}
    ${terms.map(
      (term, index) =>
        html`${index > 0 ? ", " : ""}<a href="${lexicon}#${termAnchor(term)}"
            >${term}</a
          >`
    )}
  </p>`;
};
