import { HOME_PERSON_TAGS } from "../shared/meta.ts";
import { decodePlaceType } from "../shared/vocabulary.ts";
import { pathValue } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";
import type { ImportContext } from "./context.ts";

/** Remembers the header and reads what steers the mapping from it. */
export const readHeader = (ctx: ImportContext, head: GedcomNode): void => {
  ctx.header = head;
  const form = pathValue(head, "PLAC", "FORM");
  ctx.placeForm = form ? form.split(",").map(decodePlaceType) : [];
};

/** Home person: `HEAD._HOME` / `_ROOT` if it resolves, else the first INDI. */
export const homePersonOf = (ctx: ImportContext): string | null => {
  const pointer = ctx.header?.children.find(
    (child) => HOME_PERSON_TAGS.has(child.tag) && child.pointer !== undefined
  )?.pointer;
  return ctx.personIds.get(pointer ?? "") ?? ctx.persons[0]?.target.id ?? null;
};
