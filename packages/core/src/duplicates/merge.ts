import {
  citationLinks,
  citations,
  events,
  mediaLinks,
  placeNames,
  places,
  repositories,
  researchNotes,
  sources,
} from "../schema";
import type { GedcomExtensionNode, TargetKind } from "../schema";
import { placeChain } from "../snapshot/selectors";
import { targetKey } from "../snapshot/types";
import type { CitationLink, MediaLink, TreeSnapshot } from "../snapshot/types";
import { addNote, addPlaceName } from "../store/commands";
import { extensionsTakingIn, identitiesOf } from "../store/merge";
import type { Tx } from "../store/tx";
import { norm } from "../tree-merge/keys";
import { carryKeptApart, keptApart, pairKey } from "./apart";
import {
  compareRecords,
  keepFirst,
  leadingRecord,
  rowsOfKind,
  unchosenValues,
} from "./fields";
import type {
  ComparedField,
  MergeField,
  MergeKind,
  UnchosenValue,
} from "./fields";
import {
  citationEntry,
  isAtOdds,
  isSameCitation,
  placesConflict,
} from "./likeness";

/*
 * Several records of one place, source, archive or citation become one.
 * Everything that refers to one of them refers to the one that stays, and
 * nothing that differs is dropped: another name of a place stays as a
 * further name, any other value that was not chosen is written down in a
 * note of the record (ADR 016).
 */

export interface RecordMerge {
  kind: MergeKind;
  /** The record that stays; its links and its identity remain valid. */
  keepId: string;
  otherIds: readonly string[];
  /** The record whose value leads, for fields where that was chosen. */
  choices?: Partial<Record<MergeField, string>>;
}

export interface MergeWords {
  /** Puts the values not chosen into words, for the note of the record. */
  note: (kind: MergeKind, values: readonly UnchosenValue[]) => string;
}

/** The records as a merge: the one used most stays. */
export const mergeOf = (
  snapshot: TreeSnapshot,
  kind: MergeKind,
  ids: readonly string[],
  choices?: RecordMerge["choices"]
): RecordMerge => {
  const [keepId = "", ...otherIds] = keepFirst(snapshot, kind, ids);
  return { choices, keepId, kind, otherIds };
};

const idsOf = ({ keepId, otherIds }: RecordMerge): string[] => [
  keepId,
  ...otherIds,
];

/**
 * Whether the records can be one: they exist, they are several, no place
 * lies in another of them, and citations are of one source. `sourceAt`
 * names the source a citation has once other merges are done.
 */
export const canMergeRecords = (
  snapshot: TreeSnapshot,
  kind: MergeKind,
  ids: readonly string[],
  sourceAt: (sourceId: string) => string = (sourceId) => sourceId
): boolean => {
  const rows = rowsOfKind(snapshot, kind);
  const all = new Set(ids);
  if (all.size < 2 || all.size !== ids.length) {
    return false;
  }
  if (!ids.every((id) => rows.has(id))) {
    return false;
  }
  if (kind === "place") {
    return ids.every((id) =>
      placeChain(snapshot, id)
        .slice(1)
        .every((parent) => !all.has(parent.id))
    );
  }
  return (
    kind !== "citation" ||
    new Set(
      ids.map((id) => sourceAt(snapshot.citations.get(id)?.sourceId ?? ""))
    ).size === 1
  );
};

/** Groups of rows that are alike, each compared with all of its group. */
const alikeGroups = <Row extends { id: string }>(
  rows: readonly Row[],
  keyOf: (row: Row) => string,
  areOne: (a: Row, b: Row) => boolean
): Row[][] => {
  const groups = new Map<string, Row[][]>();
  for (const row of rows) {
    const key = keyOf(row);
    if (key) {
      const known = groups.get(key) ?? [];
      const home = known.find((group) =>
        group.every((other) => areOne(row, other))
      );
      if (home) {
        home.push(row);
      } else {
        known.push([row]);
      }
      groups.set(key, known);
    }
  }
  return [...groups.values()].flat().filter((group) => group.length > 1);
};

