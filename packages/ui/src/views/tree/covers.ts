/*
 * What lies over the persons of a view: the card, and the tools at its edge.
 * A picture fits into the room they leave, and on the way to the next view
 * they stay above everybody.
 */
const COVERS =
  "[data-slot='life-card'], [data-slot='life-card-pill'], [data-slot='toolbar']";

/** The part of the page a view stands in. */
export const pageOf = (view: Element | null): Element | null =>
  view?.closest("[data-slot='page-body']") ?? null;

export const coversIn = (page: Element | null): Element[] =>
  page ? [...page.querySelectorAll(COVERS)] : [];
