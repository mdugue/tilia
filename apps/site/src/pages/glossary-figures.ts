import type { GlossaryFigure, GlossaryFigureId } from "../content/types";
import { html } from "../html";
import type { Markup } from "../html";
import type { SiteLocale } from "../site-locales";
import { FIGURE_PLACES as places } from "./figure-places";
import { imageSet } from "./shot";

/**
 * The pictures of the lexicon: scenes of paper (`scripts/paper`) without a
 * word in them, so one picture serves all languages. The words stand over it
 * as text, where the scene says they belong (`figure-places.ts`, percent of
 * width and height). Their size follows the width of the picture.
 */
const PICTURE_WIDTH = 1280;
const PICTURE_HEIGHT = 800;
const PICTURE_SMALL = 640;

/** Average shared centimorgans (Shared cM Project, version 4). */
const SHARED_CM = [3485, 2613, 1754, 866, 229, 73] as const;
const NUMBER_LOCALES: Readonly<Record<SiteLocale, string>> = {
  de: "de-DE",
  en: "en-GB",
  es: "es",
  fr: "fr-FR",
  pt: "pt-BR",
};

/** The words of a picture by the name of their place. */
const wordsOf = (
  id: GlossaryFigureId,
  { labels }: GlossaryFigure,
  locale: SiteLocale
): Record<string, string> => {
  switch (id) {
    // The numbers after Kekulé are the names of the places.
    case "ahnenschwund":
    case "kekule": {
      return Object.fromEntries(
        Object.keys(places[id]).map((number) => [number, number])
      );
    }
    case "centimorgan": {
      const format = new Intl.NumberFormat(NUMBER_LOCALES[locale]);
      return Object.fromEntries(
        SHARED_CM.flatMap((cm, index) => [
          [`label${index + 1}`, labels[index] ?? ""],
          [`value${index + 1}`, `${format.format(cm)}\u{A0}cM`],
        ])
      );
    }
    case "cousin2": {
      const order = Object.keys(places.cousin2);
      return Object.fromEntries(
        order.map((place, index) => [place, labels[index] ?? ""])
      );
    }
    case "faecher":
    case "forms": {
      return Object.fromEntries(
        labels.map((label, index) => [`label${index + 1}`, label])
      );
    }
    default: {
      return {};
    }
  }
};

const words = (
  id: GlossaryFigureId,
  figure: GlossaryFigure,
  locale: SiteLocale
): Markup[] => {
  const texts = wordsOf(id, figure, locale);
  return Object.entries<number[]>(places[id]).map(
    ([place, [x = 0, y = 0]]) =>
      html`<span data-place="${place}" style="left:${x}%;top:${y}%"
        >${texts[place] ?? ""}</span
      >`
  );
};

const picture = (
  id: GlossaryFigureId,
  figure: GlossaryFigure,
  locale: SiteLocale
): Markup => html`
  <div class="term-picture" data-figure="${id}">
    <img
      src="/lexicon/${id}.webp"
      srcset="${imageSet(`/lexicon/${id}`, PICTURE_SMALL, PICTURE_WIDTH)}"
      sizes="(min-width: 30rem) 30rem, 100vw"
      width="${PICTURE_WIDTH}"
      height="${PICTURE_HEIGHT}"
      alt="${figure.alt}"
      loading="lazy"
      decoding="async"
    />
    <div aria-hidden="true">${words(id, figure, locale)}</div>
  </div>
`;

/** A picture with its caption; on a card the caption stands beside the name. */
export const glossaryFigure = (
  id: GlossaryFigureId,
  figure: GlossaryFigure,
  locale: SiteLocale,
  withCaption = true
): Markup => html`
  <figure class="term-figure">
    ${picture(id, figure, locale)}
    ${withCaption ? html`<figcaption>${figure.caption}</figcaption>` : null}
  </figure>
`;
