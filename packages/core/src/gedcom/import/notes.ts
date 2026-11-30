import { toExtension } from "../shared/extensions.ts";
import { decodeTaskPriority, decodeTaskStatus } from "../shared/vocabulary.ts";
import { childValue } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";
import { newId, orNull, preserve, warn } from "./context.ts";
import type { ImportContext, Target } from "./context.ts";

const isPlainNote = (candidate: GedcomNode): boolean =>
  candidate.tag === "NOTE" &&
  candidate.pointer === undefined &&
  candidate.value !== undefined &&
  candidate.children.length === 0;

/** The text of a note that fits a plain `note` column, else undefined. */
export const plainNoteText = (candidate: GedcomNode): string | undefined =>
  isPlainNote(candidate) ? candidate.value : undefined;

/**
 * The text of a note Tilia wrote for a column of its own, recognisable by
 * a single marker child such as `_DESC Y`; undefined for any other note.
 */
export const markedNote = (
  candidate: GedcomNode,
  marker: string
): { text: string; flag: string } | undefined => {
  const [child, ...others] = candidate.children;
  const isMarked =
    candidate.tag === "NOTE" &&
    candidate.pointer === undefined &&
    candidate.value !== undefined &&
    child?.tag === marker &&
    child.children.length === 0 &&
    others.length === 0;
  return isMarked
    ? { flag: child.value ?? "", text: candidate.value ?? "" }
    : undefined;
};

const attachSharedNote = (
  ctx: ImportContext,
  target: Target,
  pointer: string,
  reference: GedcomNode
): boolean => {
  const record = ctx.noteRecords.get(pointer);
  if (!record) {
    warn(ctx, `Note ${pointer} does not exist; the reference was kept as is`);
    return false;
  }
  const isFirstUse = !ctx.usedNoteRecords.has(pointer);
  ctx.usedNoteRecords.add(pointer);
  const recordExtensions = isFirstUse
    ? preserve(ctx, record.children)
    : record.children.map(toExtension);
  ctx.rows.notes.push({
    body: record.value ?? "",
    extensions: orNull([
      ...recordExtensions,
      ...preserve(ctx, reference.children),
    ]),
    gedcomXref: pointer,
    id: newId(),
    targetId: target.id,
    targetKind: target.kind,
  });
  return true;
};

/**
 * Turns a NOTE / SNOTE structure into a research note of the target. A
 * shared note becomes one row per reference, all carrying its xref.
 */
export const attachNote = (
  ctx: ImportContext,
  target: Target,
  note: GedcomNode
): boolean => {
  if (note.pointer !== undefined) {
    return attachSharedNote(ctx, target, note.pointer, note);
  }
  if (note.value === undefined && note.children.length === 0) {
    return true;
  }
  ctx.rows.notes.push({
    body: note.value ?? "",
    extensions: orNull(preserve(ctx, note.children)),
    gedcomXref: null,
    id: newId(),
    targetId: target.id,
    targetKind: target.kind,
  });
  return true;
};

const TASK_TAGS: ReadonlySet<string> = new Set([
  "DESC",
  "NOTE",
  "STAT",
  "_PRTY",
]);

const isSimpleTask = (todo: GedcomNode): boolean =>
  todo.pointer === undefined &&
  todo.children.every(
    (child) =>
      TASK_TAGS.has(child.tag) &&
      child.pointer === undefined &&
      child.children.length === 0
  );

/**
 * Reads a `_TODO` structure (Family Historian, RootsMagic, Legacy) as a
 * research task when it only has fields a task can hold.
 */
export const attachTask = (
  ctx: ImportContext,
  target: Target | null,
  todo: GedcomNode
): boolean => {
  const title = todo.value ?? childValue(todo, "DESC");
  const tags = todo.children.map((child) => child.tag);
  const hasDuplicates = new Set(tags).size !== tags.length;
  if (!title || hasDuplicates || !isSimpleTask(todo)) {
    return false;
  }
  if (todo.value !== undefined && childValue(todo, "DESC") !== undefined) {
    return false;
  }
  ctx.rows.tasks.push({
    completedAt: null,
    description: childValue(todo, "NOTE") ?? null,
    id: newId(),
    priority: decodeTaskPriority(childValue(todo, "_PRTY")),
    status: decodeTaskStatus(childValue(todo, "STAT")),
    targetId: target?.id ?? null,
    targetKind: target?.kind ?? null,
    title,
  });
  return true;
};
