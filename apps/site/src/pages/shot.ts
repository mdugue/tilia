import type { Figure, ShotName, SiteLocale } from "../content/types";
import { html } from "../html";
import type { Markup } from "../html";

const SHOT_WIDTH = 1920;
const SHOT_HEIGHT = 1200;
/** The smaller copy of every screenshot, for narrow and 1x screens. */
const SHOT_SMALL = 960;
/**
 * How wide a screenshot is shown: the hero fills the page, the others 8/13,
 * one within a text the width of the text, the one at the top of an article
 * a little wider, one in the list of articles a column of it, and a video
 * poster on the home page half of the page.
 */
export const SIZES = {
  article: "(min-width: 64rem) 60rem, 92vw",
  card: "(min-width: 64rem) 20rem, (min-width: 40rem) 45vw, 92vw",
  hero: "(min-width: 75rem) 70rem, 92vw",
  showcase: "(min-width: 56rem) min(43rem, 57vw), 92vw",
  text: "(min-width: 48rem) 44rem, 92vw",
  video: "(min-width: 48rem) min(34rem, 45vw), 92vw",
} as const;
type Place = keyof typeof SIZES;

/** A picture in two widths: `<base>.webp` and the smaller `<base>-<small>.webp`. */
export const imageSet = (base: string, small: number, large: number): string =>
  `${base}-${small}.webp ${small}w, ${base}.webp ${large}w`;

const shotSet = (name: string): string =>
  imageSet(`/shots/${name}`, SHOT_SMALL, SHOT_WIDTH);

/** A screenshot in a window frame; the dark one where the system is dark. */
export const shot = (
  name: ShotName,
  locale: SiteLocale,
  alt: string,
  place: Place,
  eager = place === "hero"
): Markup => html`
  <picture class="shot">
    <source
      srcset="${shotSet(`${name}-${locale}-dark`)}"
      sizes="${SIZES[place]}"
      media="(prefers-color-scheme: dark)"
      type="image/webp"
    />
    <img
      src="/shots/${name}-${locale}-light.webp"
      srcset="${shotSet(`${name}-${locale}-light`)}"
      sizes="${SIZES[place]}"
      width="${SHOT_WIDTH}"
      height="${SHOT_HEIGHT}"
      alt="${alt}"
      loading="${eager ? "eager" : "lazy"}"
      fetchpriority="${eager ? "high" : "auto"}"
      decoding="async"
    />
  </picture>
`;

/** A screenshot within a text, with its caption. */
export const figure = (item: Figure, locale: SiteLocale): Markup => html`
  <figure class="figure">
    ${shot(item.shot, locale, item.alt, "text")}
    <figcaption>${item.caption}</figcaption>
  </figure>
`;

/** The picture at the top of an article, wider than the text. */
export const articleHero = (item: Figure, locale: SiteLocale): Markup => html`
  <figure class="figure article-hero">
    ${shot(item.shot, locale, item.alt, "article", true)}
    <figcaption>${item.caption}</figcaption>
  </figure>
`;

/** The address of a screenshot, for structured data and shared links. */
export const shotUrl = (name: ShotName, locale: SiteLocale): string =>
  `/shots/${name}-${locale}-light.webp`;
