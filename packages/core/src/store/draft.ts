import { getTableColumns, getTableName } from "drizzle-orm";

import { uuidv7 } from "../ids";
import type { SqlStatement } from "../ports";
import {
  citationLinks,
  citations,
  eventParticipants,
  events,
  families,
  familyChildren,
  familyPartners,
  mediaItems,
  mediaLinks,
  personAssociations,
  personNames,
  persons,
  placeNames,
  places,
  posterDesigns,
  repositories,
  researchNotes,
  sources,
} from "../schema";
import type { TreeRows } from "../snapshot/types";
import { DraftUnsupportedError } from "./draft-unsupported";
import { allThatGoes, MENTIONS } from "./relations";
import type { SearchKind } from "./search";
import type { DomainTable } from "./tables";
import type { InsertValues, PatchValues, RowMatch, Tx } from "./tx";

type Values = Record<string, unknown>;

/** One write of a draft, kept as data so it can be shown and stored later. */
export type DraftOp =
  | { op: "insert"; table: DomainTable; id: string; values: Values }
  | { op: "update"; table: DomainTable; id: string; patch: Values }
  | { op: "updateMatching"; table: DomainTable; match: Values; patch: Values }
  | { op: "removeRecord"; table: DomainTable; id: string }
  | { op: "remove"; table: DomainTable; id: string }
  | { op: "removeMatching"; table: DomainTable; match: Values }
  | { op: "repointDesigns"; fromId: string; toId: string }
  | { op: "setMeta"; key: string; value: string }
  | { op: "reindexLater"; kind: SearchKind; id: string };

/** What one user action did to a draft. */
export interface DraftAction {
  id: string;
  /** Epoch milliseconds, for the timestamps the rows show until saved. */
  now: number;
  ops: readonly DraftOp[];
}

/**
 * A transaction that only takes notes. What a command writes to it is kept
 * as a list of operations: `applyActions` shows them on top of the stored
 * rows, `replayActions` writes them to the database once the page saves.
 */
export class DraftTx implements Tx {
  readonly id = uuidv7();
  readonly now: number;
  readonly ops: DraftOp[] = [];

  constructor(now: number) {
    this.now = now;
  }

  insert<T extends DomainTable>(table: T, values: InsertValues<T>): string {
    const id = values.id ?? uuidv7();
    this.ops.push({ id, op: "insert", table, values: { ...values, id } });
    return id;
  }

  // oxlint-disable-next-line class-methods-use-this -- part of the Tx contract
  insertMany(): void {
    throw new DraftUnsupportedError("A bulk insert");
  }

  update<T extends DomainTable>(
    table: T,
    id: string,
    patch: PatchValues<T>
  ): void {
    this.ops.push({ id, op: "update", patch: { ...patch }, table });
  }

  updateMatching<T extends DomainTable>(
    table: T,
    match: RowMatch<T>,
    patch: PatchValues<T>
  ): void {
    this.ops.push({
      match: { ...match },
      op: "updateMatching",
      patch: { ...patch },
      table,
    });
  }

  removeRecord(table: DomainTable, id: string): void {
    this.ops.push({ id, op: "removeRecord", table });
  }

  remove(table: DomainTable, id: string): void {
    this.ops.push({ id, op: "remove", table });
  }

  removeMatching<T extends DomainTable>(table: T, match: RowMatch<T>): void {
    this.ops.push({ match: { ...match }, op: "removeMatching", table });
  }

  repointDesigns(fromId: string, toId: string): void {
    this.ops.push({ fromId, op: "repointDesigns", toId });
  }

  setMeta(key: string, value: string): void {
    this.ops.push({ key, op: "setMeta", value });
  }

  // oxlint-disable-next-line class-methods-use-this -- part of the Tx contract
  raw(_statement: SqlStatement): void {
    throw new DraftUnsupportedError("A raw statement");
  }

  reindexLater(kind: SearchKind, id: string): void {
    this.ops.push({ id, kind, op: "reindexLater" });
  }
}

/** Runs `build` against a draft and returns what it did as one action. */
export const recordAction = <T>(
  build: (tx: Tx) => T,
  now: number
): { action: DraftAction; result: T } => {
  const tx = new DraftTx(now);
  const result = build(tx);
  return { action: { id: tx.id, now, ops: tx.ops }, result };
};