/**
 * What becomes one along with the records: places of the same name inside
 * places that are one, however deep, and equal citations of sources that
 * are one. A pair called different stays two.
 */
export const mergesInside = (
  snapshot: TreeSnapshot,
  merge: RecordMerge
): RecordMerge[] => {
  const apart = keptApart(snapshot);
  const isJudged = (a: { id: string }, b: { id: string }): boolean =>
    apart.has(pairKey(a.id, b.id));
  if (merge.kind === "source") {
    return alikeGroups(
      idsOf(merge)
        .flatMap((id) => snapshot.citationsBySource.get(id) ?? [])
        .map((citation) => citationEntry(snapshot, citation)),
      ({ page }) => page,
      (a, b) => !isJudged(a, b) && isSameCitation(a, b)
    ).map((group) =>
      mergeOf(
        snapshot,
        "citation",
        group.map(({ id }) => id)
      )
    );
  }
  if (merge.kind !== "place") {
    return [];
  }
  return alikeGroups(
    idsOf(merge).flatMap((id) => snapshot.placeChildren.get(id) ?? []),
    ({ name }) => norm(name),
    (a, b) => !(isJudged(a, b) || placesConflict(a, b))
  ).flatMap((group) => {
    const inner = mergeOf(
      snapshot,
      "place",
      group.map(({ id }) => id)
    );
    return [inner, ...mergesInside(snapshot, inner)];
  });
};

/** Merges that share a record are one merge; the first one names who stays. */
const combined = (merges: readonly RecordMerge[]): RecordMerge[] => {
  interface Home {
    merge: RecordMerge;
    ids: Set<string>;
    order: number;
  }
  const homes = new Map<string, Home>();
  for (const [order, merge] of merges.entries()) {
    const known = idsOf(merge)
      .flatMap((id) => homes.get(id) ?? [])
      .toSorted((a, b) => a.order - b.order);
    const [home = { ids: new Set<string>(), merge, order }] = known;
    for (const id of [
      ...idsOf(merge),
      ...known.flatMap(({ ids }) => [...ids]),
    ]) {
      home.ids.add(id);
      homes.set(id, home);
    }
  }
  return [...new Set(homes.values())].map(({ ids, merge }) => ({
    ...merge,
    otherIds: [...ids].filter((id) => id !== merge.keepId),
  }));
};

/**
 * The merges without those that would put a place inside itself: A lies in
 * C and D in B, so A and B can become one or C and D, but not both.
 */
const withoutLoops = (
  snapshot: TreeSnapshot,
  merges: readonly RecordMerge[]
): RecordMerge[] => {
  const members = new Map<string, readonly string[]>();
  const around = (ids: readonly string[]): string[] =>
    ids.flatMap((id) => snapshot.places.get(id)?.parentId ?? []);
  return merges.filter((merge) => {
    if (merge.kind !== "place") {
      return true;
    }
    const ids = idsOf(merge);
    const own = new Set(ids);
    const seen = new Set<string>();
    let next = around(ids);
    while (next.length > 0) {
      const reached = next.flatMap((id) => members.get(id) ?? [id]);
      if (reached.some((id) => own.has(id))) {
        return false;
      }
      const fresh = reached.filter((id) => !seen.has(id));
      for (const id of fresh) {
        seen.add(id);
      }
      next = around(fresh);
    }
    for (const id of ids) {
      members.set(id, ids);
    }
    return true;
  });
};

const TABLES = {
  citation: citations,
  place: places,
  repository: repositories,
  source: sources,
} as const;

/** Values of these columns are written one after the other, none is chosen. */
const JOINED = {
  citation: ["note"],
  place: [],
  repository: ["note"],
  source: ["text", "note"],
} as const satisfies Record<MergeKind, readonly string[]>;

const PARAGRAPH = "\n\n";

