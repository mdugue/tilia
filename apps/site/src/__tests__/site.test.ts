import { describe, expect, test } from "bun:test";

import { ARTICLE_DATES, AUTHOR, GLOSSARY_DATES } from "../articles";
import { calendarAnswer } from "../calendar";
import {
  COMPARISON_IDS,
  EXPLAINER_IDS,
  GLOSSARY_IDS,
  GUIDE_IDS,
  TERM_PAGE_IDS,
} from "../content/types";
import type {
  ArticleId,
  ComparisonId,
  ExplainerId,
  Figure,
  GuideId,
  SiteText,
} from "../content/types";
import {
  CARRIED_TO_FIVE,
  CARRIED_TO_SEVEN,
  GEDCOM_EXTENSIONS,
  GEDCOM_EXTENSIONS_PATH,
} from "../gedcom";
import { GLOSSARY_LINKS, termAnchor } from "../glossary";
import { escapeHtml, html } from "../html";
import { kekuleAnswer } from "../kekule";
import { toKurrent } from "../kurrent";
import {
  DOWNLOADS,
  MICROSOFT_STORE_URL,
  DOWNLOAD_SYSTEMS,
  RELEASES_URL,
  SITE_ORIGIN,
  WEB_APP_URL,
} from "../links";
import { OPERATOR, missingOperatorFields } from "../operator";
import {
  CALENDAR_START,
  KEKULE_START,
  KURRENT_START,
} from "../pages/glossary-calculators";
import { shotLocale } from "../pages/shot";
import {
  ANCHORS,
  LANGUAGE_TAGS,
  PAGE_IDS,
  pagePath,
  socialImagePath,
} from "../routes";
import { TEXTS, buildSite } from "../site";
import { SITE_LOCALES } from "../site-locales";
import type { SiteLocale } from "../site-locales";

const ASSETS = { css: "", lexicon: "", script: "" };
const RELEASE_WORKFLOW = new URL(
  "../../../../.github/workflows/release.yml",
  import.meta.url
);
const INTERNAL_LINK = /href="(?<path>\/[^"#]*)(?:#[^"]*)?"/gu;
const PUBLIC_FILE = /\.[a-z0-9]+$/u;
const SAME_PAGE_LINK = /href="#(?<anchor>[^"]+)"/gu;
const ANCHOR_ID = /\bid="(?<id>[^"]+)"/gu;

const JSON_LD = /<script type="application\/ld\+json">(?<json>.*?)<\/script>/su;

const pagesByPath = (): Map<string, string> =>
  new Map(
    buildSite(ASSETS)
      .filter((file) => file.path.endsWith("index.html"))
      .map((file) => [`/${file.path.replace("index.html", "")}`, file.content])
  );

/** The entries of a page's structured data, which comes as one graph. */
const graphOf = (page: string): unknown[] => {
  const data: unknown = JSON.parse(JSON_LD.exec(page)?.groups?.json ?? "{}");
  if (typeof data === "object" && data !== null && "@graph" in data) {
    const graph: unknown = data["@graph"];
    return Array.isArray(graph) ? graph : [];
  }
  return [];
};

const isGuide = (id: ArticleId): id is GuideId =>
  (GUIDE_IDS as readonly ArticleId[]).includes(id);
const isComparison = (id: ArticleId): id is ComparisonId =>
  (COMPARISON_IDS as readonly ArticleId[]).includes(id);

/** The picture at the top of an article with a screenshot. */
const heroOf = (
  text: SiteText,
  id: ComparisonId | ExplainerId | GuideId
): Figure => {
  if (isGuide(id)) {
    return text.guides.items[id].hero;
  }
  if (isComparison(id)) {
    return text.comparisons.items[id].hero;
  }
  return text.explainers[id].hero;
};

/** The shape of a text, without what it says. */
const shape = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map((item) => shape(item));
  }
  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, shape(item)])
    );
  }
  return typeof value;
};

