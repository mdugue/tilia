import { html } from "./html";
import type { Markup } from "./html";

/** The space after the end of a sentence. */
const AFTER_SENTENCE = /(?<=[.!?]) /u;

/** A headline of several sentences, each starting on a line of its own. */
export const headline = (title: string): Markup =>
  html`${title
    .split(AFTER_SENTENCE)
    .map((sentence) => html`<span class="sentence">${sentence}</span> `)}`;