/** The texts below each other, each that says something new once. */
const joinedText = (texts: readonly (string | null)[]): string | null => {
  const kept: string[] = [];
  for (const text of texts) {
    const said = text?.trim();
    if (said && !kept.some((other) => norm(other).includes(norm(said)))) {
      kept.push(said);
    }
  }
  return kept.length > 0 ? kept.join(PARAGRAPH) : null;
};

/** What files said beyond the fields: the nodes of both, each once. */
const joinedNodes = (
  kept: GedcomExtensionNode[] | null,
  further: GedcomExtensionNode[] | null
): GedcomExtensionNode[] | null => {
  const known = new Set((kept ?? []).map((node) => JSON.stringify(node)));
  const added = (further ?? []).filter(
    (node) => !known.has(JSON.stringify(node))
  );
  return added.length > 0 ? [...(kept ?? []), ...added] : kept;
};

/** A row that says nothing beyond its fields can give way to its double. */
const isPlain = ({
  extensions,
}: {
  extensions: GedcomExtensionNode[] | null;
}): boolean => (extensions ?? []).length === 0;

/** One run of `mergeRecords`: which record each of them becomes. */
class Merging {
  readonly tx: Tx;
  readonly snapshot: TreeSnapshot;
  readonly words: MergeWords;
  readonly into: ReadonlyMap<string, string>;

  constructor(
    tx: Tx,
    snapshot: TreeSnapshot,
    words: MergeWords,
    merges: readonly RecordMerge[]
  ) {
    this.tx = tx;
    this.snapshot = snapshot;
    this.words = words;
    this.into = new Map(
      merges.flatMap(({ keepId, otherIds }) =>
        otherIds.map((id): [string, string] => [id, keepId])
      )
    );
  }

  /** The record this one is part of afterwards. */
  at(id: string): string {
    return this.into.get(id) ?? id;
  }

  /** The kept record takes the chosen values and the identities of all. */
  fill(merge: RecordMerge): void {
    const { keepId, kind } = merge;
    const { snapshot, tx } = this;
    const ids = idsOf(merge);
    const rows = rowsOfKind(snapshot, kind);
    const recordOf = (id: string): Record<string, unknown> => ({
      ...rows.get(id),
    });
    const compared = compareRecords(snapshot, kind, ids);
    const chosenOf = (entry: ComparedField): string =>
      leadingRecord(entry, ids, merge.choices);
    const patch: Record<string, unknown> = {};
    for (const entry of compared) {
      const from = recordOf(chosenOf(entry));
      for (const column of entry.columns) {
        patch[column] = from[column] ?? null;
      }
    }
    for (const column of ["parentId", "repositoryId"]) {
      const target = patch[column];
      if (typeof target === "string") {
        patch[column] = this.at(target);
      }
    }
    for (const column of JOINED[kind]) {
      patch[column] = joinedText(
        ids.map((id) => {
          const text = recordOf(id)[column];
          return typeof text === "string" ? text : null;
        })
      );
    }
    patch.extensions = this.extensionsOf(merge);
    const unchosen = unchosenValues(compared, ids, chosenOf);
    const isName = ({ field }: UnchosenValue): boolean =>
      kind === "place" && field === "name";
    const noted = unchosen.filter((value) => !isName(value));
    const note = noted.length > 0 ? this.words.note(kind, noted) : "";
    if (note && kind === "place") {
      addNote(tx, { id: keepId, kind }, note);
    } else if (note) {
      patch.note = joinedText([
        typeof patch.note === "string" ? patch.note : null,
        note,
      ]);
    }
    tx.update(
      TABLES[kind],
      keepId,
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- columns and values both come from rows of this table
      patch
    );
    if (kind === "place") {
      this.names(
        merge,
        unchosen.filter(isName).map(({ id }) => snapshot.places.get(id)?.name)
      );
    }
  }

