import { kilometres } from "../distance";
import { columnsOf, isWithinChain, saysOf } from "../duplicates/fields";
import type { MergeField, MergeRows } from "../duplicates/fields";
import type { FamilyType, ParentRelation, Sex } from "../schema";
import type { TreeSnapshot } from "../snapshot/types";
import { isSaidIn, norm } from "./keys";

/*
 * What a person, a union, a place or a source can say only once: where the
 * file says it differently, nothing can stand beside the value here, so the
 * user is asked. The value not chosen is kept in a note, another name of a
 * place as a further name (ADR 016).
 */

/** Records a file and the tree share that belong to no person. */
export type RecordKind = "place" | "source" | "repository";

/** A field of such a record; the text of a source is one of its own. */
export type RecordField = MergeField | "text";

interface Asked {
  /** Names the question and the file's answer, however often it is read. */
  key: string;
  /** The person, family or record here it is about; the child of a tie. */
  hereId: string;
}

export type Conflict = Asked &
  (
    | { kind: RecordKind; incomingId: string; field: RecordField }
    | { kind: "sex"; here: Sex; theirs: Sex }
    | { kind: "union"; here: FamilyType; theirs: FamilyType }
    | {
        kind: "relation";
        parentId: string;
        here: ParentRelation;
        theirs: ParentRelation;
      }
  );

export type ConflictSide = "here" | "file";

/**
 * Puts what one side says into words, with what it is about ("Autor:
 * Meier"), for the note that keeps it.
 */
export type ConflictWords = (
  conflict: Conflict,
  side: ConflictSide,
  trees: Readonly<Record<ConflictSide, TreeSnapshot>>
) => string;

/** One record and the tree it is in. */
interface Told<K extends RecordKind> {
  row: MergeRows[K];
  tree: TreeSnapshot;
}

/** Places found on two maps are seldom at the same spot. */
const SAME_SPOT_KM = 1;

/** Two positions as `saysOf` has them: "48.50000 9.50000". */
const areSameSpot = (one: string, other: string): boolean => {
  const [a, b] = [one, other].map((says) => {
    const [lat = 0, lng = 0] = says.split(" ").map(Number);
    return { lat, lng };
  });
  return a !== undefined && b !== undefined && kilometres(a, b) <= SAME_SPOT_KM;
};

/** One of the two says where a place lies in fewer words. */
const areSameChain = (one: string, other: string): boolean => {
  const [a, b] = [one.split("\n"), other.split("\n")];
  return isWithinChain(a, b) || isWithinChain(b, a);
};

const isFurtherName = (
  tree: TreeSnapshot,
  placeId: string,
  name: string
): boolean =>
  (tree.placeNamesByPlace.get(placeId) ?? []).some(
    (further) => norm(further.name) === name
  );

/** What a field of a record takes along when it is taken from there. */
export const takenWith = <K extends RecordKind>(
  kind: K,
  field: RecordField,
  row: MergeRows[K]
): Record<string, unknown> => {
  const valueOf = (column: string): unknown => Reflect.get(row, column) ?? null;
  const values = Object.fromEntries(
    (field === "text" ? ["text"] : columnsOf(kind, field)).map((column) => [
      column,
      valueOf(column),
    ])
  );
  // A shelf mark is one of its archive: neither is taken without the other.
  if (field === "repository") {
    values.callNumber = valueOf("callNumber");
  }
  if (field === "callNumber" && valueOf("repositoryId")) {
    values.repositoryId = valueOf("repositoryId");
  }
  return values;
};

/**
 * What a record of the file says otherwise than the one here it is, with
 * the words of the file. `to` finds the record here one of the file is.
 */
export const differingFields = <K extends RecordKind>(
  kind: K,
  ours: Told<K>,
  theirs: Told<K>,
  to: (id: string) => string
): { field: RecordField; says: string }[] => {
  const here = saysOf(ours.tree, kind, ours.row);
  const file = saysOf(theirs.tree, kind, theirs.row);
  /** Both name the same place or archive, whatever it is called. */
  const pointsAlike = (column: "parentId" | "repositoryId"): boolean => {
    const [one, other]: unknown[] = [
      Reflect.get(ours.row, column),
      Reflect.get(theirs.row, column),
    ];
    return typeof other === "string" && to(other) === one;
  };
  const isSame = (field: MergeField, one: string, other: string): boolean => {
    if (one === "" || other === "" || one === other) {
      return true;
    }
    if (field === "parent") {
      return pointsAlike("parentId") || areSameChain(one, other);
    }
    if (field === "repository") {
      return pointsAlike("repositoryId");
    }
    if (field === "callNumber" && here.get("repository")) {
      // Asked about with the archive, where that differs.
      return file.get("repository") !== "" && !pointsAlike("repositoryId");
    }
    if (field === "position") {
      return areSameSpot(one, other);
    }
    return (
      kind === "place" &&
      field === "name" &&
      isFurtherName(ours.tree, ours.row.id, other)
    );
  };
  const found: { field: RecordField; says: string }[] = [...file].flatMap(
    ([field, other]) =>
      isSame(field, here.get(field) ?? "", other)
        ? []
        : [{ field, says: other }]
  );
  const [text, textThere] = [ours.row, theirs.row].map((row) =>
    "text" in row ? norm(row.text) : ""
  );
  if (
    text &&
    textThere &&
    !(isSaidIn(text, textThere) || isSaidIn(textThere, text))
  ) {
    found.push({ field: "text", says: textThere });
  }
  return found;
};
