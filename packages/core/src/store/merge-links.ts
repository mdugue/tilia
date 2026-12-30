import { citationLinks, mediaLinks, researchNotes } from "../schema";
import type {
  GedcomExtensionNode,
  ParentRelation,
  TargetKind,
} from "../schema";
import { targetKey } from "../snapshot/types";
import type {
  CitationLink,
  EventParticipant,
  FamilyChild,
  MediaLink,
  PersonAssociation,
  TargetKey,
  TreeSnapshot,
} from "../snapshot/types";
import { norm } from "../tree-merge/keys";
import type { Tx } from "./tx";

/*
 * What hangs on a record that becomes one with another: its citations, its
 * pictures and its notes. The same citation or picture at both records is
 * one link afterwards, which keeps what either of them said; where they say
 * it differently (two captions, two regions), both links stay. A person or
 * child who would stand twice at an event or in a family goes the same way.
 */

/** What files said beyond the fields: the nodes of both, each once. */
export const joinedNodes = (
  kept: GedcomExtensionNode[] | null,
  further: GedcomExtensionNode[] | null
): GedcomExtensionNode[] | null => {
  const known = new Set((kept ?? []).map((node) => JSON.stringify(node)));
  const added = (further ?? []).filter(
    (node) => !known.has(JSON.stringify(node))
  );
  return added.length > 0 ? [...(kept ?? []), ...added] : kept;
};

/** Whether a row already says all that it is to say for both. */
export const saysAll = <Row extends object>(
  row: Row,
  both: Partial<Row>
): boolean => JSON.stringify({ ...row, ...both }) === JSON.stringify(row);

const isUnsaid = (value: unknown): boolean =>
  value === null || (typeof value === "string" && !value.trim());

const isAlike = (a: unknown, b: unknown): boolean =>
  typeof a === "string" && typeof b === "string"
    ? norm(a) === norm(b)
    : JSON.stringify(a) === JSON.stringify(b);

interface Extended {
  extensions: GedcomExtensionNode[] | null;
}

/**
 * What one row says for two, from the columns that may be left out:
 * whatever either of them says, and `null` where they say it differently.
 */
const saidByBoth =
  <Row extends Extended, Column extends keyof Row>(
    ...columns: readonly Column[]
  ) =>
  (kept: Row, other: Row): Pick<Row, Column | "extensions"> | null => {
    const extensions = joinedNodes(kept.extensions, other.extensions);
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the loop fills in every column
    const both = { extensions } as Pick<Row, Column | "extensions">;
    for (const column of columns) {
      if (isUnsaid(kept[column])) {
        both[column] = other[column];
      } else if (
        isUnsaid(other[column]) ||
        isAlike(kept[column], other[column])
      ) {
        both[column] = kept[column];
      } else {
        return null;
      }
    }
    return both;
  };

export const citationLinkForBoth = saidByBoth<CitationLink, "informant">(
  "informant"
);

const mediaLinkForBoth = saidByBoth<MediaLink, "caption" | "cropRect">(
  "caption",
  "cropRect"
);

/** The same person in one role at one event. */
export const participantForBoth = saidByBoth<
  EventParticipant,
  "age" | "note" | "personPhrase" | "roleDetail"
>("age", "note", "personPhrase", "roleDetail");

/** The same tie between two persons. */
export const tieForBoth = saidByBoth<PersonAssociation, "roleDetail">(
  "roleDetail"
);

/**
 * Lets a row `there` that means the same thing (`isSame`) and does not
 * contradict `row` speak for it too: one that says all of it already, else
 * the first that can be filled in. Gives that row's id and what has to be
 * written to it, `null` where `row` has to stay a row of its own.
 */
export const foldInto = <Row extends { id: string }, Said extends Partial<Row>>(
  there: Row[],
  row: Row,
  isSame: (kept: Row) => boolean,
  forBoth: (kept: Row, other: Row) => Said | null
): { id: string; patch: Said | null } | null => {
  const fitting = there.flatMap((kept, index) => {
    const both = isSame(kept) ? forBoth(kept, row) : null;
    return both ? [{ both, index, isFull: saysAll(kept, both), kept }] : [];
  });
  const twin = fitting.find((found) => found.isFull) ?? fitting[0];
  if (!twin) {
    return null;
  }
  there[twin.index] = { ...twin.kept, ...twin.both };
  return { id: twin.kept.id, patch: twin.isFull ? null : twin.both };
};

/** The place after the rows already there. */
export const nextSortOrder = (rows: readonly { sortOrder: number }[]): number =>
  Math.max(-1, ...rows.map((row) => row.sortOrder)) + 1;

/** The two partner places of a family. */
export type Slot = 1 | 2;