/** Writes recorded actions to a real transaction, in the order they happened. */
export const replayActions = (
  tx: Tx,
  actions: readonly DraftAction[]
): void => {
  for (const action of actions) {
    for (const op of action.ops) {
      switch (op.op) {
        case "insert": {
          tx.insert(op.table, op.values);
          break;
        }
        case "update": {
          tx.update(op.table, op.id, op.patch);
          break;
        }
        case "updateMatching": {
          tx.updateMatching(op.table, op.match, op.patch);
          break;
        }
        case "removeRecord": {
          tx.removeRecord(op.table, op.id);
          break;
        }
        case "remove": {
          tx.remove(op.table, op.id);
          break;
        }
        case "removeMatching": {
          tx.removeMatching(op.table, op.match);
          break;
        }
        case "repointDesigns": {
          tx.repointDesigns(op.fromId, op.toId);
          break;
        }
        case "setMeta": {
          tx.setMeta(op.key, op.value);
          break;
        }
        case "reindexLater": {
          tx.reindexLater(op.kind, op.id);
          break;
        }
        default:
      }
    }
  }
};

/**
 * A draft that never added the row `id`: without what it wrote to the row
 * and to the rows it added that point at it (the links of a file), even
 * those it has removed again. For a row the page let go of before saving.
 */
export const withoutAdded = (
  actions: readonly DraftAction[],
  id: string
): DraftAction[] => {
  const gone = new Set([id]);
  for (const action of actions) {
    for (const op of action.ops) {
      if (op.op === "insert" && Object.values(op.values).includes(id)) {
        gone.add(op.id);
      }
    }
  }
  return actions.flatMap((action) => {
    const ops = action.ops.filter((op) => !("id" in op && gone.has(op.id)));
    if (ops.length === action.ops.length) {
      return [action];
    }
    return ops.length > 0 ? [{ ...action, ops }] : [];
  });
};

type RowKey = Exclude<keyof TreeRows, "meta">;

/** Where the rows of each table sit in `TreeRows`. */
const ROW_KEYS = new Map<string, RowKey>(
  (
    [
      [persons, "persons"],
      [personNames, "names"],
      [families, "families"],
      [familyPartners, "familyPartners"],
      [familyChildren, "familyChildren"],
      [events, "events"],
      [eventParticipants, "eventParticipants"],
      [personAssociations, "associations"],
      [places, "places"],
      [placeNames, "placeNames"],
      [repositories, "repositories"],
      [sources, "sources"],
      [citations, "citations"],
      [citationLinks, "citationLinks"],
      [researchNotes, "notes"],
      [mediaItems, "media"],
      [mediaLinks, "mediaLinks"],
    ] as const
  ).map(([table, key]) => [getTableName(table), key])
);

type Row = Values & { id: string };
type Tables = Record<RowKey, Row[]>;

const rowKeyOf = (table: DomainTable): RowKey => {
  const key = ROW_KEYS.get(getTableName(table));
  if (!key) {
    throw new Error(`Not a domain table: ${getTableName(table)}`);
  }
  return key;
};

/** Designs of posters are no part of the tree a draft shows. */
const rowsIn =
  (tables: Tables) =>
  (table: DomainTable): readonly Row[] =>
    table === posterDesigns ? [] : tables[rowKeyOf(table)];

/** A new row as the database would hold it: defaults filled in, alive. */
export const newRow = (
  table: DomainTable,
  values: Values,
  now: number
): Row => {
  const columns: Record<string, { default?: unknown; hasDefault: boolean }> =
    getTableColumns(table);
  const row: Values = {};
  for (const [key, column] of Object.entries(columns)) {
    row[key] = values[key] ?? (column.hasDefault ? column.default : null);
  }
  return {
    ...row,
    createdAt: now,
    deletedAt: null,
    id: String(values.id),
    updatedAt: now,
  };
};

const matches = (row: Row, match: Values): boolean =>
  Object.entries(match).every(([key, value]) => row[key] === value);

const patched = (row: Row, patch: Values, now: number): Row => {
  const next: Row = { ...row, updatedAt: now };
  for (const [key, value] of Object.entries(patch)) {
    if (value !== undefined) {
      next[key] = value;
    }
  }
  return next;
};

const isOneOf = (ids: ReadonlySet<string>, value: unknown): boolean =>
  typeof value === "string" && ids.has(value);

/** What the columns say that mention a row which goes (`MENTIONS`). */
const withoutMentions = (tables: Tables, gone: ReadonlySet<string>) => {
  const patches = new Map<RowKey, Map<string, Values>>();
  for (const { becomes, column, of, table } of MENTIONS) {
    const key = rowKeyOf(table);
    for (const row of tables[key]) {
      const mentioned = row[column];
      if (isOneOf(gone, mentioned)) {
        const owner = tables[rowKeyOf(of)].find(({ id }) => id === mentioned);
        const value = becomes === "inherits" ? (owner?.[column] ?? null) : null;
        const byId = patches.get(key) ?? new Map<string, Values>();
        patches.set(key, byId);
        byId.set(row.id, { ...byId.get(row.id), [column]: value });
      }
    }
  }
  return patches;
};

