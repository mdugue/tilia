import { citationLinks, mediaLinks, researchNotes } from "../schema";
import type { GedcomExtensionNode, TargetKind } from "../schema";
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

/** One value of two where at most one is given or both are the same. */
const oneOf = <T>(kept: T, other: T): { value: T } | null => {
  if (other === null || JSON.stringify(kept) === JSON.stringify(other)) {
    return { value: kept };
  }
  return kept === null ? { value: other } : null;
};

const textOrNull = (text: string | null): string | null =>
  text?.trim() ? text.trim() : null;

/** Whether a row already says all that it is to say for both. */
export const saysAll = <Row extends object>(
  row: Row,
  both: Partial<Row>
): boolean => JSON.stringify({ ...row, ...both }) === JSON.stringify(row);

/** What the link that stays says for both, `null` where they differ. */
export const citationLinkForBoth = (
  kept: CitationLink,
  other: CitationLink
): Pick<CitationLink, "extensions" | "informant"> | null => {
  const informant = oneOf(kept.informant, other.informant);
  return (
    informant && {
      extensions: joinedNodes(kept.extensions, other.extensions),
      informant: informant.value,
    }
  );
};

/** What the link that stays says for both, `null` where they differ. */
export const mediaLinkForBoth = (
  kept: MediaLink,
  other: MediaLink
): Pick<MediaLink, "caption" | "cropRect" | "extensions"> | null => {
  const caption = oneOf(textOrNull(kept.caption), textOrNull(other.caption));
  const cropRect = oneOf(kept.cropRect, other.cropRect);
  return (
    caption &&
    cropRect && {
      caption: caption.value,
      cropRect: cropRect.value,
      extensions: joinedNodes(kept.extensions, other.extensions),
    }
  );
};

/** The same person twice in one role at one event, `null` where they differ. */
export const participantForBoth = (
  kept: EventParticipant,
  other: EventParticipant
): Pick<
  EventParticipant,
  "age" | "extensions" | "note" | "personPhrase" | "roleDetail"
> | null => {
  const age = oneOf(textOrNull(kept.age), textOrNull(other.age));
  const note = oneOf(textOrNull(kept.note), textOrNull(other.note));
  const personPhrase = oneOf(
    textOrNull(kept.personPhrase),
    textOrNull(other.personPhrase)
  );
  const roleDetail = oneOf(
    textOrNull(kept.roleDetail),
    textOrNull(other.roleDetail)
  );
  return (
    age &&
    note &&
    personPhrase &&
    roleDetail && {
      age: age.value,
      extensions: joinedNodes(kept.extensions, other.extensions),
      note: note.value,
      personPhrase: personPhrase.value,
      roleDetail: roleDetail.value,
    }
  );
};

/** The same tie between two persons twice, `null` where they differ. */
export const tieForBoth = (
  kept: PersonAssociation,
  other: PersonAssociation
): Pick<PersonAssociation, "extensions" | "roleDetail"> | null => {
  const roleDetail = oneOf(
    textOrNull(kept.roleDetail),
    textOrNull(other.roleDetail)
  );
  return (
    roleDetail && {
      extensions: joinedNodes(kept.extensions, other.extensions),
      roleDetail: roleDetail.value,
    }
  );
};

/**
 * A child twice in one family: a relation nobody knew is taken from the
 * other row. `other` names its relations by the places of the row kept.
 */
export const childForBoth = (
  kept: FamilyChild,
  other: Pick<
    FamilyChild,
    "extensions" | "relationToPartner1" | "relationToPartner2"
  >
): Pick<
  FamilyChild,
  "extensions" | "relationToPartner1" | "relationToPartner2"
> => ({
  extensions: joinedNodes(kept.extensions, other.extensions),
  relationToPartner1:
    kept.relationToPartner1 === "unknown"
      ? other.relationToPartner1
      : kept.relationToPartner1,
  relationToPartner2:
    kept.relationToPartner2 === "unknown"
      ? other.relationToPartner2
      : kept.relationToPartner2,
});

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
      const index = there.findIndex(
        (other) =>
          other.citationId === link.citationId &&
          citationLinkForBoth(other, link) !== null
      );
      const twin = there[index];
      const both = twin && citationLinkForBoth(twin, link);
      if (twin && both) {
        if (!saysAll(twin, both)) {
          there[index] = { ...twin, ...both };
          tx.update(citationLinks, twin.id, both);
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
      const index = there.findIndex(
        (other) =>
          other.mediaId === link.mediaId &&
          mediaLinkForBoth(other, link) !== null
      );
      const twin = there[index];
      const both = twin && mediaLinkForBoth(twin, link);
      if (twin && both) {
        if (!saysAll(twin, both)) {
          there[index] = { ...twin, ...both };
          tx.update(mediaLinks, twin.id, both);
        }
        tx.remove(mediaLinks, link.id);
      } else {
        // After the pictures already there, in the order they had.
        const sortOrder =
          Math.max(-1, ...there.map((other) => other.sortOrder)) + 1;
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