/** Every explainer shows its pictures, full tables and its further link. */
const expectExplainers = (
  pages: Map<string, string>,
  locale: SiteLocale
): void => {
  const text = TEXTS[locale];
  for (const id of EXPLAINER_IDS) {
    const explainer = text.explainers[id];
    const page = pages.get(pagePath(locale, id)) ?? "";
    for (const item of [explainer.hero, ...explainer.sections]) {
      const shown = item && "shot" in item ? item : item?.figure;
      if (shown) {
        expect(page).toContain(
          `/shots/${shown.shot}-${shotLocale(locale)}-light.webp`
        );
      }
    }
    for (const table of explainer.sections.flatMap((s) => s.table ?? [])) {
      expect(page).toContain(`<caption`);
      for (const row of table.rows) {
        expect(row.length).toBe(table.head.length);
      }
    }
    if (explainer.related) {
      expect(page).toContain(
        `href="${pagePath(locale, explainer.related.page)}"`
      );
    }
  }
};

describe("html", () => {
  test("escapes text and keeps its own markup", () => {
    const inner = html`<b>${"a < b"}</b>`;
    expect(html`<p title="${'"x"'}">${inner}</p>`.markup).toBe(
      '<p title="&quot;x&quot;"><b>a &lt; b</b></p>'
    );
    expect(escapeHtml("Dugué & Söhne")).toBe("Dugué &amp; Söhne");
  });
});

