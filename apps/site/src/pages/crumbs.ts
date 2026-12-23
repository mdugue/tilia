import type { SiteText } from "../content/types";
import { html } from "../html";
import type { Markup } from "../html";
import { SITE_ORIGIN } from "../links";
import { pagePath } from "../routes";
import type { SiteLocale } from "../site-locales";

/** The sections a page can stand below: its trail leads through them. */
export type CrumbParent = "glossary" | "guides" | "news";

interface Crumb {
  name: string;
  path: string;
}

/** The pages above a page: the home page, then its section if it has one. */
const trailOf = (
  text: SiteText,
  locale: SiteLocale,
  parent: CrumbParent | undefined
): Crumb[] => [
  { name: text.nav.homeCrumb, path: pagePath(locale, "home") },
  ...(parent === undefined
    ? []
    : [{ name: text.nav[parent], path: pagePath(locale, parent) }]),
];

/**
 * The trail above the title of a page below a section. The page itself is
 * left out: its title follows right under it.
 */
export const crumbs = (
  text: SiteText,
  locale: SiteLocale,
  parent: CrumbParent
): Markup => html`
  <nav class="crumbs" aria-label="${text.nav.crumbs}">
    <ol>
      ${trailOf(text, locale, parent).map(
        (crumb) => html`<li><a href="${crumb.path}">${crumb.name}</a></li>`
      )}
    </ol>
  </nav>
`;

/** Where a page stands on the site, for search engines: one crumb per step. */
export const crumbData = (
  text: SiteText,
  locale: SiteLocale,
  parent: CrumbParent | undefined,
  page: { name: string; path: string }
): object => ({
  "@type": "BreadcrumbList",
  itemListElement: [...trailOf(text, locale, parent), page].map(
    (crumb, index) => ({
      "@type": "ListItem",
      item: `${SITE_ORIGIN}${crumb.path}`,
      name: crumb.name,
      position: index + 1,
    })
  ),
});