  private extensionsOf({
    keepId,
    kind,
    otherIds,
  }: RecordMerge): GedcomExtensionNode[] | null {
    const rows = rowsOfKind(this.snapshot, kind);
    const keep = rows.get(keepId);
    let extensions = keep?.extensions ?? null;
    for (const id of otherIds) {
      const other = rows.get(id);
      if (keep && other) {
        extensions = extensionsTakingIn(
          { ...keep, extensions },
          // A citation has no identity of its own in a file.
          kind === "citation" ? [] : identitiesOf(other),
          other.extensions
        );
      }
    }
    return extensions;
  }

  /** Further names move along, and the names not chosen join them. */
  private names(
    { keepId, otherIds }: RecordMerge,
    unchosen: readonly (string | undefined)[]
  ): void {
    const { snapshot, tx } = this;
    const stated = snapshot.placeNamesByPlace.get(keepId) ?? [];
    const keyOf = (name: (typeof stated)[number]): string =>
      [norm(name.name), name.language ?? "", name.dateValue ?? ""].join("|");
    const known = new Set(stated.map(keyOf));
    const spelled = new Set(stated.map(({ name }) => norm(name)));
    for (const otherId of otherIds) {
      for (const name of snapshot.placeNamesByPlace.get(otherId) ?? []) {
        if (known.has(keyOf(name))) {
          tx.remove(placeNames, name.id);
        } else {
          known.add(keyOf(name));
          spelled.add(norm(name.name));
          tx.update(placeNames, name.id, { placeId: keepId });
        }
      }
    }
    for (const name of unchosen) {
      if (name && !spelled.has(norm(name))) {
        spelled.add(norm(name));
        addPlaceName(tx, keepId, { name });
      }
    }
  }

  /** Rows that name one of the others name the kept record. */
  references({ keepId, kind, otherIds }: RecordMerge): void {
    const { snapshot, tx } = this;
    for (const otherId of otherIds) {
      if (kind === "place") {
        // The search knows a person by the places of their events.
        for (const { id } of snapshot.eventsByPlace.get(otherId) ?? []) {
          for (const { personId } of snapshot.participantsByEvent.get(id) ??
            []) {
            if (personId) {
              tx.reindexLater("person", personId);
            }
          }
        }
        tx.updateMatching(places, { parentId: otherId }, { parentId: keepId });
        tx.updateMatching(events, { placeId: otherId }, { placeId: keepId });
      } else if (kind === "repository") {
        tx.updateMatching(
          sources,
          { repositoryId: otherId },
          { repositoryId: keepId }
        );
      } else if (kind === "source") {
        for (const { id } of snapshot.citationsBySource.get(otherId) ?? []) {
          tx.reindexLater("citation", id);
        }
        tx.updateMatching(
          citations,
          { sourceId: otherId },
          { sourceId: keepId }
        );
      }
    }
  }

  /** Citations of a statement: one that would stand twice stands once. */
  citationLinks(merges: readonly RecordMerge[]): void {
    const { snapshot, tx } = this;
    const links = new Map<string, CitationLink>();
    for (const merge of merges) {
      for (const id of idsOf(merge)) {
        for (const link of [
          ...(snapshot.citationLinksByTarget.get(targetKey(merge.kind, id)) ??
            []),
          ...(snapshot.citationLinksByCitation.get(id) ?? []),
        ]) {
          links.set(link.id, link);
        }
      }
    }
    const kept = new Map<string, CitationLink>();
    const isMoved = (link: CitationLink): boolean =>
      this.into.has(link.citationId) || this.into.has(link.targetId);
    // Links that stay where they are come first: they are the ones kept.
    for (const link of [...links.values()].toSorted(
      (a, b) => Number(isMoved(a)) - Number(isMoved(b))
    )) {
      const citationId = this.at(link.citationId);
      const targetId = this.at(link.targetId);
      const key = `${citationId}|${link.targetKind}|${targetId}`;
      const twin = kept.get(key);
      const isAtOddsWithTwin =
        twin !== undefined && isAtOdds(twin.informant, link.informant);
      if (!twin || isAtOddsWithTwin) {
        if (!twin) {
          kept.set(key, link);
        }
        if (isMoved(link)) {
          tx.update(citationLinks, link.id, { citationId, targetId });
        }
      } else {
        const informant = twin.informant ?? link.informant;
        const extensions = joinedNodes(twin.extensions, link.extensions);
        if (informant !== twin.informant || extensions !== twin.extensions) {
          kept.set(key, { ...twin, extensions, informant });
          tx.update(citationLinks, twin.id, { extensions, informant });
        }
        tx.remove(citationLinks, link.id);
      }
    }
  }