type ChildSaid = Pick<
  FamilyChild,
  "extensions" | "relationToPartner1" | "relationToPartner2"
>;

/**
 * A child twice in one family: a relation nobody knew is taken from the
 * other row. `other` names its relations by the places of the row kept.
 * `places` are those with a partner in the family each row comes from; left
 * out where both rows are of one family. What stands at an empty one is no
 * statement about the partner who comes to it: "biological" is what a new
 * row holds, and a file's "adopted" is written to both places of a family
 * with one parent. It counts only where nobody says more, and never against
 * what is said. Two known relations that differ are for `settle` to decide.
 */
export const childForBoth = (
  kept: FamilyChild,
  other: ChildSaid,
  settle: (
    slot: Slot,
    kept: ParentRelation,
    other: ParentRelation
  ) => ParentRelation,
  places?: { kept: ReadonlySet<Slot>; other: ReadonlySet<Slot> }
): ChildSaid => {
  const relationAt = (slot: Slot): ParentRelation => {
    const column = slot === 1 ? "relationToPartner1" : "relationToPartner2";
    const rows = [
      { places: places?.kept, relation: kept[column] },
      { places: places?.other, relation: other[column] },
    ];
    const said = rows.filter((row) => row.places?.has(slot) ?? true);
    const [first, second] = said.filter((row) => row.relation !== "unknown");
    if (first && second && first.relation !== second.relation) {
      return settle(slot, first.relation, second.relation);
    }
    const filled = rows.find(
      ({ relation }) => relation !== "unknown" && relation !== "biological"
    );
    return (first ?? filled ?? said[0])?.relation ?? kept[column];
  };
  return {
    extensions: joinedNodes(kept.extensions, other.extensions),
    relationToPartner1: relationAt(1),
    relationToPartner2: relationAt(2),
  };
};

/**
 * Moves links from record to record within one merge. It remembers what it
 * moved, so several records can move to one, one after the other.
 */
export class LinkMover {
  private readonly tx: Tx;
  private readonly snapshot: TreeSnapshot;
  private readonly cited = new Map<TargetKey, CitationLink[]>();
  private readonly shown = new Map<TargetKey, MediaLink[]>();

  constructor(tx: Tx, snapshot: TreeSnapshot) {
    this.tx = tx;
    this.snapshot = snapshot;
  }

  citations(kind: TargetKind, fromId: string, toId: string): void {
    const { snapshot, tx } = this;
    const to = targetKey(kind, toId);
    const there = this.cited.get(to) ?? [
      ...(snapshot.citationLinksByTarget.get(to) ?? []),
    ];
    this.cited.set(to, there);
    for (const link of snapshot.citationLinksByTarget.get(
      targetKey(kind, fromId)
    ) ?? []) {
      const twin = foldInto(
        there,
        link,
        (kept) => kept.citationId === link.citationId,
        citationLinkForBoth
      );
      if (twin) {
        if (twin.patch) {
          tx.update(citationLinks, twin.id, twin.patch);
        }
        tx.remove(citationLinks, link.id);
      } else {
        there.push(link);
        tx.update(citationLinks, link.id, { targetId: toId });
      }
    }
  }

  media(kind: TargetKind, fromId: string, toId: string): void {
    const { snapshot, tx } = this;
    const to = targetKey(kind, toId);
    const there = this.shown.get(to) ?? [
      ...(snapshot.mediaLinksByTarget.get(to) ?? []),
    ];
    this.shown.set(to, there);
    for (const link of snapshot.mediaLinksByTarget.get(
      targetKey(kind, fromId)
    ) ?? []) {
      const twin = foldInto(
        there,
        link,
        (kept) => kept.mediaId === link.mediaId,
        mediaLinkForBoth
      );
      if (twin) {
        if (twin.patch) {
          tx.update(mediaLinks, twin.id, twin.patch);
        }
        tx.remove(mediaLinks, link.id);
      } else {
        // After the pictures already there, in the order they had.
        const sortOrder = nextSortOrder(there);
        there.push({ ...link, sortOrder });
        tx.update(mediaLinks, link.id, { sortOrder, targetId: toId });
      }
    }
  }

  notes(kind: TargetKind, fromId: string, toId: string): void {
    for (const note of this.snapshot.notesByTarget.get(
      targetKey(kind, fromId)
    ) ?? []) {
      this.tx.update(researchNotes, note.id, { targetId: toId });
    }
  }

  /** Citations, pictures and notes of a record. */
  all(kind: TargetKind, fromId: string, toId: string): void {
    this.citations(kind, fromId, toId);
    this.media(kind, fromId, toId);
    this.notes(kind, fromId, toId);
  }
}