describe("site", () => {
  test("has every page in every language", () => {
    const pages = pagesByPath();
    for (const locale of SITE_LOCALES) {
      for (const page of PAGE_IDS) {
        const content = pages.get(pagePath(locale, page));
        expect(content).toContain(`<html lang="${LANGUAGE_TAGS[locale]}">`);
        expect(content).toContain("</html>");
      }
    }
  });

  test("says the same things in every language", () => {
    for (const locale of SITE_LOCALES) {
      expect(shape(TEXTS[locale])).toEqual(shape(TEXTS.de));
    }
  });

  test("links only to pages and files it has", () => {
    const pages = pagesByPath();
    for (const [path, content] of pages) {
      for (const match of content.matchAll(INTERNAL_LINK)) {
        const target = match.groups?.path ?? "";
        const known = pages.has(target) || PUBLIC_FILE.test(target);
        expect(`${path} -> ${target}: ${known}`).toBe(
          `${path} -> ${target}: true`
        );
      }
    }
  });

  test("offers both downloads and the web app on the home pages", () => {
    const pages = pagesByPath();
    for (const locale of SITE_LOCALES) {
      const content = pages.get(pagePath(locale, "home")) ?? "";
      expect(content).toContain(DOWNLOADS.mac);
      expect(content).toContain(DOWNLOADS.windows);
      expect(content).toContain(`href="${MICROSOFT_STORE_URL}"`);
      expect(content).toContain(WEB_APP_URL);
    }
  });

  test("tells search engines and shared links what each page is", () => {
    const pages = pagesByPath();
    for (const locale of SITE_LOCALES) {
      for (const page of PAGE_IDS) {
        const content = pages.get(pagePath(locale, page)) ?? "";
        expect(content).toContain(
          `<link rel="canonical" href="${SITE_ORIGIN}${pagePath(locale, page)}" />`
        );
        expect(content).toContain(`${SITE_ORIGIN}${socialImagePath(locale)}`);
        expect(content).toContain('hreflang="x-default"');
      }
      const home = pages.get(pagePath(locale, "home")) ?? "";
      const data: unknown = JSON.parse(JSON_LD.exec(home)?.groups?.json ?? "");
      expect(data).toMatchObject({ "@context": "https://schema.org" });
    }
  });

  test("keeps the page for a missing address out of search results", () => {
    const missing = buildSite(ASSETS).find((file) => file.path === "404.html");
    expect(missing?.content).toContain(
      '<meta name="robots" content="noindex" />'
    );
    expect(missing?.content).not.toContain('rel="canonical"');
  });

  test("has a page for every GEDCOM extension tag, at its address", () => {
    const pages = pagesByPath();
    const index = pages.get(GEDCOM_EXTENSIONS_PATH) ?? "";
    const tags = GEDCOM_EXTENSIONS.map((extension) => extension.tag);
    expect(new Set(tags).size).toBe(tags.length);
    for (const tag of tags) {
      expect(tag).toMatch(/^_[A-Z]+$/u);
      const page = pages.get(`${GEDCOM_EXTENSIONS_PATH}${tag}/`) ?? "";
      const address = `${SITE_ORIGIN}${GEDCOM_EXTENSIONS_PATH}${tag}`;
      expect(page).toContain(`<code>${address}</code>`);
      expect(index).toContain(`id="${tag}"`);
    }
    for (const tag of [...CARRIED_TO_FIVE, ...CARRIED_TO_SEVEN]) {
      expect(index).toContain(`<code>${tag}</code>`);
      expect(tags).not.toContain(tag);
    }
  });

  test("has the places on the home page that other pages link to", () => {
    const home = pagesByPath().get(pagePath("de", "home")) ?? "";
    for (const anchor of Object.values(ANCHORS)) {
      expect(home).toContain(`id="${anchor}"`);
      expect(home).toContain(`#${anchor}"`);
    }
  });

  test("leads from every page to the sections and marks where it is", () => {
    const pages = pagesByPath();
    for (const locale of SITE_LOCALES) {
      const sections = (["guides", "glossary", "news", "faq"] as const).map(
        (section) => pagePath(locale, section)
      );
      for (const page of PAGE_IDS) {
        const content = pages.get(pagePath(locale, page)) ?? "";
        const header = content.slice(0, content.indexOf("<main"));
        for (const section of sections) {
          expect(header).toContain(`href="${section}"`);
        }
        expect(header).toContain('popovertarget="menu"');
      }
      expect(pages.get(pagePath(locale, "guides"))).toContain(
        `href="${pagePath(locale, "guides")}" aria-current="page"`
      );
      expect(pages.get(pagePath(locale, "kurrent"))).toContain(
        `href="${pagePath(locale, "glossary")}" aria-current="true"`
      );
    }
  });

  test("gives every page but the home page a trail back to it", () => {
    const pages = pagesByPath();
    for (const locale of SITE_LOCALES) {
      const home = `${SITE_ORIGIN}${pagePath(locale, "home")}`;
      for (const page of PAGE_IDS.filter((id) => id !== "home")) {
        const url = `${SITE_ORIGIN}${pagePath(locale, page)}`;
        const trail = graphOf(pages.get(pagePath(locale, page)) ?? "").find(
          (entry) =>
            typeof entry === "object" &&
            entry !== null &&
            "@type" in entry &&
            entry["@type"] === "BreadcrumbList"
        );
        const json = JSON.stringify(trail);
        expect(json).toContain('"@type":"BreadcrumbList"');
        expect(json).toContain(
          `"item":"${home}","name":"${TEXTS[locale].nav.homeCrumb}","position":1`
        );
        expect(json).toContain(`"item":"${url}"`);
      }
      const article = pages.get(pagePath(locale, "openGedcom")) ?? "";
      expect(article).toContain('class="crumbs"');
      expect(article).toContain(`href="${pagePath(locale, "guides")}"`);
    }
  });

  test("leads from the home page to the guides, the lexicon, the news and the questions", () => {
    const pages = pagesByPath();
    for (const locale of SITE_LOCALES) {
      const home = pages.get(pagePath(locale, "home")) ?? "";
      const main = home.slice(home.indexOf("<main"), home.indexOf("</main>"));
      for (const page of [
        "guides",
        "glossary",
        "news",
        "faq",
        "kurrent",
      ] as const) {
        expect(main).toContain(`href="${pagePath(locale, page)}"`);
      }
    }
  });

  test("names who runs the site", () => {
    expect(missingOperatorFields(OPERATOR)).toEqual([]);
    expect(missingOperatorFields({ ...OPERATOR, street: " " })).toEqual([
      "street",
    ]);
    const imprint = pagesByPath().get(pagePath("de", "imprint")) ?? "";
    expect(imprint).toContain(OPERATOR.street);
    expect(imprint).toContain(`mailto:${OPERATOR.email}`);
  });

  test("answers questions in a form search engines read, and takes mail", () => {
    const pages = pagesByPath();
    for (const locale of SITE_LOCALES) {
      const faq = pages.get(pagePath(locale, "faq")) ?? "";
      expect(graphOf(faq)[0]).toMatchObject({ "@type": "FAQPage" });
      for (const group of TEXTS[locale].faq.groups) {
        expect(faq).toContain(`href="#${group.id}"`);
        expect(faq).toContain(`id="${group.id}"`);
      }
      expect(faq).toContain(`mailto:${OPERATOR.email}?subject=`);
      const press = pages.get(pagePath(locale, "press")) ?? "";
      expect(press).toContain(`/shots/tree-${shotLocale(locale)}-light.webp`);
      expect(press).toContain(`mailto:${OPERATOR.email}?subject=`);
    }
  });

  test("explains every term of the lexicon under an anchor of its own", () => {
    const pages = pagesByPath();
    for (const locale of SITE_LOCALES) {
      const { glossary } = TEXTS[locale];
      const page = pages.get(pagePath(locale, "glossary")) ?? "";
      const anchors = GLOSSARY_IDS.map((id) =>
        termAnchor(glossary.terms[id].term)
      );
      expect(new Set(anchors).size).toBe(anchors.length);
      // The Kekulé calculator stands under its term with a first answer.
      expect(page).toContain(
        escapeHtml(
          kekuleAnswer(KEKULE_START, glossary.calculators.kekule, locale)[0] ??
            "missing answer"
        )
      );
      const ids = new Set(
        [...page.matchAll(ANCHOR_ID)].map((match) => match.groups?.id)
      );
      for (const match of page.matchAll(SAME_PAGE_LINK)) {
        expect(ids.has(match.groups?.anchor)).toBe(true);
      }
      const url = `${SITE_ORIGIN}${pagePath(locale, "glossary")}`;
      const [terms, article] = graphOf(page);
      expect(terms).toMatchObject({ "@type": "DefinedTermSet" });
      const termsJson = JSON.stringify(terms);
      for (const anchor of anchors) {
        expect(termsJson).toContain(`"url":"${url}#${anchor}"`);
      }
      expect(article).toMatchObject({
        "@type": "Article",
        datePublished: GLOSSARY_DATES.published,
      });
      for (const [id, links] of Object.entries(GLOSSARY_LINKS)) {
        expect(links.see ?? []).not.toContain(id);
        if (links.page) {
          expect(page).toContain(`href="${pagePath(locale, links.page)}"`);
        }
      }
    }
  });

  test("gives the most searched terms a page of their own", () => {
    const pages = pagesByPath();
    for (const locale of SITE_LOCALES) {
      const text = TEXTS[locale];
      const { glossary } = text;
      const lexicon = pages.get(pagePath(locale, "glossary")) ?? "";
      for (const id of TERM_PAGE_IDS) {
        const page = pages.get(pagePath(locale, id)) ?? "";
        const anchor = termAnchor(glossary.terms[id].term);
        expect(lexicon).toContain(`href="${pagePath(locale, id)}"`);
        expect(page).toContain(
          `href="${pagePath(locale, "glossary")}#${anchor}"`
        );
        const [article, term, crumbs] = graphOf(page);
        expect(article).toMatchObject({
          "@type": "Article",
          datePublished: ARTICLE_DATES[id].published,
        });
        expect(term).toMatchObject({
          "@type": "DefinedTerm",
          name: glossary.terms[id].term,
        });
        expect(crumbs).toMatchObject({ "@type": "BreadcrumbList" });
        for (const table of glossary.pages[id].sections.flatMap(
          (section) => section.table ?? []
        )) {
          for (const row of table.rows) {
            expect(row.length).toBe(table.head.length);
          }
        }
      }
      // The Kurrent writer and the calendar answer on their terms' pages.
      expect(pages.get(pagePath(locale, "kurrent"))).toContain(
        escapeHtml(toKurrent(KURRENT_START))
      );
      expect(pages.get(pagePath(locale, "kalender"))).toContain(
        escapeHtml(
          calendarAnswer(
            CALENDAR_START,
            "julian",
            glossary.calculators.calendar,
            locale
          )[0] ?? "missing answer"
        )
      );
    }
  });

  test("signs and dates every guide and comparison", () => {
    const pages = pagesByPath();
    const articles = [...GUIDE_IDS, ...COMPARISON_IDS, ...EXPLAINER_IDS];
    for (const locale of SITE_LOCALES) {
      const index = pages.get(pagePath(locale, "guides")) ?? "";
      for (const id of articles) {
        const page = pages.get(pagePath(locale, id)) ?? "";
        expect(graphOf(page)[0]).toMatchObject({
          "@type": "Article",
          author: { name: OPERATOR.name, url: AUTHOR.url },
          dateModified: ARTICLE_DATES[id].modified,
          datePublished: ARTICLE_DATES[id].published,
        });
        expect(page).toContain(`datetime="${ARTICLE_DATES[id].published}"`);
        expect(page).toContain(`src="${AUTHOR.photo}"`);
        expect(page).toContain(`href="${pagePath(locale, "guides")}"`);
        expect(index).toContain(`href="${pagePath(locale, id)}"`);
      }
    }
  });

  test("shows every article with its picture, the newest first", async () => {
    const pages = pagesByPath();
    const articles = [...GUIDE_IDS, ...COMPARISON_IDS, ...EXPLAINER_IDS];
    const newestFirst = articles.toSorted((a, b) =>
      ARTICLE_DATES[b].published.localeCompare(ARTICLE_DATES[a].published)
    );
    for (const locale of SITE_LOCALES) {
      const text = TEXTS[locale];
      const index = pages.get(pagePath(locale, "guides")) ?? "";
      const order = newestFirst.map((id) =>
        index.indexOf(`href="${pagePath(locale, id)}"`)
      );
      expect(order).toEqual(order.toSorted((a, b) => a - b));
      for (const id of articles) {
        const { shot } = heroOf(text, id);
        const page = pages.get(pagePath(locale, id)) ?? "";
        expect(page).toContain(`class="figure article-hero"`);
        expect(page).toContain(
          `/shots/${shot}-${shotLocale(locale)}-light.webp`
        );
        expect(index).toContain(
          `/shots/${shot}-${shotLocale(locale)}-light-960.webp`
        );
        for (const scheme of ["light", "dark"]) {
          for (const size of ["", "-960"]) {
            const file = new URL(
              `../../public/shots/${shot}-${shotLocale(locale)}-${scheme}${size}.webp`,
              import.meta.url
            );
            // oxlint-disable-next-line no-await-in-loop -- a handful of files
            expect(await Bun.file(file).exists()).toBe(true);
          }
        }
      }
    }
  });

  test("gives every guide its steps and every comparison its programs", () => {
    const pages = pagesByPath();
    for (const locale of SITE_LOCALES) {
      const text = TEXTS[locale];
      for (const id of GUIDE_IDS) {
        const guide = text.guides.items[id];
        const page = pages.get(pagePath(locale, id)) ?? "";
        expect(graphOf(page)[1]).toMatchObject({
          "@type": "HowTo",
          step: guide.steps.map((step) => ({ name: step.title })),
        });
        for (const item of [guide.hero, ...guide.steps.map((s) => s.figure)]) {
          if (item) {
            expect(page).toContain(
              `/shots/${item.shot}-${shotLocale(locale)}-light.webp`
            );
          }
        }
      }
      for (const id of COMPARISON_IDS) {
        const comparison = text.comparisons.items[id];
        const page = pages.get(pagePath(locale, id)) ?? "";
        expect(graphOf(page)[1]).toMatchObject({
          "@type": "ItemList",
          itemListElement: comparison.programs.map((program) => ({
            item: { name: program.name },
          })),
        });
        for (const program of comparison.programs) {
          expect(program.facts.length).toBe(comparison.columns.length);
          expect(page).toContain(`href="${program.url}"`);
        }
        const other = COMPARISON_IDS.find((item) => item !== id) ?? id;
        expect(page).toContain(`href="${pagePath(locale, other)}"`);
      }
      expectExplainers(pages, locale);
      const faq = pages.get(pagePath(locale, "faq")) ?? "";
      expect(faq).toContain(`href="${pagePath(locale, "compareLocal")}"`);
    }
  });

  // The download links only work while the release workflow uploads files
  // of exactly these names to exactly this repository.
  test("links to the files the release workflow uploads", async () => {
    const workflow = await Bun.file(RELEASE_WORKFLOW).text();
    const [, repository] = RELEASES_URL.split("github.com/");
    expect(workflow).toContain(repository?.replace("/releases", "") ?? "?");
    for (const system of DOWNLOAD_SYSTEMS) {
      expect(workflow).toContain(DOWNLOADS[system].split("/").at(-1) ?? "?");
    }
  });
});
