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
  ctx.sourceSystem = (pathValue(head, "SOUR") ?? "").trim().toUpperCase();
};

type Kin = ReadonlyMap<string, readonly string[]>;

/** Child to parents and parent to children, from the family rows. */
const directLines = (ctx: ImportContext): { parents: Kin; children: Kin } => {
  const partners = new Map<string, string[]>();
  for (const row of ctx.rows.partners) {
    const list = partners.get(row.familyId) ?? [];
    list.push(row.personId);
    partners.set(row.familyId, list);
  }
  const parents = new Map<string, string[]>();
  const children = new Map<string, string[]>();
  for (const row of ctx.rows.children) {
    for (const parentId of partners.get(row.familyId) ?? []) {
      const above = parents.get(row.childId) ?? [];
      above.push(parentId);
      parents.set(row.childId, above);
      const list = children.get(parentId) ?? [];
      list.push(row.childId);
      children.set(parentId, list);
    }
  }
  return { children, parents };
};

/**
 * How many persons stand above (or below) each one, in one pass: a person
 * reached over two lines counts twice, which is close enough to choose
 * whom to count exactly. A line that leads back to itself ends there.
 */
const roughCounts = (
  ids: readonly string[],
  next: Kin
): Map<string, number> => {
  const counts = new Map<string, number>();
  const open = new Set<string>();
  const count = (id: string): number => {
    const known = counts.get(id);
    if (known !== undefined || open.has(id)) {
      return known ?? 0;
    }
    open.add(id);
    let total = 0;
    for (const other of next.get(id) ?? []) {
      total += 1 + count(other);
    }
    open.delete(id);
    counts.set(id, total);
    return total;
  };
  for (const id of ids) {
    count(id);
  }
  return counts;
};

const reach = (id: string, next: Kin): number => {
  const seen = new Set<string>([id]);
  const pending = [...(next.get(id) ?? [])];
  for (let other = pending.pop(); other !== undefined; other = pending.pop()) {
    if (!seen.has(other)) {
      seen.add(other);
      pending.push(...(next.get(other) ?? []));
    }
  }
  return seen.size - 1;
};

/** Counted exactly; the rough count only picks them. */
const CANDIDATES = 8;

/**
 * The person with the most relatives in direct line, ancestors and
 * descendants together: the one whose tree shows most of the file. The
 * first of several with the same number.
 */
const mostRelated = (ctx: ImportContext): string | null => {
  const { children, parents } = directLines(ctx);
  const ids = ctx.persons.map((person) => person.target.id);
  const above = roughCounts(ids, parents);
  const below = roughCounts(ids, children);
  const rough = (id: string): number =>
    (above.get(id) ?? 0) + (below.get(id) ?? 0);
  const candidates = ids
    .map((id, index) => ({ id, index, score: rough(id) }))
    .toSorted(
      (left, right) => right.score - left.score || left.index - right.index
    )
    .slice(0, CANDIDATES)
    .toSorted((left, right) => left.index - right.index);
  let best: string | null = null;
  let most = -1;
  for (const { id } of candidates) {
    const count = reach(id, parents) + reach(id, children);
    if (count > most) {
      most = count;
      best = id;
    }
  }
  return best;
};

/**
 * Home person: `HEAD._HOME` / `_ROOT` if it resolves, else the person with
 * the most ancestors and descendants.
 */
export const homePersonOf = (ctx: ImportContext): string | null => {
  const pointer = ctx.header?.children.find(
    (child) => HOME_PERSON_TAGS.has(child.tag) && child.pointer !== undefined
  )?.pointer;
  return ctx.personIds.get(pointer ?? "") ?? mostRelated(ctx);
};