const removeRecord = (tables: Tables, id: string, now: number): void => {
  const gone = allThatGoes(rowsIn(tables), [id]);
  for (const [key, patches] of withoutMentions(tables, gone)) {
    tables[key] = tables[key].map((row) => {
      const patch = patches.get(row.id);
      return patch ? patched(row, patch, now) : row;
    });
  }
  for (const key of ROW_KEYS.values()) {
    if (tables[key].some((row) => gone.has(row.id))) {
      tables[key] = tables[key].filter((row) => !gone.has(row.id));
    }
  }
};

const applyOp = (
  tables: Tables,
  meta: Map<string, string>,
  op: DraftOp,
  now: number
): void => {
  if ("table" in op && op.table === posterDesigns) {
    // Designs of posters are no part of the tree a draft shows.
    return;
  }
  switch (op.op) {
    case "insert": {
      const key = rowKeyOf(op.table);
      tables[key] = [...tables[key], newRow(op.table, op.values, now)];
      break;
    }
    case "update": {
      const key = rowKeyOf(op.table);
      tables[key] = tables[key].map((row) =>
        row.id === op.id ? patched(row, op.patch, now) : row
      );
      break;
    }
    case "updateMatching": {
      const key = rowKeyOf(op.table);
      tables[key] = tables[key].map((row) =>
        matches(row, op.match) ? patched(row, op.patch, now) : row
      );
      break;
    }
    case "removeRecord": {
      removeRecord(tables, op.id, now);
      break;
    }
    case "remove": {
      const key = rowKeyOf(op.table);
      tables[key] = tables[key].filter((row) => row.id !== op.id);
      break;
    }
    case "removeMatching": {
      const key = rowKeyOf(op.table);
      tables[key] = tables[key].filter((row) => !matches(row, op.match));
      break;
    }
    case "setMeta": {
      meta.set(op.key, op.value);
      break;
    }
    case "repointDesigns":
    case "reindexLater": {
      // Neither designs nor the search index are part of the rows a draft shows.
      break;
    }
    default:
  }
};

/**
 * The stored rows with a draft's actions on top: what the tree will hold
 * once the draft is saved. Rows no action touched stay the same objects.
 */
export const applyActions = (
  rows: TreeRows,
  actions: readonly DraftAction[]
): TreeRows => {
  if (actions.length === 0) {
    return rows;
  }
  const { meta: metaRows, ...stored } = rows;
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- rows are handled by column name here; every write below keeps their shape
  const tables = { ...stored } as unknown as Tables;
  const meta = new Map(metaRows.map((row) => [row.key, row.value]));
  for (const action of actions) {
    for (const op of action.ops) {
      applyOp(tables, meta, op, action.now);
    }
  }
  return {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see above
    ...(tables as unknown as Omit<TreeRows, "meta">),
    meta: [...meta].map(([key, value]) => ({ key, value })),
  };
};

/** A row a draft removed: what it was and which action took it away. */
export interface RemovedRow {
  /** Where the row sat in `TreeRows`, e.g. `events`. */
  rows: Exclude<keyof TreeRows, "meta">;
  row: { id: string };
  /**
   * The action to take back so the row returns; see `DraftAction.id`.
   * `null` when there is nothing to bring back: the draft has added the
   * same link again, and taking the removal back would leave it twice.
   */
  actionId: string | null;
}

/** What a draft changes, by row id (ids are unique across tables). */
export interface DraftDiff {
  added: ReadonlySet<string>;
  changed: ReadonlySet<string>;
  removed: ReadonlyMap<string, RemovedRow>;
  /**
   * How many steps the draft holds: the actions that still show in the rows.
   * What one action did to several rows (an event with its participants, a
   * record with its links) is one step, and so are several changes to one row.
   */
  size: number;
}

export const NO_DIFF: DraftDiff = {
  added: new Set(),
  changed: new Set(),
  removed: new Map(),
  size: 0,
};

/** Whether a row holds other values than before; its timestamps do not count. */
const differs = (a: Values, b: Values): boolean =>
  Object.keys(a).some(
    (key) =>
      key !== "updatedAt" &&
      a[key] !== b[key] &&
      JSON.stringify(a[key]) !== JSON.stringify(b[key])
  );

