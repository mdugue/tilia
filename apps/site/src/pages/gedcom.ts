import type { SiteLocale } from "../content/types";
import {
  CARRIED_TO_FIVE,
  CARRIED_TO_SEVEN,
  GEDCOM_EXTENSIONS,
  GEDCOM_EXTENSIONS_PATH,
} from "../gedcom";
import type { GedcomExtension } from "../gedcom";
import { html } from "../html";
import type { Markup } from "../html";
import { SITE_ORIGIN } from "../links";
import { titled } from "./layout";
import type { PageContent } from "./layout";

/** These pages are a reference for programs and their authors. */
export const GEDCOM_LOCALE: SiteLocale = "en";

export const extensionPath = (tag: string): string =>
  `${GEDCOM_EXTENSIONS_PATH}${tag}/`;

/** The address a GEDCOM 7 file declares the tag with. */
const extensionUri = (tag: string): string =>
  `${SITE_ORIGIN}${GEDCOM_EXTENSIONS_PATH}${tag}`;

const facts = (extension: GedcomExtension): Markup => html`
  <dl class="facts">
    <dt>Address</dt>
    <dd><code>${extensionUri(extension.tag)}</code></dd>
    <dt>Stands under</dt>
    <dd>${extension.under}</dd>
    <dt>Payload</dt>
    <dd>${extension.payload}</dd>
    ${
      extension.origin
        ? html`<dt>Defined by</dt>
            <dd>${extension.origin}</dd>`
        : null
    }
  </dl>
  <p>${extension.meaning}</p>
`;

const tagList = (tags: readonly string[]): Markup => html`
  <p>
    ${tags.map((tag, index) => html`${index > 0 ? ", " : ""}<code>${tag}</code>`)}
  </p>
`;

const INDEX_TITLE = "GEDCOM extension tags";
const INDEX_DESCRIPTION =
  "The extension tags Urahn writes into GEDCOM files, and what each of them means.";

/** All tags on one page; it also answers for tags Urahn only passes on. */
export const extensionIndexPage = (): PageContent => ({
  body: html`
    <article class="prose">
      <h1>${INDEX_TITLE}</h1>
      <p class="lead">
        Urahn writes GEDCOM 5.5.1 and 7.0. Where the standard has a structure,
        it uses that. This page lists the tags it adds for everything else. A
        GEDCOM 7 file declares each of them in its header with an address below
        this page.
      </p>
      ${GEDCOM_EXTENSIONS.map(
        (extension) => html`
          <h2 id="${extension.tag}">
            <a href="${extensionPath(extension.tag)}"
              ><code>${extension.tag}</code></a
            >
          </h2>
          ${facts(extension)}
        `
      )}
      <h2 id="other-tags">Tags of other programs</h2>
      <p>
        Urahn drops nothing it reads. A structure it has no field for is kept
        and written back where it stood, under the tag the other program gave
        it. If the file it came from declared an address for that tag, Urahn
        declares the same one. If not, the tag gets an address below this page
        that leads here: its meaning is the one its own program gave it.
      </p>
      <h2 id="carried">Standard tags of the other version</h2>
      <p>
        GEDCOM 7 dropped some tags of GEDCOM 5.5.1. What a file said with them
        is written into a GEDCOM 7 file under the same tag with an underscore:
      </p>
      ${tagList(CARRIED_TO_SEVEN)}
      <p>
        The other way round, a GEDCOM 5.5.1 file carries these structures of
        GEDCOM 7 under their tag with an underscore, with the meaning GEDCOM 7
        gives them:
      </p>
      ${tagList(CARRIED_TO_FIVE)}
    </article>
  `,
  description: INDEX_DESCRIPTION,
  title: titled(INDEX_TITLE),
});

/** One tag at the address its declaration names. */
export const extensionPage = (extension: GedcomExtension): PageContent => ({
  body: html`
    <article class="prose">
      <h1><code>${extension.tag}</code></h1>
      <p class="lead">A GEDCOM extension tag as Urahn writes and reads it.</p>
      ${facts(extension)}
      <p><a href="${GEDCOM_EXTENSIONS_PATH}">All extension tags of Urahn</a></p>
    </article>
  `,
  description: `The GEDCOM extension tag ${extension.tag} as Urahn writes and reads it.`,
  title: titled(`${extension.tag} (GEDCOM)`),
});