  /** Pictures and notes of the others move to the kept record. */
  attached({ keepId, kind, otherIds }: RecordMerge): void {
    const { snapshot, tx } = this;
    const target: TargetKind = kind;
    const shown = [
      ...(snapshot.mediaLinksByTarget.get(targetKey(target, keepId)) ?? []),
    ];
    const read = new Set(
      (snapshot.notesByTarget.get(targetKey(target, keepId)) ?? []).map(
        ({ body }) => norm(body)
      )
    );
    const addsNothing = (link: MediaLink): boolean =>
      isPlain(link) &&
      shown.some(
        (other) =>
          other.mediaId === link.mediaId &&
          (link.cropRect === null ||
            JSON.stringify(link.cropRect) === JSON.stringify(other.cropRect)) &&
          (!link.caption || norm(link.caption) === norm(other.caption))
      );
    let sortOrder = Math.max(-1, ...shown.map((link) => link.sortOrder)) + 1;
    for (const otherId of otherIds) {
      const from = targetKey(target, otherId);
      for (const link of snapshot.mediaLinksByTarget.get(from) ?? []) {
        if (addsNothing(link)) {
          tx.remove(mediaLinks, link.id);
        } else {
          shown.push(link);
          tx.update(mediaLinks, link.id, { sortOrder, targetId: keepId });
          sortOrder += 1;
        }
      }
      for (const note of snapshot.notesByTarget.get(from) ?? []) {
        if (read.has(norm(note.body)) && isPlain(note)) {
          tx.remove(researchNotes, note.id);
        } else {
          read.add(norm(note.body));
          tx.update(researchNotes, note.id, { targetId: keepId });
        }
      }
    }
  }
}

/**
 * Makes one record of each of the merges, as one undoable change. What
 * becomes one along with them (`mergesInside`) is up to the caller, who
 * shows it first.
 */
export const mergeRecords = (
  tx: Tx,
  snapshot: TreeSnapshot,
  asked: readonly RecordMerge[],
  words: MergeWords
): void => {
  const possible = combined(asked);
  const sourceAt = new Map(
    possible.flatMap(({ keepId, otherIds }) =>
      otherIds.map((id): [string, string] => [id, keepId])
    )
  );
  for (const merge of possible) {
    // Citations of two sources are of one once those are.
    const isPossible = canMergeRecords(
      snapshot,
      merge.kind,
      idsOf(merge),
      (sourceId) => sourceAt.get(sourceId) ?? sourceId
    );
    if (!isPossible) {
      throw new Error(`These records cannot become one ${merge.kind}`);
    }
  }
  const merges = withoutLoops(snapshot, possible);
  const merging = new Merging(tx, snapshot, words, merges);
  for (const merge of merges) {
    merging.references(merge);
  }
  for (const merge of merges) {
    merging.fill(merge);
    merging.attached(merge);
  }
  merging.citationLinks(merges);
  for (const { kind, otherIds } of merges) {
    for (const id of otherIds) {
      tx.remove(TABLES[kind], id);
    }
  }
  carryKeptApart(tx, snapshot, merging.into);
};

/** Puts a place inside another one: "Hainsberg" into Freital. */
export const placeInside = (
  tx: Tx,
  placeId: string,
  parentId: string
): void => {
  tx.update(places, placeId, { parentId });
};