/**
 * What a link row joins. Two rows that join the same are one link to
 * whoever reads the page, whatever their ids are.
 */
const JOINS: Partial<Record<RowKey, readonly string[]>> = {
  citationLinks: ["citationId", "targetKind", "targetId"],
  familyChildren: ["familyId", "childId"],
  familyPartners: ["familyId", "personId"],
  mediaLinks: ["mediaId", "targetKind", "targetId"],
};

/** The links among the rows a draft added, by what they join. */
const addedLinks = (
  key: RowKey,
  before: readonly Row[],
  shown: readonly Row[]
): { has: (row: Row) => boolean } => {
  const columns = JOINS[key];
  if (!columns) {
    return { has: () => false };
  }
  const joined = (row: Row): string =>
    columns.map((column) => String(row[column])).join("\n");
  const stored = new Set(before.map((row) => row.id));
  const added = new Set(shown.filter((row) => !stored.has(row.id)).map(joined));
  return { has: (row) => added.has(joined(row)) };
};

/** Per deleted record of a draft: the stored rows that went with it. */
type GoneWith = (op: Extract<DraftOp, { op: "removeRecord" }>) => Set<string>;

const goneWithin = (stored: TreeRows): GoneWith => {
  const known = new Map<string, Set<string>>();
  const rowsOf = rowsIn(stored);
  return ({ id }) => {
    const gone = known.get(id) ?? allThatGoes(rowsOf, [id]);
    known.set(id, gone);
    return gone;
  };
};

/** The action that removed a row for good, i.e. the last one that did. */
const removerOf = (
  actions: readonly DraftAction[],
  key: RowKey,
  row: Row,
  goneWith: GoneWith
): string | null => {
  for (const action of actions.toReversed()) {
    for (const op of action.ops) {
      const direct =
        op.op === "remove" && rowKeyOf(op.table) === key && op.id === row.id;
      const matched =
        op.op === "removeMatching" &&
        rowKeyOf(op.table) === key &&
        matches(row, op.match);
      const along = op.op === "removeRecord" && goneWith(op).has(row.id);
      if (direct || matched || along) {
        return action.id;
      }
    }
  }
  return null;
};

/** Which action first wrote to a row: the step its change is counted as. */
const writerOf = (
  actions: readonly DraftAction[],
  key: RowKey,
  row: Row,
  goneWith: GoneWith
): string => {
  for (const action of actions) {
    for (const op of action.ops) {
      const direct =
        (op.op === "insert" || op.op === "update") &&
        rowKeyOf(op.table) === key &&
        op.id === row.id;
      const matched =
        op.op === "updateMatching" &&
        rowKeyOf(op.table) === key &&
        matches(row, op.match);
      const emptied =
        op.op === "removeRecord" &&
        MENTIONS.some(
          ({ column, table }) =>
            rowKeyOf(table) === key && isOneOf(goneWith(op), row[column])
        );
      if (direct || matched || emptied) {
        return action.id;
      }
    }
  }
  return row.id;
};

/**
 * Compares the stored rows with the rows a draft shows (`applyActions`).
 * A change that was taken back by a later one does not count.
 */
export const diffRows = (
  stored: TreeRows,
  shown: TreeRows,
  actions: readonly DraftAction[]
): DraftDiff => {
  if (stored === shown) {
    return NO_DIFF;
  }
  const added = new Set<string>();
  const changed = new Set<string>();
  const removed = new Map<string, RemovedRow>();
  const steps = new Set<string>();
  const goneWith = goneWithin(stored);
  for (const key of ROW_KEYS.values()) {
    if (stored[key] === shown[key]) {
      continue;
    }
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- rows are compared by column name
    const before = stored[key] as unknown as Row[];
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see above
    const shownRows = shown[key] as unknown as Row[];
    const after = new Map(shownRows.map((row) => [row.id, row]));
    const again = addedLinks(key, before, shownRows);
    for (const row of before) {
      const now = after.get(row.id);
      if (!now) {
        const actionId = again.has(row)
          ? null
          : removerOf(actions, key, row, goneWith);
        removed.set(row.id, { actionId, row, rows: key });
        steps.add(actionId ?? row.id);
      } else if (now !== row && differs(row, now)) {
        changed.add(row.id);
        steps.add(writerOf(actions, key, row, goneWith));
      }
      after.delete(row.id);
    }
    for (const row of after.values()) {
      added.add(row.id);
      steps.add(writerOf(actions, key, row, goneWith));
    }
  }
  return { added, changed, removed, size: steps.size };
};
