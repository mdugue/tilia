import type { SiteText, Tutorial } from "../content/types";
import { html } from "../html";
import type { Markup } from "../html";
import { SITE_ORIGIN, VIDEO_UPLOADED, video } from "../links";
import type { VideoId } from "../links";
import type { SiteLocale } from "../site-locales";
import { SIZES, imageSet } from "./shot";

const POSTER_WIDTH = 1280;
const POSTER_HEIGHT = 720;
const POSTER_SMALL = 640;

/**
 * A tutorial as its own poster, a link to YouTube. The page script turns a
 * click into the player (`client.ts`); nothing comes from YouTube before.
 */
export const poster = (
  id: VideoId,
  item: Tutorial,
  play: string,
  place: keyof typeof SIZES,
  locale: SiteLocale
): Markup => {
  const where = video(id, locale);
  return html`
    <a
      class="shot video"
      href="${where.watch}"
      data-embed="${where.embed}"
      data-title="${item.title}"
    >
      <img
        src="${where.poster}.webp"
        srcset="${imageSet(where.poster, POSTER_SMALL, POSTER_WIDTH)}"
        sizes="${SIZES[place]}"
        width="${POSTER_WIDTH}"
        height="${POSTER_HEIGHT}"
        alt="${item.alt}"
        loading="lazy"
        decoding="async"
      />
      <span class="button button-primary video-play">${play}</span>
    </a>
  `;
};

/** A tutorial within an article, with what it shows and the note on YouTube. */
export const videoFigure = (
  id: VideoId,
  text: SiteText["videos"],
  locale: SiteLocale
): Markup => {
  const item = text.items[id];
  return html`
    <figure class="figure">
      ${poster(id, item, text.play, "text", locale)}
      <figcaption>${item.caption} ${text.note}</figcaption>
    </figure>
  `;
};

/** A tutorial as search engines read it. */
export const videoData = (
  id: VideoId,
  item: Tutorial,
  locale: SiteLocale
): object => {
  const where = video(id, locale);
  return {
    "@type": "VideoObject",
    description: item.caption,
    duration: where.duration,
    embedUrl: where.player,
    inLanguage: locale,
    name: item.title,
    thumbnailUrl: `${SITE_ORIGIN}${where.poster}.webp`,
    uploadDate: VIDEO_UPLOADED,
    url: where.watch,
  };
};
