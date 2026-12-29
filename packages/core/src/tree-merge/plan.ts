import { pushTo } from "../collections";
import { rowsOfKind } from "../duplicates/fields";
import type { MergeRows } from "../duplicates/fields";
import { dropRows, emptyRows, rowsOfTable } from "../gedcom/import/context.ts";
import type { ImportRows, Row } from "../gedcom/import/context.ts";
import { writeRows } from "../gedcom/import/index.ts";
import type { GedcomReading } from "../gedcom/import/index.ts";
import {
  EXTRA_RECORDS_META_KEY,
  parseStoredNodes,
} from "../gedcom/shared/meta.ts";
import type { GedcomNode } from "../gedcom/syntax/index.ts";
import { uuidv7 } from "../ids";
import {
  citationLinks,
  citations,
  eventParticipants,
  events,
  families,
  familyChildren,
  familyPartners,
  mediaLinks,
  personAssociations,
  personNames,
  persons,
  places,
  repositories,
  sources,
} from "../schema";
import type {
  EventType,
  FamilyType,
  NameForm,
  ParentRelation,
  Sex,
  TargetKind,
  mediaItems,
} from "../schema";
import { relationIn } from "../snapshot/selectors";
import type { ChildRelations } from "../snapshot/selectors";
import { targetKey } from "../snapshot/types";
import type {
  Citation,
  EventParticipant,
  Family,
  FamilyChild,
  LifeEvent,
  Person,
  Place,
  Repository,
  Source,
  TreeSnapshot,
} from "../snapshot/types";
import { isNameWithheld } from "../snapshot/withheld";
import {
  deleteEvent,
  deleteFamily,
  deleteMedia,
  deleteName,
  deletePerson,
  phoneticColumns,
  removeChild,
} from "../store/commands";
import type { CitationTarget } from "../store/commands";
import {
  SECOND_LINEAGE_LABEL,
  extensionsTakingIn,
  fileIdentitiesOf,
  identitiesOf,
  personTakingIn,
} from "../store/merge";
import { nextSortOrder } from "../store/merge-links";
import type { Slot } from "../store/merge-links";
import { allThatGoes } from "../store/relations";
import type { PatchValues, Tx } from "../store/tx";
import { recordKey } from "./base";
import type { BaseRecordKind } from "./base";
import { differingFields, takenWith } from "./conflicts";
import type {
  Conflict,
  ConflictSide,
  ConflictWords,
  RecordKind,
} from "./conflicts";
import {
  CITATION_DETAILS,
  EVENT_DETAILS,
  isNothing,
  MEDIA_LINK_DETAILS,
  NAME_DETAILS,
  PARTICIPANT_DETAILS,
  PLACE_DETAILS,
  recordFiller,
  replacedBy,
  REPOSITORY_DETAILS,
  saidIn,
  SOURCE_DETAILS,
  takenIn,
  twinOf,
  unfolded,
} from "./fill";
import type { IncomingTree } from "./incoming";
import { eventKey, isSaidIn, joinedText, nameKey, norm } from "./keys";
import type { PersonPair } from "./match";
import type { BaseComparison } from "./three-way";

/**
 * Merging a file into the open tree, as rows (D-106). Every row of the
 * file either is a row here already (the same person, family, place,
 * source, name, event, citation, …) or is added, pointing at rows here
 * where it points at one that is. Nothing the file says is dropped: a
 * value that differs is added next to the one here, and a row here is only
 * ever added to, never changed. What the file adds is cited with a source
 * for the file itself, on top of the citations it brings.
 */

/** The source that stands for the file. */
export interface FileSourceInput {
  title: string;
  /** Who sent it, which program wrote it, when it came. */
  text: string | null;
}

export interface MergeOptions {
  /** The pairs of persons that are one person (`pairPersons`, then the user). */
  pairs: readonly PersonPair[];
  /** A source for the file, cited by everything it adds. */
  fileSource: FileSourceInput | null;
  /** What the base the file and the tree share says (D-115), if there is one. */
  base?: BaseComparison | null;
  /**
   * Persons and families here, by id, that stay as they are although the
   * base says the file changed or deleted them.
   */
  keep?: ReadonlySet<string>;
  /**
   * Persons of the file, by their row id there, the user leaves out: they
   * are not added, nor what only they bring.
   */
  leave?: ReadonlySet<string>;
  /** Values of the file that come before the one here (`leadKey`). */
  lead?: ReadonlySet<string>;
  /** Values of the file that hold instead of the one here (`Conflict`). */
  take?: ReadonlySet<string>;
  /** Puts a value that does not hold into words; without it none is kept. */
  conflictWords?: ConflictWords;
}

/**
 * Names the value of a person here that the file has another version of:
 * their name, or an event there is one of in a life. Both versions are
 * kept; one of them comes first.
 */
export const leadKey = (personId: string, value: "name" | EventType): string =>
  `${personId}|${value}`;

/** Rows here that merging removes, by id (D-115). */
export interface MergeRemovals {
  persons: string[];
  families: string[];
  names: string[];
  events: string[];
  children: string[];
  /** Ties of partners to a family the file has without them. */
  partners: string[];
  /** Items stored with the file that only what is left out shows. */
  media: string[];
}

/** A row here, its record and links aside, that takes in details of the file. */
export interface Filling {
  /** What here it is about. */
  at: readonly { kind: TargetKind; id: string }[];
  write: (tx: Tx) => void;
}

/** What one paired person gets from the file. */
export interface AddedToPerson {
  names: string[];
  events: string[];
}

export interface MergePlan {
  /** Rows to add; what they point at is here already or added with them. */
  rows: ImportRows;
  media: Row<typeof mediaItems>[];
  mediaUpdates: ReadonlyMap<string, PatchValues<typeof mediaItems>>;
  personPatches: ReadonlyMap<string, PatchValues<typeof persons>>;
  /** Names here that take in details and forms in other scripts from the file. */
  namePatches: ReadonlyMap<string, PatchValues<typeof personNames>>;
  /**
   * Events here that take in details of the file, or its version (D-115):
   * its details, or coming first of their kind when the first one here goes.
   */
  eventPatches: ReadonlyMap<string, PatchValues<typeof events>>;
  /** Families here, and ties to their children, that take the file's version. */
  familyPatches: ReadonlyMap<string, PatchValues<typeof families>>;
  childPatches: ReadonlyMap<string, PatchValues<typeof familyChildren>>;
  /** Citations, participants, ties and links here that take in details. */
  fillings: readonly Filling[];
  meta: ReadonlyMap<string, string>;
  /** The source that stands for the file, when one is added. */
  fileSourceId: string | null;
  /** Per paired person here: the names and events the file adds. */
  addedTo: ReadonlyMap<string, AddedToPerson>;
  /** What a shared base says is gone: deleted or changed in the file. */
  removals: MergeRemovals;
  /** Per person here the file changed: the names and events it drops. */
  removedFrom: ReadonlyMap<string, AddedToPerson>;
  /** What only one side can have and both state differently. */
  conflicts: readonly Conflict[];
  /** Places, sources and archives here that say more or something else. */
  recordsChanged: ReadonlySet<string>;
}

interface UniqueIndex {
  add: (key: string, id: string) => void;
  find: (keys: readonly string[]) => string | null | undefined;
}

/** An index that remembers only keys naming one row. */
const uniqueIndex = (): UniqueIndex => {
  const ids = new Map<string, string | null>();
  return {
    add: (key, id) => {
      const known = ids.get(key);
      ids.set(key, known === undefined || known === id ? id : null);
    },
    find: (keys) =>
      keys.map((key) => ids.get(key)).find((id) => typeof id === "string"),
  };
};

/**
 * Rows of the file that are a row here by identity or by their words
 * (`wordKeys`); the others are returned to be added.
 */
const matchRows = <
  T extends Parameters<typeof fileIdentitiesOf>[0] & { id: string },
>(
  hereRows: Iterable<T & Parameters<typeof identitiesOf>[0]>,
  fileRows: readonly T[],
  wordKeys: (row: T) => string[],
  same: Map<string, string>
): T[] => {
  const index = uniqueIndex();
  for (const row of hereRows) {
    for (const key of [...identitiesOf(row).map(uidKey), ...wordKeys(row)]) {
      index.add(key, row.id);
    }
  }
  return fileRows.filter((row) => {
    const hereId = index.find([...identityKeys(row), ...wordKeys(row)]);
    if (hereId) {
      same.set(row.id, hereId);
    }
    return !hereId;
  });
};

const uidKey = (identity: string): string => `uid|${identity}`;

/** Keys under which a row of the file is found here by its identities. */
const identityKeys = (row: Parameters<typeof fileIdentitiesOf>[0]) =>
  fileIdentitiesOf(row).map(uidKey);

/**
 * Rows of the file that are not here yet, by a key both sides share: each
 * row is first moved onto the rows here (`remap`), then kept when its key
 * is new. Links, names of places, notes and the like are matched this way.
 */
const unseen = <T>(
  hereKeys: Iterable<string>,
  fileRows: readonly T[],
  remap: (row: T) => T,
  keyOf: (row: T) => string
): T[] => {
  const seen = new Set(hereKeys);
  const added: T[] = [];
  for (const row of fileRows) {
    const moved = remap(row);
    const key = keyOf(moved);
    if (!seen.has(key)) {
      seen.add(key);
      added.push(moved);
    }
  }
  return added;
};

/** A detail of the file that is missing or the same as the one here. */
const fits = (value: string, here: string): boolean =>
  value === "" || value === here;

/**
 * Whether an event of the file says nothing that one here does not: same
 * kind, and each of its details either missing or the same. A birth with a
 * date and no place is then the birth here with that date and a place.
 */
const saysNoMore = (
  theirs: Parameters<typeof eventKey>[0],
  placeId: string | null,
  ours: Parameters<typeof eventKey>[0] & { placeId?: string | null }
): boolean =>
  theirs.type === ours.type &&
  Boolean(theirs.isNegated) === Boolean(ours.isNegated) &&
  (theirs.type !== "custom" ||
    fits(norm(theirs.customLabel), norm(ours.customLabel))) &&
  fits(norm(theirs.dateValue), norm(ours.dateValue)) &&
  fits(placeId ?? "", ours.placeId ?? "") &&
  fits(norm(theirs.value), norm(ours.value));

/** Places of the file, each after the place it lies in. */
const placesInOrder = (
  rows: readonly Row<typeof places>[]
): Row<typeof places>[] => {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const done = new Set<string>();
  const ordered: Row<typeof places>[] = [];
  const visit = (row: Row<typeof places>, path: Set<string>): void => {
    if (done.has(row.id) || path.has(row.id)) {
      return;
    }
    path.add(row.id);
    const parent = row.parentId ? byId.get(row.parentId) : undefined;
    if (parent) {
      visit(parent, path);
    }
    done.add(row.id);
    ordered.push(row);
  };
  for (const row of rows) {
    visit(row, new Set());
  }
  return ordered;
};

/** Keys of rows that are the same when their keys are. */
const participantKey = (row: {
  eventId?: string;
  personId?: string | null;
  personPhrase?: string | null;
  role?: string | null;
}) =>
  [
    row.eventId,
    row.role ?? "principal",
    row.personId ?? "",
    // Someone known by name only is told by it.
    row.personId ? "" : norm(row.personPhrase),
  ].join("|");

const tieKey = (row: {
  personId?: string;
  associateId?: string;
  role?: string | null;
}) => `${row.personId}|${row.associateId}|${row.role ?? "other"}`;

const linkKey = (row: {
  citationId?: string;
  targetKind?: string;
  targetId?: string;
}) => `${row.citationId}|${row.targetKind}|${row.targetId}`;

const noteKey = (row: { targetKind: string; targetId: string; body: string }) =>
  `${row.targetKind}|${row.targetId}|${norm(row.body)}`;

const shownKey = (row: {
  mediaId?: string;
  targetKind?: string;
  targetId?: string;
}) => `${row.mediaId}|${row.targetKind}|${row.targetId}`;

/** Where a citation is in its source: what may be one finding. */
const findingKey = (row: {
  sourceId: string;
  page?: string | null;
  dateValue?: string | null;
}) => `${row.sourceId}|${norm(row.page)}|${norm(row.dateValue)}`;

/** All a citation says; two that say the same are one. */
const citationKey = (row: Row<typeof citations>): string =>
  JSON.stringify([
    findingKey(row),
    ...CITATION_DETAILS.map((column) => saidIn(row[column])),
    row.extensions ?? [],
  ]);

const nameOf = (name: {
  placeId: string;
  name: string;
  language?: string | null;
}) => `${name.placeId}|${norm(name.name)}|${name.language ?? ""}`;

/**
 * A new person without the identities someone here has: the user said that
 * the two are not one, and an identity names one person (D-105).
 */
const withoutIdentities = (
  row: Row<typeof persons>,
  taken: ReadonlySet<string>
): Row<typeof persons> => {
  if (!fileIdentitiesOf(row).some((value) => taken.has(value))) {
    return row;
  }
  return {
    ...row,
    extensions:
      row.extensions?.filter(
        ({ tag, value }) => !(tag === "UID" && value && taken.has(value))
      ) ?? null,
    uid: row.uid && taken.has(row.uid) ? null : row.uid,
  };
};

/** Rows that came first of their kind in the file, by whose they are here. */
interface LeadingRows {
  names: ReadonlyMap<string, readonly Row<typeof personNames>[]>;
  events: ReadonlyMap<string, readonly Row<typeof events>[]>;
}

/** The one id found, if exactly one was. */
const onlyOne = (found: readonly string[]): string | undefined =>
  found.length === 1 ? found[0] : undefined;

class Planner {
  readonly rows = emptyRows();
  readonly media: Row<typeof mediaItems>[] = [];
  readonly same = new Map<string, string>();
  readonly personPatches = new Map<string, PatchValues<typeof persons>>();
  readonly namePatches = new Map<string, PatchValues<typeof personNames>>();
  readonly eventPatches = new Map<string, PatchValues<typeof events>>();
  readonly familyPatches = new Map<string, PatchValues<typeof families>>();
  readonly childPatches = new Map<string, PatchValues<typeof familyChildren>>();
  readonly fillings: Filling[] = [];
  /** Archives of the file where a source here now is. */
  readonly archivesTaken = new Set<string>();
  /** Names and events here a row of the file that came first there is. */
  readonly firstHere = new Set<string>();
  /** Names this merge adds, by id, while their forms can still grow. */
  readonly addedNames = new Map<string, Row<typeof personNames>>();
  readonly meta = new Map<string, string>();
  readonly addedTo = new Map<string, AddedToPerson>();
  /** Events here that an event of the file was found to be. */
  readonly matchedEvents = new Set<string>();
  /** Rows the file adds that its source is to be cited on. */
  readonly cited: { kind: TargetKind; id: string }[] = [];
  /** Persons of the file the user leaves out. */
  readonly leave: ReadonlySet<string>;
  readonly lead: ReadonlySet<string>;
  /** Rows of the file not taken, nor anything that points at them. */
  readonly dropped = new Set<string>();
  /** Persons and families of the file that add nothing: changed only here. */
  readonly quiet = new Set<string>();
  /** Persons and families here whose version in the file is taken. */
  readonly replaced = new Set<string>();
  /**
   * Families of the file whose partners have each other's places here: a
   * file puts them in order by sex (`partnerTags`).
   */
  readonly turned = new Set<string>();
  /** Names and events of the file that were first of their kind there. */
  readonly firstInFile = new Set<string>();
  /**
   * Persons and families, here and in the file, that both sides changed:
   * for each of their rows the base tells which side counts.
   */
  readonly mixed = new Set<string>();
  readonly conflicts = new Map<string, Conflict>();
  readonly take: ReadonlySet<string>;
  readonly conflictWords: ConflictWords | undefined;
  readonly recordsChanged = new Set<string>();
  readonly removals: MergeRemovals = {
    children: [],
    events: [],
    families: [],
    media: [],
    names: [],
    partners: [],
    persons: [],
  };
  readonly removedFrom = new Map<string, AddedToPerson>();

  readonly here: TreeSnapshot;
  readonly incoming: IncomingTree;
  readonly base: BaseComparison | null;
  readonly keep: ReadonlySet<string>;

  constructor(
    here: TreeSnapshot,
    incoming: IncomingTree,
    options: MergeOptions
  ) {
    this.here = here;
    this.incoming = incoming;
    this.base = options.base ?? null;
    this.keep = options.keep ?? new Set();
    this.leave = options.leave ?? new Set();
    this.lead = options.lead ?? new Set();
    this.take = options.take ?? new Set();
    this.conflictWords = options.conflictWords;
  }

  /**
   * What the base says about a record of the file and the record here it
   * was found to be: taken from the file, kept as here, gone for good, or
   * told row by row, since both sides changed it.
   * Only for the record here with the same identity, and not for one the
   * user keeps.
   */
  verdict(
    kind: BaseRecordKind,
    row: { id: string; uid?: string | null },
    hereId: string | undefined
  ): "theirs" | "ours" | "mixed" | "gone" | null {
    if (!this.base) {
      return null;
    }
    const key = recordKey(kind, row);
    if (this.base.stayDeleted.has(key)) {
      return "gone";
    }
    const hereRow = hereId
      ? (kind === "person" ? this.here.persons : this.here.families).get(hereId)
      : undefined;
    if (!hereRow || recordKey(kind, hereRow) !== key) {
      return null;
    }
    const isMixed = this.base.both.has(key);
    if (isMixed || this.base.theirs.has(key)) {
      // "Wie hier lassen": the record stays as it is here.
      if (this.keep.has(hereRow.id)) {
        return "ours";
      }
      return isMixed ? "mixed" : "theirs";
    }
    return this.base.ours.has(key) ? "ours" : null;
  }

  /**
   * What the base says about one row of a record of the file, and the row
   * here it was found to be, if any: the file's version is taken, or the one
   * here stays, gone where there is none; `null` where the base cannot tell
   * and both count.
   */
  rowVerdict(
    recordId: string,
    rowId: string,
    hereId?: string
  ): "theirs" | "ours" | null {
    if (this.quiet.has(recordId)) {
      return "ours";
    }
    if (this.replaced.has(this.to(recordId))) {
      return "theirs";
    }
    if (!(this.base && this.mixed.has(recordId))) {
      return null;
    }
    const { file, here } = this.base.unchanged;
    if (file.has(rowId)) {
      return "ours";
    }
    return hereId !== undefined && here.has(hereId) ? "theirs" : null;
  }

  /**
   * Whether a row here goes when no row of the file was found to be it: the
   * file's version of its record is taken, or the file dropped just the row.
   */
  goesUnfound(recordId: string, rowId: string): boolean {
    return (
      this.replaced.has(recordId) ||
      (this.mixed.has(recordId) &&
        this.base?.unchanged.here.has(rowId) === true)
    );
  }

  /** What one side says, in words for a note; empty where none is wanted. */
  wordsOf(conflict: Conflict, side: ConflictSide): string {
    return (
      this.conflictWords?.(conflict, side, {
        file: this.incoming.snapshot,
        here: this.here,
      }) ?? ""
    );
  }

  /** Asks which side holds, and says which one does by the answers. */
  ask(conflict: Conflict): ConflictSide {
    this.conflicts.set(conflict.key, conflict);
    return this.take.has(conflict.key) ? "file" : "here";
  }

  /**
   * Asks which of two values holds and keeps the other one in a note at
   * `target`. One that is in a note there was asked about before: the value
   * here stays, without a question.
   */
  settleAt(target: CitationTarget, conflict: Conflict): ConflictSide {
    const noted = new Set(
      (
        this.here.notesByTarget.get(targetKey(target.kind, target.id)) ?? []
      ).map(({ body }) => norm(body))
    );
    const theirs = this.wordsOf(conflict, "file");
    if (theirs && noted.has(norm(theirs))) {
      return "here";
    }
    const side = this.ask(conflict);
    const body = side === "here" ? theirs : this.wordsOf(conflict, "here");
    if (body && !noted.has(norm(body))) {
      this.rows.notes.push({
        body,
        id: uuidv7(),
        targetId: target.id,
        targetKind: target.kind,
      });
    }
    return side;
  }

  get reading(): GedcomReading {
    return this.incoming.reading;
  }

  /** Where a row of the file ends up: the row here it is, else itself. */
  to(id: string): string;
  to(id: string | null | undefined): string | null;
  to(id: string | null | undefined): string | null {
    return id ? (this.same.get(id) ?? id) : null;
  }

  isPaired(personId: string): boolean {
    return this.same.has(personId);
  }

  added(personHereId: string): AddedToPerson {
    let entry = this.addedTo.get(personHereId);
    if (!entry) {
      entry = { events: [], names: [] };
      this.addedTo.set(personHereId, entry);
    }
    return entry;
  }

  /** After `mediaItems`, so a portrait points at the item it is here. */
  persons(pairs: readonly PersonPair[]): void {
    for (const pair of pairs) {
      this.same.set(pair.incomingId, pair.hereId);
    }
    const taken = new Set(
      [...this.here.persons.values()].flatMap((person) => identitiesOf(person))
    );
    for (const file of this.reading.rows.persons) {
      const row = { ...file, primaryMediaId: this.to(file.primaryMediaId) };
      const hereId = this.same.get(row.id);
      const verdict = this.verdict("person", row, hereId);
      if (verdict === "gone") {
        this.same.delete(row.id);
        this.dropped.add(row.id);
        continue;
      }
      const ours = hereId ? this.here.persons.get(hereId) : undefined;
      if (!ours) {
        if (this.leave.has(row.id)) {
          this.dropped.add(row.id);
          continue;
        }
        this.rows.persons.push(withoutIdentities(row, taken));
        this.cited.push({ id: row.id, kind: "person" });
        continue;
      }
      if (verdict === "ours") {
        this.quiet.add(row.id);
        continue;
      }
      if (verdict === "theirs") {
        this.replaced.add(ours.id);
      } else if (verdict === "mixed") {
        this.mixed.add(row.id).add(ours.id);
      }
      const { patch, secondLineage } = personTakingIn(
        ours,
        row,
        fileIdentitiesOf(row)
      );
      const self = this.rowVerdict(row.id, row.id, ours.id);
      if (self === "ours") {
        this.patchPerson(ours, { extensions: patch.extensions });
        continue;
      }
      if (self === "theirs") {
        this.patchPerson(ours, {
          ...patch,
          isLiving: row.isLiving ?? null,
          isPrivate: row.isPrivate ?? false,
          lineage: row.lineage ?? null,
          primaryMediaId: row.primaryMediaId ?? null,
          sex: row.sex ?? "U",
        });
        continue;
      }
      if (secondLineage) {
        this.addEvent(
          {
            customLabel: SECOND_LINEAGE_LABEL,
            id: uuidv7(),
            type: "custom",
            value: secondLineage,
          },
          ours.id,
          { principal: true }
        );
      }
      patch.sex = this.sexOf(ours, row.sex ?? "U");
      this.patchPerson(ours, patch);
    }
  }

  /** The sex a person here has after merging, asked about where both know. */
  sexOf(ours: Person, theirs: Sex): Sex {
    if (ours.sex === theirs || ours.sex === "U" || theirs === "U") {
      return ours.sex === "U" ? theirs : ours.sex;
    }
    const side = this.settleAt(
      { id: ours.id, kind: "person" },
      {
        here: ours.sex,
        hereId: ours.id,
        key: `sex|${ours.id}|${theirs}`,
        kind: "sex",
        theirs,
      }
    );
    return side === "file" ? theirs : ours.sex;
  }

  /** Keeps only what changes: a person nothing is added to is not written. */
  patchPerson(ours: Person, patch: PatchValues<typeof persons>): void {
    const current: Record<string, unknown> = ours;
    const changed = Object.fromEntries(
      Object.entries(patch).filter(
        ([key, value]) =>
          JSON.stringify(value ?? null) !== JSON.stringify(current[key] ?? null)
      )
    );
    if (Object.keys(changed).length > 0) {
      this.personPatches.set(ours.id, changed);
    }
  }

  /** Repositories and sources: by identity, else by their words. */
  sourcesAndRepositories(): void {
    this.rows.repositories.push(
      ...matchRows(
        this.here.repositories.values(),
        this.reading.rows.repositories,
        (row) => [`name|${norm(row.name)}`],
        this.same
      )
    );
    const added = matchRows(
      this.here.sources.values(),
      this.reading.rows.sources,
      (row) => [`title|${norm(row.title)}|${norm(row.author)}`],
      this.same
    );
    for (const row of added) {
      this.rows.sources.push({
        ...row,
        repositoryId: this.to(row.repositoryId),
      });
    }
    const fillRepository = recordFiller<Repository>(
      REPOSITORY_DETAILS,
      (id, patch) => {
        this.changeRecord(id, (tx) => {
          tx.update(repositories, id, patch);
        });
      },
      (ours, theirs) => this.settleNoted("repository", ours, theirs)
    );
    for (const row of this.reading.rows.repositories) {
      fillRepository(this.here.repositories.get(this.to(row.id)), row);
    }
    const fillSource = recordFiller<Source>(
      SOURCE_DETAILS,
      (id, patch) => {
        if (patch.repositoryId) {
          this.archivesTaken.add(patch.repositoryId);
        }
        this.changeRecord(id, (tx) => {
          tx.update(sources, id, patch);
        });
      },
      (ours, theirs) => this.settleSource(ours, theirs)
    );
    for (const row of this.reading.rows.sources) {
      fillSource(this.here.sources.get(this.to(row.id)), {
        ...row,
        repositoryId: this.to(row.repositoryId),
      });
    }
  }

  /** Places: by identity or GOV id, else by name within the same place. */
  places(): void {
    const index = uniqueIndex();
    for (const row of this.here.places.values()) {
      for (const identity of identitiesOf(row)) {
        index.add(uidKey(identity), row.id);
      }
      if (row.govId) {
        index.add(`gov|${row.govId}`, row.id);
      }
      index.add(`in|${row.parentId ?? ""}|${norm(row.name)}`, row.id);
    }
    for (const row of placesInOrder(this.reading.rows.places)) {
      const parentId = this.to(row.parentId);
      const hereId = index.find([
        ...identityKeys(row),
        ...(row.govId ? [`gov|${row.govId}`] : []),
        `in|${parentId ?? ""}|${norm(row.name)}`,
      ]);
      if (hereId) {
        this.same.set(row.id, hereId);
      } else {
        this.rows.places.push({ ...row, parentId });
      }
    }
    this.rows.placeNames.push(
      ...unseen(
        [...this.here.placeNamesByPlace.values()].flat().map(nameOf),
        this.reading.rows.placeNames,
        (row) => ({ ...row, placeId: this.to(row.placeId) }),
        nameOf
      )
    );
    const fillPlace = recordFiller<Place>(
      PLACE_DETAILS,
      (id, patch) => {
        this.changeRecord(id, (tx) => {
          tx.update(places, id, patch);
        });
      },
      (ours, theirs) => this.settlePlace(ours, theirs)
    );
    for (const row of this.reading.rows.places) {
      fillPlace(this.here.places.get(this.to(row.id)), row);
    }
  }

  /** A place, source or archive here says more or something else. */
  changeRecord(id: string, write: Filling["write"]): void {
    this.recordsChanged.add(id);
    this.takeIn([], write);
  }

  /** Whether a place here can lie in this one, here or new. */
  canLieIn(placeId: string, parentId: string | null): boolean {
    const added = new Map(this.rows.places.map((row) => [row.id, row]));
    const seen = new Set<string>();
    let current = parentId;
    while (current && !seen.has(current)) {
      if (current === placeId) {
        return false;
      }
      seen.add(current);
      const place = this.here.places.get(current) ?? added.get(current);
      current = place?.parentId ?? null;
    }
    return true;
  }

  /** Where a record of the file differs from the one here, with its values. */
  differencesOf<K extends RecordKind>(
    kind: K,
    ours: MergeRows[K],
    fileId: string | undefined
  ): { conflict: Conflict; taken: Record<string, unknown> }[] {
    const file = this.incoming.snapshot;
    const theirs = rowsOfKind(file, kind).get(fileId ?? "");
    if (!theirs) {
      return [];
    }
    return differingFields(
      kind,
      { row: ours, tree: this.here },
      { row: theirs, tree: file },
      (id) => this.to(id)
    ).flatMap(({ field, says }) => {
      const taken = takenWith(kind, field, theirs);
      for (const column of ["parentId", "repositoryId"]) {
        const target = taken[column];
        if (typeof target === "string") {
          taken[column] = this.to(target);
        }
      }
      const { parentId } = taken;
      return typeof parentId === "string" && !this.canLieIn(ours.id, parentId)
        ? []
        : [
            {
              conflict: {
                field,
                hereId: ours.id,
                incomingId: theirs.id,
                key: [kind, ours.id, field, says].join("|"),
                kind,
              },
              taken,
            },
          ];
    });
  }

  /**
   * What a place here takes from the one of the file it is where the two
   * differ. The other name becomes a further one, any other value a note.
   */
  settlePlace(ours: Place, theirs: Partial<Place>): Partial<Place> {
    const patch: Partial<Place> = {};
    for (const { conflict, taken } of this.differencesOf(
      "place",
      ours,
      theirs.id
    )) {
      const isName = "field" in conflict && conflict.field === "name";
      const side = isName
        ? this.ask(conflict)
        : this.settleAt({ id: ours.id, kind: "place" }, conflict);
      if (isName) {
        this.addPlaceName(ours.id, side === "here" ? theirs.name : ours.name);
      }
      if (side === "file") {
        Object.assign(patch, taken);
      }
    }
    return patch;
  }

  /** The same for a source or an archive, whose own note has room for it. */
  settleNoted<K extends "source" | "repository">(
    kind: K,
    ours: MergeRows[K],
    theirs: Partial<MergeRows[K]>
  ): Record<string, unknown> {
    const patch: Record<string, unknown> = {};
    const notes = [ours.note, theirs.note];
    for (const { conflict, taken } of this.differencesOf(
      kind,
      ours,
      theirs.id
    )) {
      const words = this.wordsOf(conflict, "file");
      // One that is in the note was asked about before.
      if (!(words && isSaidIn(words, ours.note ?? ""))) {
        const side = this.ask(conflict);
        notes.push(side === "here" ? words : this.wordsOf(conflict, "here"));
        if (side === "file") {
          Object.assign(patch, taken);
        }
      }
    }
    const note = joinedText(notes);
    return note === joinedText([ours.note]) ? patch : { ...patch, note };
  }

  settleSource(ours: Source, theirs: Partial<Source>): Partial<Source> {
    const patch: Partial<Source> = this.settleNoted("source", ours, theirs);
    // A text that goes on from the one here says all of it.
    const [text, longer] = [ours.text ?? "", theirs.text ?? ""];
    return text && isSaidIn(text, longer) && !isSaidIn(longer, text)
      ? { ...patch, text: longer }
      : patch;
  }

  /** Another name of a place here, unless it is known by it. */
  addPlaceName(placeId: string, name = ""): void {
    const known = [
      ...(this.here.placeNamesByPlace.get(placeId) ?? []),
      ...this.rows.placeNames.filter((row) => row.placeId === placeId),
    ];
    if (!known.some((row) => norm(row.name) === norm(name))) {
      this.rows.placeNames.push({ id: uuidv7(), name, placeId });
    }
  }

  /** Items whose file did not come along: by identity; stored ones are here. */
  mediaItems(): void {
    this.media.push(
      ...matchRows(
        this.here.media.values(),
        this.reading.media,
        () => [],
        this.same
      )
    );
  }

  /**
   * The family here that a family of the file is: the one with just these
   * partners, else the only one with them all (a file often names one
   * parent of a couple), else the only such one a child of it is in.
   */
  familyWith(
    partnerIds: readonly string[],
    childIds: readonly string[]
  ): string | undefined {
    const [first] = partnerIds;
    if (!first) {
      return undefined;
    }
    const partnersOf = (familyId: string) =>
      (this.here.partnersByFamily.get(familyId) ?? []).map(
        (partner) => partner.personId
      );
    const withAll = (this.here.familiesByPartner.get(first) ?? []).filter(
      (familyId) => {
        const theirs = partnersOf(familyId);
        return partnerIds.every((id) => theirs.includes(id));
      }
    );
    const exact = withAll.filter(
      (familyId) => partnersOf(familyId).length === partnerIds.length
    );
    if (exact.length > 0) {
      return onlyOne(exact);
    }
    if (withAll.length === 1) {
      return withAll[0];
    }
    return onlyOne(
      withAll.filter((familyId) =>
        (this.here.childrenByFamily.get(familyId) ?? []).some((link) =>
          childIds.includes(link.childId)
        )
      )
    );
  }

  /**
   * A new family that loses members to what the user leaves out, and holds
   * no two of them together any more.
   */
  isTornApart(familyId: string): boolean {
    if (this.leave.size === 0) {
      return false;
    }
    const { childrenByFamily, partnersByFamily } = this.incoming.snapshot;
    const members = [
      ...(partnersByFamily.get(familyId) ?? []).map((link) => link.personId),
      ...(childrenByFamily.get(familyId) ?? []).map((link) => link.childId),
    ];
    const left = members.filter((id) => !this.dropped.has(id));
    return left.length < 2 && left.length < members.length;
  }

  /** A family of the file: the one here it was found to be, or new. */
  placeFamily(row: Row<typeof families>, hereId: string | undefined): void {
    const verdict = this.verdict("family", row, hereId);
    if (verdict === "gone") {
      this.dropped.add(row.id);
      return;
    }
    if (!hereId) {
      if (this.isTornApart(row.id)) {
        this.dropped.add(row.id);
        return;
      }
      this.rows.families.push(row);
      this.cited.push({ id: row.id, kind: "family" });
      return;
    }
    this.same.set(row.id, hereId);
    if (verdict === "ours") {
      this.quiet.add(row.id);
      return;
    }
    if (verdict === "theirs") {
      this.replaced.add(hereId);
    } else if (verdict === "mixed") {
      this.mixed.add(row.id).add(hereId);
    }
    this.takeInFamily(row, hereId);
  }

  /**
   * A family here gets the type nobody gave it yet, or the file's where its
   * version is taken or the user says so, and the identity the file knows
   * it by (D-105).
   */
  takeInFamily(row: Row<typeof families>, hereId: string): void {
    const here = this.here.families.get(hereId);
    if (!here) {
      return;
    }
    const known = this.familyPatches.get(hereId);
    const ours = { ...here, ...known };
    const patch: PatchValues<typeof families> = {};
    const type = row.type ?? "unknown";
    if (type !== ours.type && this.takesType(row, ours, type)) {
      patch.type = type;
    }
    const extensions = extensionsTakingIn(
      ours,
      fileIdentitiesOf(row),
      row.extensions ?? null
    );
    if (extensions !== ours.extensions) {
      patch.extensions = extensions;
    }
    if (!isNothing(patch)) {
      this.familyPatches.set(hereId, { ...known, ...patch });
    }
  }

  /** Whether the type the file gives a union holds instead of the one here. */
  takesType(
    row: Row<typeof families>,
    ours: Pick<Family, "id" | "type">,
    type: FamilyType
  ): boolean {
    const verdict = this.rowVerdict(row.id, row.id, ours.id);
    if (verdict) {
      return verdict === "theirs";
    }
    if (ours.type === "unknown" || type === "unknown") {
      return ours.type === "unknown";
    }
    const side = this.settleAt(
      { id: ours.id, kind: "family" },
      {
        here: ours.type,
        hereId: ours.id,
        key: `union|${ours.id}|${type}`,
        kind: "union",
        theirs: type,
      }
    );
    return side === "file";
  }

  families(): void {
    const partnersOf = new Map<string, string[]>();
    for (const row of this.reading.rows.partners) {
      pushTo(partnersOf, row.familyId, row.personId);
    }
    const childrenOf = new Map<string, string[]>();
    for (const row of this.reading.rows.children) {
      pushTo(childrenOf, row.familyId, this.to(row.childId));
    }
    const byIdentity = uniqueIndex();
    for (const family of this.here.families.values()) {
      for (const identity of identitiesOf(family)) {
        byIdentity.add(identity, family.id);
      }
    }
    for (const row of this.reading.rows.families) {
      const partnerIds = partnersOf.get(row.id) ?? [];
      const allPaired =
        partnerIds.length > 0 && partnerIds.every((id) => this.isPaired(id));
      this.placeFamily(
        row,
        byIdentity.find(fileIdentitiesOf(row)) ??
          (allPaired
            ? this.familyWith(
                partnerIds.map((id) => this.to(id)),
                childrenOf.get(row.id) ?? []
              )
            : undefined)
      );
    }
    this.partners();
    this.childLinks();
  }

  /**
   * Partners of the families of the file: all of a new family, and of a
   * family here the ones it lacks, in a place that is free.
   */
  partners(): void {
    const taken = new Map<
      string,
      { persons: Set<string>; slots: Set<number> }
    >();
    const goes = this.partnersGone();
    this.removals.partners.push(...goes);
    for (const [familyId, all] of this.here.partnersByFamily) {
      const partners = all.filter((partner) => !goes.has(partner.id));
      taken.set(familyId, {
        persons: new Set(partners.map((partner) => partner.personId)),
        slots: new Set(partners.map((partner) => partner.slot)),
      });
    }
    this.findTurned();
    for (const row of this.reading.rows.partners) {
      if (this.quiet.has(row.familyId)) {
        this.dropped.add(row.id);
        continue;
      }
      const familyId = this.to(row.familyId);
      const personId = this.to(row.personId);
      const slot = this.turned.has(row.familyId) ? 3 - row.slot : row.slot;
      const here = taken.get(familyId);
      if (here?.persons.has(personId) || here?.slots.has(slot)) {
        continue;
      }
      if (this.rowVerdict(row.familyId, row.id) === "ours") {
        // Taken out of the family here.
        this.dropped.add(row.id);
        continue;
      }
      here?.persons.add(personId);
      here?.slots.add(slot);
      this.rows.partners.push({ ...row, familyId, personId, slot });
    }
  }

  /**
   * Partners here whom the file no longer names in a family it changed
   * (D-115), and in any family those who go for good, whose place the one
   * they became in the file takes. Someone the user keeps, or
   * said is someone else than the one in the file, stays.
   */
  partnersGone(): Set<string> {
    /** Whom the file names in each of these families, by id and identity. */
    const named = new Map<string, Set<string>>();
    for (const { id } of this.reading.rows.families) {
      const hereId = this.same.get(id);
      if (hereId && (this.replaced.has(hereId) || this.mixed.has(hereId))) {
        const known = named.get(hereId) ?? new Set();
        named.set(hereId, known);
        for (const { personId } of this.incoming.snapshot.partnersByFamily.get(
          id
        ) ?? []) {
          known.add(this.to(personId));
          const person = this.incoming.snapshot.persons.get(personId);
          for (const identity of person ? fileIdentitiesOf(person) : []) {
            known.add(identity);
          }
        }
      }
    }
    const isNamed = (personId: string, known: ReadonlySet<string>) => {
      const person = this.here.persons.get(personId);
      return (
        known.has(personId) ||
        (person && identitiesOf(person).some((value) => known.has(value)))
      );
    };
    const found = new Set(this.same.values());
    const deleted = new Set(
      this.base?.deletedInFile.persons.filter((id) => !found.has(id))
    );
    return new Set(
      [...this.here.partnersByFamily].flatMap(([familyId, partners]) => {
        const known = named.get(familyId);
        return partners
          .filter(
            ({ id, personId }) =>
              !this.keep.has(personId) &&
              (deleted.has(personId) ||
                (known !== undefined &&
                  this.goesUnfound(familyId, id) &&
                  !isNamed(personId, known)))
          )
          .map(({ id }) => id);
      })
    );
  }

  findTurned(): void {
    for (const row of this.reading.rows.partners) {
      const personId = this.to(row.personId);
      const partner = this.here.partnersByFamily
        .get(this.to(row.familyId))
        ?.find((candidate) => candidate.personId === personId);
      if (partner && partner.slot !== row.slot) {
        this.turned.add(row.familyId);
      }
    }
  }

  /**
   * Whether the file means the partner here at this place of its family. A
   * file that names one parent has that one's "adopted" at both places,
   * which says nothing of the other one here.
   */
  meansPartnerAt(familyInFile: string, slot: Slot): boolean {
    const partner = this.here.partnersByFamily
      .get(this.to(familyInFile))
      ?.find(
        (candidate) =>
          candidate.slot === slot &&
          !this.removals.partners.includes(candidate.id)
      );
    const named =
      this.incoming.snapshot.partnersByFamily.get(familyInFile) ?? [];
    return (
      !partner ||
      named.some(({ personId }) => this.to(personId) === partner.personId)
    );
  }

  /**
   * What the file says of a child, for the places the partners have here;
   * of a partner it does not mean, what is known here (`link`).
   */
  relationsHere(
    row: Row<typeof familyChildren>,
    link?: FamilyChild
  ): ChildRelations {
    const { relationToPartner1 = "biological" } = row;
    const { relationToPartner2 = "biological" } = row;
    const inFile = { relationToPartner1, relationToPartner2 };
    const relationAt = (slot: Slot): ParentRelation => {
      const said = relationIn(
        inFile,
        this.turned.has(row.familyId) ? 3 - slot : slot
      );
      if (this.meansPartnerAt(row.familyId, slot)) {
        return said;
      }
      if (link) {
        return relationIn(link, slot);
      }
      // "biological" is also what a file says that says nothing.
      return said === "biological" ? said : "unknown";
    };
    return {
      relationToPartner1: relationAt(1),
      relationToPartner2: relationAt(2),
    };
  }

  /**
   * The tie of a child to a family here: as the file has it where the
   * file's version is taken (D-115) or the user says so, else only what is
   * not known here.
   */
  takeRelations(row: Row<typeof familyChildren>, link: FamilyChild): void {
    const isReplaced =
      this.rowVerdict(row.familyId, row.id, link.id) === "theirs";
    const relations = this.relationsHere(row, link);
    const patch: PatchValues<typeof familyChildren> =
      takenIn<Row<typeof familyChildren>>(link, row, []) ?? {};
    for (const [column, slot] of [
      ["relationToPartner1", 1],
      ["relationToPartner2", 2],
    ] as const) {
      const theirs = relations[column];
      if (
        theirs !== link[column] &&
        (isReplaced || this.takesRelation(link, slot, theirs))
      ) {
        patch[column] = theirs;
      }
    }
    if (!isNothing(patch)) {
      this.childPatches.set(link.id, patch);
    }
  }

  /** Whether the tie the file names holds instead of the one here. */
  takesRelation(
    link: FamilyChild,
    slot: Slot,
    theirs: ParentRelation
  ): boolean {
    const ours = relationIn(link, slot);
    // "biological" is also what a file says that says nothing; one with a
    // base is Urahn's, where it was said.
    if (theirs === "unknown" || (theirs === "biological" && !this.base)) {
      return false;
    }
    if (ours === "unknown") {
      return theirs !== "biological";
    }
    const parentId = this.here.partnersByFamily
      .get(link.familyId)
      ?.find((partner) => partner.slot === slot)?.personId;
    if (!parentId) {
      // Nobody was there to say it of; the file may bring the parent.
      return this.rows.partners.some(
        (row) => row.familyId === link.familyId && row.slot === slot
      );
    }
    const side = this.settleAt(
      { id: link.childId, kind: "person" },
      {
        here: ours,
        hereId: link.childId,
        key: ["relation", link.id, slot, theirs].join("|"),
        kind: "relation",
        parentId,
        theirs,
      }
    );
    return side === "file";
  }

  /** Children of the families of the file, once in each family here. */
  childLinks(): void {
    const linked = new Map<string, string>();
    const linksHere = new Map<string, FamilyChild>();
    const nextOrder = new Map<string, number>();
    for (const [familyId, links] of this.here.childrenByFamily) {
      for (const link of links) {
        linked.set(`${familyId}|${link.childId}`, link.id);
        linksHere.set(link.id, link);
      }
      nextOrder.set(familyId, nextSortOrder(links));
    }
    for (const row of this.reading.rows.children) {
      if (this.quiet.has(row.familyId)) {
        this.dropped.add(row.id);
        continue;
      }
      const familyId = this.to(row.familyId);
      const childId = this.to(row.childId);
      const key = `${familyId}|${childId}`;
      const hereId = linked.get(key);
      const isOurs = this.rowVerdict(row.familyId, row.id, hereId) === "ours";
      if (hereId) {
        this.same.set(row.id, hereId);
        const link = linksHere.get(hereId);
        if (isOurs) {
          this.quiet.add(row.id);
        } else if (link) {
          this.takeRelations(row, link);
        }
        continue;
      }
      if (isOurs) {
        // Taken out of the family here.
        this.dropped.add(row.id);
        continue;
      }
      linked.set(key, row.id);
      const sortOrder = nextOrder.get(familyId);
      if (sortOrder !== undefined) {
        nextOrder.set(familyId, sortOrder + 1);
      }
      this.rows.children.push({
        ...row,
        ...this.relationsHere(row),
        childId,
        familyId,
        sortOrder: sortOrder ?? row.sortOrder,
      });
      this.cited.push({ id: row.id, kind: "family_child" });
    }
  }

  names(): void {
    /** The names under a key, here or added: more than one where they differ. */
    const known = new Map<string, string[]>();
    const nextOrder = new Map<string, number>();
    for (const [personId, names] of this.here.namesByPerson) {
      for (const name of names) {
        pushTo(known, `${personId}|${nameKey(name)}`, name.id);
      }
      nextOrder.set(personId, nextSortOrder(names));
    }
    for (const row of this.reading.rows.names) {
      if (this.quiet.has(row.personId)) {
        this.dropped.add(row.id);
        continue;
      }
      if (!this.isPaired(row.personId)) {
        this.rows.names.push(row);
        continue;
      }
      const personId = this.to(row.personId);
      const key = `${personId}|${nameKey(row)}`;
      const hereId = this.takeInName(known.get(key) ?? [], row);
      if (!hereId && this.rowVerdict(row.personId, row.id) === "ours") {
        // Changed or deleted here, as before in the file.
        this.dropped.add(row.id);
        continue;
      }
      if (hereId) {
        this.same.set(row.id, hereId);
        if (row.isPrimary) {
          this.firstHere.add(hereId);
        }
        continue;
      }
      pushTo(known, key, row.id);
      if (row.isPrimary) {
        this.firstInFile.add(row.id);
      }
      const sortOrder = nextOrder.get(personId) ?? 0;
      nextOrder.set(personId, sortOrder + 1);
      const added = { ...row, isPrimary: false, personId, sortOrder };
      this.addedNames.set(row.id, added);
      this.rows.names.push(added);
      this.cited.push({ id: row.id, kind: "name" });
      this.added(personId).names.push(row.id);
    }
  }

  /** A name here or one this merge adds, with what it has taken in so far. */
  nameNow(id: string): Row<typeof personNames> | undefined {
    const here = this.here.names.get(id);
    return here
      ? { ...here, ...this.namePatches.get(id) }
      : this.addedNames.get(id);
  }

  /**
   * The one of these names that the name of the file is, which takes in its
   * details and forms it does not have yet (with the phonetic keys a new
   * Latin form gives), or has just those of the file where its version is
   * taken; none where all of them contradict it.
   */
  takeInName(
    ids: readonly string[],
    row: Row<typeof personNames>
  ): string | undefined {
    const twin = twinOf(
      ids.flatMap((id) => this.nameNow(id) ?? []),
      row,
      NAME_DETAILS
    );
    if (!twin) {
      return undefined;
    }
    const { patch, row: ours } = twin;
    const verdict = this.rowVerdict(row.personId, row.id, ours.id);
    if (verdict === "ours") {
      this.quiet.add(row.id);
      return ours.id;
    }
    if (verdict === "theirs") {
      Object.assign(patch, replacedBy(ours, row, NAME_DETAILS));
    }
    const known = new Set(
      (ours.forms ?? []).map((form) => JSON.stringify(form))
    );
    const added = (row.forms ?? []).filter(
      (form) => !known.has(JSON.stringify(form))
    );
    const isShorter =
      verdict === "theirs" && (row.forms ?? []).length < known.size;
    if (added.length > 0 || isShorter) {
      const forms: NameForm[] =
        verdict === "theirs"
          ? (row.forms ?? [])
          : [...(ours.forms ?? []), ...added];
      Object.assign(patch, { forms, ...phoneticColumns({ ...ours, forms }) });
    }
    const pending = this.addedNames.get(ours.id);
    if (pending) {
      Object.assign(pending, patch);
    } else if (!isNothing(patch)) {
      this.namePatches.set(ours.id, {
        ...this.namePatches.get(ours.id),
        ...patch,
      });
    }
    return ours.id;
  }

  /** The principals of an event of the file, by their id there. */
  principalsInFile(event: Row<typeof events>): string[] {
    return (this.incoming.snapshot.participantsByEvent.get(event.id) ?? [])
      .filter((participant) => participant.role === "principal")
      .flatMap((participant) =>
        participant.personId ? [participant.personId] : []
      );
  }

  /** The paired person who is the only principal of an event of the file. */
  ownerHere(event: Row<typeof events>): string | undefined {
    const only = onlyOne(this.principalsInFile(event));
    return only ? this.same.get(only) : undefined;
  }

  /**
   * An event of the file that is not taken: one of a record that changed
   * only here, or one whose principals are all that or gone for good.
   */
  leftOut(event: Row<typeof events>): boolean {
    if (event.familyId) {
      return this.quiet.has(event.familyId);
    }
    const principals = this.principalsInFile(event);
    return (
      principals.length > 0 &&
      principals.every((id) => this.quiet.has(id) || this.dropped.has(id))
    );
  }

  /** What the base says about an event: the same for all it belongs to. */
  eventVerdict(
    row: Row<typeof events>,
    hereId?: string
  ): "theirs" | "ours" | null {
    const owners = row.familyId ? [row.familyId] : this.principalsInFile(row);
    const verdicts = new Set(
      owners.map((owner) => this.rowVerdict(owner, row.id, hereId))
    );
    const [verdict = null] = verdicts;
    return verdicts.size === 1 ? verdict : null;
  }

  /**
   * An event the base says the file changed says what the file says about it
   * (D-115), also where that is less; any other takes in what it does not
   * say yet.
   */
  takeDetails(row: Row<typeof events>, hereEvent: LifeEvent): void {
    const isReplaced = this.eventVerdict(row, hereEvent.id) === "theirs";
    const placeId = this.to(row.placeId);
    const patch: PatchValues<typeof events> =
      takenIn<Row<typeof events>>(
        hereEvent,
        row,
        isReplaced ? [] : EVENT_DETAILS
      ) ?? {};
    if (isReplaced) {
      Object.assign(
        patch,
        replacedBy<Row<typeof events>>(hereEvent, { ...row, placeId }, [
          ...EVENT_DETAILS,
          "customLabel",
          "dateSortMax",
          "dateSortMin",
          "dateValue",
          "placeId",
          "value",
        ])
      );
    }
    if (!isNothing(patch)) {
      this.eventPatches.set(hereEvent.id, patch);
    }
  }

  /** Nobody the event is about is described differently here (an age). */
  principalsAgree(row: Row<typeof events>, ours: LifeEvent): boolean {
    const here = this.principalsHere(ours.id);
    return (this.incoming.snapshot.participantsByEvent.get(row.id) ?? [])
      .filter((participant) => participant.role === "principal")
      .every((theirs) => {
        const personId = this.to(theirs.personId);
        const known = here.find(
          (participant) => participant.personId === personId
        );
        return !known || takenIn(known, theirs, PARTICIPANT_DETAILS) !== null;
      });
  }

  /**
   * The event here that says just what one of the file does. These are
   * found before the others, so one that says less does not take the place
   * of one that is here word for word.
   */
  eventAlikeHere(row: Row<typeof events>): LifeEvent | undefined {
    const key = eventKey(row, this.to(row.placeId));
    return this.eventsHereFor(row)?.find(
      (ours) =>
        !this.matchedEvents.has(ours.id) &&
        eventKey(ours, ours.placeId) === key &&
        EVENT_DETAILS.every(
          (column) => saidIn(ours[column]) === saidIn(row[column])
        ) &&
        this.principalsAgree(row, ours)
    );
  }

  /**
   * The event here that one of the file is: with the same words, else one
   * that says more. Where the two contradict each other in a detail, they
   * are one only if the file's version is taken anyway.
   */
  eventHereFor(
    row: Row<typeof events>,
    placeId: string | null,
    candidates: readonly LifeEvent[]
  ): LifeEvent | undefined {
    const key = eventKey(row, placeId);
    const open = candidates.filter(
      (ours) =>
        !this.matchedEvents.has(ours.id) && this.principalsAgree(row, ours)
    );
    const alike = open.filter((ours) => eventKey(ours, ours.placeId) === key);
    const twin = (among: readonly LifeEvent[]): LifeEvent | undefined =>
      twinOf<LifeEvent>(among, row, EVENT_DETAILS)?.row;
    return (
      twin(alike) ??
      alike.find((ours) => this.eventVerdict(row, ours.id) === "theirs") ??
      twin(open.filter((ours) => saysNoMore(row, placeId, ours)))
    );
  }

  /**
   * The events here that an event of the file could be: those of its family,
   * or those that all its principals have in common.
   */
  eventsHereFor(event: Row<typeof events>): readonly LifeEvent[] | null {
    if (event.familyId) {
      const familyId = this.same.get(event.familyId);
      return familyId ? (this.here.eventsByFamily.get(familyId) ?? []) : null;
    }
    const inFile = this.principalsInFile(event);
    const principals = inFile.flatMap((id) => this.same.get(id) ?? []);
    const [first, ...others] = principals;
    if (!first || principals.length < inFile.length) {
      return null;
    }
    return this.eventsAsPrincipal(first).filter(({ id }) =>
      others.every((personId) =>
        this.principalsHere(id).some((other) => other.personId === personId)
      )
    );
  }

  principalsHere(eventId: string): EventParticipant[] {
    return (this.here.participantsByEvent.get(eventId) ?? []).filter(
      ({ role }) => role === "principal"
    );
  }

  /** The events here of which this person is a principal. */
  eventsAsPrincipal(personId: string): LifeEvent[] {
    return (this.here.participationsByPerson.get(personId) ?? []).flatMap(
      (participation) => {
        const ours = this.here.events.get(participation.eventId);
        return participation.role === "principal" && ours ? [ours] : [];
      }
    );
  }

  /**
   * An event the file adds, cited and counted for the person here it
   * belongs to; `principal` only for an event that needs its participant.
   */
  addEvent(
    row: Row<typeof events>,
    owner: string | undefined,
    { principal = false } = {}
  ): void {
    this.rows.events.push(row);
    this.cited.push({ id: row.id, kind: "event" });
    if (!owner) {
      return;
    }
    if (principal) {
      this.rows.participants.push({
        eventId: row.id,
        id: uuidv7(),
        personId: owner,
        role: "principal",
      });
    }
    this.added(owner).events.push(row.id);
  }

  events(): void {
    const alikeHere = new Map<string, LifeEvent>();
    const taken: Row<typeof events>[] = [];
    for (const row of this.reading.rows.events) {
      if (this.leftOut(row)) {
        this.dropped.add(row.id);
        continue;
      }
      taken.push(row);
      const alike = this.eventAlikeHere(row);
      if (alike) {
        alikeHere.set(row.id, alike);
        this.matchedEvents.add(alike.id);
      }
    }
    for (const row of taken) {
      const placeId = this.to(row.placeId);
      const candidates = this.eventsHereFor(row);
      const hereEvent =
        alikeHere.get(row.id) ??
        this.eventHereFor(row, placeId, candidates ?? []);
      const isOurs = this.eventVerdict(row, hereEvent?.id) === "ours";
      if (hereEvent) {
        this.same.set(row.id, hereEvent.id);
        this.matchedEvents.add(hereEvent.id);
        if (row.isPrimary) {
          this.firstHere.add(hereEvent.id);
        }
        if (isOurs) {
          this.quiet.add(row.id);
        } else {
          this.takeDetails(row, hereEvent);
        }
        continue;
      }
      if (isOurs) {
        // Changed or deleted here, as before in the file.
        this.dropped.add(row.id);
        continue;
      }
      const sameType = candidates?.some((ours) => ours.type === row.type);
      if (row.isPrimary) {
        this.firstInFile.add(row.id);
      }
      this.addEvent(
        {
          ...row,
          familyId: this.to(row.familyId),
          isPrimary: sameType ? false : row.isPrimary,
          placeId,
        },
        this.ownerHere(row)
      );
    }
    this.rows.participants.push(
      ...unfolded(
        [...this.here.participantsByEvent.values()].flat(),
        this.reading.rows.participants
          .filter((row) => !this.quiet.has(row.eventId))
          .map((row) => ({
            ...row,
            eventId: this.to(row.eventId),
            personId: this.to(row.personId),
          })),
        participantKey,
        PARTICIPANT_DETAILS,
        ({ eventId, id }, patch) => {
          this.takeIn([{ id: eventId, kind: "event" }], (tx) => {
            tx.update(eventParticipants, id, patch);
          });
        }
      )
    );
    this.rows.associations.push(
      ...unfolded(
        [...this.here.associationsByPerson.values()].flat(),
        this.reading.rows.associations
          .filter((row) => !this.quiet.has(row.personId))
          .map((row) => ({
            ...row,
            associateId: this.to(row.associateId),
            personId: this.to(row.personId),
          })),
        tieKey,
        ["roleDetail"],
        ({ id, personId }, patch) => {
          this.takeIn([{ id: personId, kind: "person" }], (tx) => {
            tx.update(personAssociations, id, patch);
          });
        }
      ).filter((row) => row.personId !== row.associateId)
    );
  }

  /** A row here takes in details of the file. */
  takeIn(at: Filling["at"], write: Filling["write"]): void {
    this.fillings.push({ at, write });
  }

  /** A link of the file that is not on a record changed only here. */
  readonly notOnQuiet = (row: { targetId: string }): boolean =>
    !this.quiet.has(row.targetId);

  /**
   * Citations of the file: one that says the same is here already, one of
   * the same place in the source at the same statement says more about it
   * unless the two contradict each other. The others are added. Gives the
   * first of the citations here that say the same, for each of them.
   */
  citations(links: readonly Row<typeof citationLinks>[]): Map<string, string> {
    const firstOf = new Map<string, string>();
    const byWords = new Map<string, string>();
    for (const row of this.here.citations.values()) {
      const words = citationKey(row);
      const first = byWords.get(words) ?? row.id;
      byWords.set(words, first);
      firstOf.set(row.id, first);
    }
    const linksOf = new Map<string, Row<typeof citationLinks>[]>();
    for (const link of links) {
      pushTo(linksOf, link.citationId, link);
    }
    const filled = new Map<string, Citation>();
    /** Citations here at the statements of this one that may be it. */
    const atStatements = (row: Row<typeof citations>): Citation[] =>
      (linksOf.get(row.id) ?? []).flatMap((link) =>
        (
          this.here.citationLinksByTarget.get(
            targetKey(link.targetKind, this.to(link.targetId))
          ) ?? []
        ).flatMap(({ citationId }) => {
          const ours =
            filled.get(citationId) ?? this.here.citations.get(citationId);
          return ours && findingKey(ours) === findingKey(row) ? [ours] : [];
        })
      );
    for (const file of this.reading.rows.citations) {
      const row = { ...file, sourceId: this.to(file.sourceId) };
      const sameId = byWords.get(citationKey(row));
      if (sameId) {
        this.same.set(row.id, sameId);
        continue;
      }
      const ours = twinOf<Citation>(
        atStatements(row),
        row,
        CITATION_DETAILS
      )?.row;
      if (ours) {
        this.same.set(row.id, ours.id);
        filled.set(ours.id, this.fillCitation(ours, row));
      } else {
        this.rows.citations.push(row);
      }
    }
    return firstOf;
  }

  /** The citation here with what the one of the file says beyond it. */
  fillCitation(ours: Citation, row: Row<typeof citations>): Citation {
    const patch = takenIn<Row<typeof citations>>(ours, row, CITATION_DETAILS);
    if (!patch || isNothing(patch)) {
      return ours;
    }
    if (patch.transcription) {
      patch.transcriptionStatus = row.transcriptionStatus ?? "manual";
    }
    const at = this.here.citationLinksByCitation.get(ours.id) ?? [];
    this.takeIn(
      at.map(({ targetId, targetKind }) => ({
        id: targetId,
        kind: targetKind,
      })),
      (tx) => {
        tx.update(citations, ours.id, patch);
      }
    );
    return { ...ours, ...patch };
  }

  citationsAndLinks(): void {
    const fileLinks = this.reading.rows.citationLinks.filter(this.notOnQuiet);
    const firstOf = this.citations(fileLinks);
    const linksHere = [...this.here.citationLinksByCitation.values()].flat();
    // Of citations here that say the same, the one at the statement counts.
    const atStatement = new Map(
      linksHere.map((link) => [
        linkKey({ ...link, citationId: firstOf.get(link.citationId) }),
        link.citationId,
      ])
    );
    this.rows.citationLinks.push(
      ...unfolded(
        linksHere,
        fileLinks.map((link) => {
          const citationId = this.to(link.citationId);
          const targetId = this.to(link.targetId);
          const row = {
            ...link,
            citationId: firstOf.get(citationId) ?? citationId,
            targetId,
          };
          return {
            ...row,
            citationId: atStatement.get(linkKey(row)) ?? citationId,
          };
        }),
        linkKey,
        ["informant"],
        ({ id, targetId, targetKind }, patch) => {
          this.takeIn([{ id: targetId, kind: targetKind }], (tx) => {
            tx.update(citationLinks, id, patch);
          });
        }
      )
    );
    this.rows.notes.push(
      ...unseen(
        [...this.here.notes.values()].map(noteKey),
        this.reading.rows.notes.filter(this.notOnQuiet),
        (row) => ({ ...row, targetId: this.to(row.targetId) }),
        noteKey
      )
    );
    this.rows.mediaLinks.push(
      ...unfolded(
        [...this.here.mediaLinksByMedia.values()].flat(),
        this.reading.rows.mediaLinks.filter(this.notOnQuiet).map((row) => ({
          ...row,
          mediaId: this.to(row.mediaId),
          targetId: this.to(row.targetId),
        })),
        shownKey,
        MEDIA_LINK_DETAILS,
        ({ id, targetId, targetKind }, patch) => {
          this.takeIn([{ id: targetId, kind: targetKind }], (tx) => {
            tx.update(mediaLinks, id, patch);
          });
        }
      )
    );
  }

  /**
   * Leaves out what points at a row that is not taken, and what points at
   * that, until nothing more goes.
   */
  prune(): void {
    this.leaveOut(this.dropped);
    const cited = this.cited.filter((target) => !this.dropped.has(target.id));
    this.cited.splice(0, this.cited.length, ...cited);
    this.pruneUnused();
  }

  /**
   * What the file has only for something that is left out goes too:
   * citations, their sources and the repositories of those, places. What
   * was at one of them (a note, a scan) goes with it, and may leave the
   * next one without a use.
   */
  pruneUnused(): void {
    let gone = new Set<string>();
    do {
      gone = new Set([...this.unusedRecords(), ...this.unusedPlaces()]);
      this.leaveOut(gone);
    } while (gone.size > 0);
    this.pruneUnusedMedia();
  }

  /** Citations that cite nothing any more, and what only they led to. */
  unusedRecords(): string[] {
    const { rows } = this;
    const citedInFile = new Set(
      this.reading.rows.citationLinks.map((link) => link.citationId)
    );
    const citedNow = new Set(rows.citationLinks.map((link) => link.citationId));
    const isCited = ({ id }: { id: string }) =>
      !citedInFile.has(id) || citedNow.has(id);
    const usedInFile = new Set(
      this.reading.rows.citations.map((row) => row.sourceId)
    );
    const usedNow = new Set(
      rows.citations.filter(isCited).map((row) => row.sourceId)
    );
    const isUsed = ({ id }: { id: string }) =>
      !usedInFile.has(id) || usedNow.has(id);
    const unused = rows.sources.filter((row) => !isUsed(row));
    const heldBy = new Set([
      ...rows.sources.filter(isUsed).map((row) => row.repositoryId),
      ...this.archivesTaken,
    ]);
    const left = new Set(unused.map((row) => row.repositoryId));
    const archives = rows.repositories.filter(
      ({ id }) => left.has(id) && !heldBy.has(id)
    );
    return [
      ...rows.citations.filter((row) => !isCited(row)),
      ...unused,
      ...archives,
    ].map((row) => row.id);
  }

  /** Places the file has only for events that are left out. */
  unusedPlaces(): string[] {
    const { rows } = this;
    const parents = new Map(rows.places.map((row) => [row.id, row.parentId]));
    /** The new places among these, with the places they lie in. */
    const withParents = (placeIds: Iterable<string | null>): Set<string> => {
      const used = new Set<string>();
      for (const placeId of placeIds) {
        let current = placeId;
        while (current && parents.has(current) && !used.has(current)) {
          used.add(current);
          current = parents.get(current) ?? null;
        }
      }
      return used;
    };
    const inFile = withParents(
      this.reading.rows.events.map((row) => this.to(row.placeId))
    );
    const all = [...parents.keys()];
    const stays = withParents([
      ...rows.events.map((row) => row.placeId ?? null),
      // One no event of the file names was in it for its own sake.
      ...all.filter((id) => !inFile.has(id)),
    ]);
    return all.filter((id) => !stays.has(id));
  }

  /**
   * Media the file has only for what is left out: not added, and taken
   * out again where its file was stored as the file was read.
   */
  pruneUnusedMedia(): void {
    const usedInFile = new Set(
      this.reading.rows.mediaLinks.map((row) => this.to(row.mediaId))
    );
    const usedNow = new Set(this.rows.mediaLinks.map((row) => row.mediaId));
    const goes = (id: string) => usedInFile.has(id) && !usedNow.has(id);
    this.media.splice(
      0,
      this.media.length,
      ...this.media.filter((row) => !goes(row.id))
    );
    for (const id of this.reading.mediaUpdates.keys()) {
      if (goes(id) && !this.here.media.has(id)) {
        this.removals.media.push(id);
      }
    }
  }

  nameComesFirst(id: string, isPrimary: boolean): void {
    this.namePatches.set(id, { ...this.namePatches.get(id), isPrimary });
  }

  eventComesFirst(id: string, isPrimary: boolean): void {
    this.eventPatches.set(id, { ...this.eventPatches.get(id), isPrimary });
  }

  /** The file's version of a value comes first where the user wants it. */
  putFirst(): void {
    for (const row of this.rows.names) {
      const { personId } = row;
      if (
        this.firstInFile.has(row.id) &&
        this.lead.has(leadKey(personId, "name"))
      ) {
        row.isPrimary = true;
        for (const name of this.here.namesByPerson.get(personId) ?? []) {
          if (name.isPrimary) {
            this.nameComesFirst(name.id, false);
          }
        }
      }
    }
    const ownerOf = this.eventOwners();
    for (const row of this.rows.events) {
      const personId = ownerOf.get(row.id);
      if (
        personId &&
        this.firstInFile.has(row.id) &&
        this.lead.has(leadKey(personId, row.type))
      ) {
        row.isPrimary = true;
        this.stepBack(personId, row.type);
      }
    }
  }

  /** Whose the events are that the file adds to persons here. */
  eventOwners(): Map<string, string> {
    return new Map(
      [...this.addedTo].flatMap(([personId, added]) =>
        added.events.map((id): [string, string] => [id, personId])
      )
    );
  }

  leadingRows(): LeadingRows {
    const ownerOf = this.eventOwners();
    const names = new Map<string, Row<typeof personNames>[]>();
    for (const row of this.rows.names) {
      if (this.firstInFile.has(row.id)) {
        pushTo(names, row.personId, row);
      }
    }
    const leading = new Map<string, Row<typeof events>[]>();
    for (const row of this.rows.events) {
      const owner = row.familyId ?? ownerOf.get(row.id);
      if (owner && this.firstInFile.has(row.id)) {
        pushTo(leading, owner, row);
      }
    }
    return { events: leading, names };
  }

  /** The events here of a kind no longer come first of it. */
  stepBack(personId: string, type: EventType): void {
    for (const event of this.ownEventsHere(personId)) {
      if (event.type === type && event.isPrimary) {
        this.eventComesFirst(event.id, false);
      }
    }
  }

  /** Takes these rows out, with every row that goes with one of them. */
  leaveOut(ids: ReadonlySet<string>): void {
    const { rows } = this;
    const gone = allThatGoes((table) => rowsOfTable(rows, table), ids);
    dropRows(rows, gone);
    for (const id of gone) {
      this.dropped.add(id);
    }
  }

  /**
   * Of a person or family here the file changed, what the file no longer has
   * and the tree left as it was goes: names, own events, children. A name or
   * event of the file that came first there comes first here when the one
   * here goes.
   */
  removeReplaced(found: ReadonlySet<string>): void {
    if (this.replaced.size + this.mixed.size === 0) {
      return;
    }
    const leading = this.leadingRows();
    for (const hereId of [...this.replaced, ...this.mixed]) {
      if (this.here.persons.has(hereId)) {
        this.replacePerson(hereId, found, leading);
      } else if (this.here.families.has(hereId)) {
        this.replaceFamily(hereId, found, leading);
      }
    }
  }

  replacePerson(
    hereId: string,
    found: ReadonlySet<string>,
    leading: LeadingRows
  ): void {
    const ownEvents = this.ownEventsHere(hereId);
    const goneEvents = ownEvents.filter(
      ({ id }) => !found.has(id) && this.goesUnfound(hereId, id)
    );
    // A name the file leaves out on purpose was never in it (D-112).
    const goneNames = (this.here.namesByPerson.get(hereId) ?? []).filter(
      (name) =>
        this.goesUnfound(hereId, name.id) &&
        !(found.has(name.id) || isNameWithheld(this.here, name))
    );
    const eventIds = goneEvents.map((event) => event.id);
    const nameIds = goneNames.map((name) => name.id);
    this.removals.events.push(...eventIds);
    this.removals.names.push(...nameIds);
    if (nameIds.length > 0 || eventIds.length > 0) {
      this.removedFrom.set(hereId, { events: eventIds, names: nameIds });
    }
    if (goneNames.some((name) => name.isPrimary)) {
      for (const row of leading.names.get(hereId) ?? []) {
        row.isPrimary = true;
      }
      for (const name of this.here.namesByPerson.get(hereId) ?? []) {
        if (this.firstHere.has(name.id)) {
          this.nameComesFirst(name.id, true);
        }
      }
    }
    this.firstAgain(goneEvents, leading.events.get(hereId) ?? [], ownEvents);
  }

  replaceFamily(
    hereId: string,
    found: ReadonlySet<string>,
    leading: LeadingRows
  ): void {
    const eventsHere = this.here.eventsByFamily.get(hereId) ?? [];
    const goneEvents = eventsHere.filter(
      ({ id }) => !found.has(id) && this.goesUnfound(hereId, id)
    );
    this.removals.events.push(...goneEvents.map((event) => event.id));
    for (const link of this.here.childrenByFamily.get(hereId) ?? []) {
      // A child the user keeps stays with their parents.
      if (
        this.goesUnfound(hereId, link.id) &&
        !(found.has(link.id) || this.keep.has(link.childId))
      ) {
        this.removals.children.push(link.id);
      }
    }
    this.firstAgain(goneEvents, leading.events.get(hereId) ?? [], eventsHere);
  }

  /**
   * An event of the file that came first of its kind there comes first
   * here when the first one here of that kind goes.
   */
  firstAgain(
    goneEvents: readonly LifeEvent[],
    leading: readonly Row<typeof events>[],
    eventsHere: readonly LifeEvent[]
  ): void {
    const goneTypes = new Set(
      goneEvents.filter((event) => event.isPrimary).map((event) => event.type)
    );
    if (goneTypes.size === 0) {
      return;
    }
    for (const row of leading) {
      if (goneTypes.has(row.type)) {
        row.isPrimary = true;
      }
    }
    for (const event of eventsHere) {
      if (this.firstHere.has(event.id) && goneTypes.has(event.type)) {
        this.eventComesFirst(event.id, true);
      }
    }
  }

  /** Events here whose only principal is the person. */
  ownEventsHere(personId: string): LifeEvent[] {
    return this.eventsAsPrincipal(personId).filter(
      ({ familyId, id }) =>
        !familyId &&
        this.principalsHere(id).every((other) => other.personId === personId)
    );
  }

  /**
   * Persons and families here the file deleted and the tree left as they
   * were go, unless the user keeps them or a record of the file was found
   * to be them after all.
   */
  removeDeleted(found: ReadonlySet<string>): void {
    if (!this.base) {
      return;
    }
    const goes = (id: string) => !(this.keep.has(id) || found.has(id));
    // A family of a partner the user keeps stays with them.
    const familyGoes = (id: string) =>
      goes(id) &&
      !(this.here.partnersByFamily.get(id) ?? []).some((partner) =>
        this.keep.has(partner.personId)
      );
    this.removals.persons.push(...this.base.deletedInFile.persons.filter(goes));
    this.removals.families.push(
      ...this.base.deletedInFile.families.filter(familyGoes)
    );
  }

  fileSourceId: string | null = null;

  fileSource(input: FileSourceInput | null): void {
    if (!input || this.cited.length === 0) {
      return;
    }
    const sourceId = uuidv7();
    this.fileSourceId = sourceId;
    const citationId = uuidv7();
    this.rows.sources.push({
      id: sourceId,
      text: input.text,
      title: input.title,
      type: "other",
    });
    this.rows.citations.push({ id: citationId, sourceId });
    for (const target of this.cited) {
      this.rows.citationLinks.push({
        citationId,
        id: uuidv7(),
        targetId: target.id,
        targetKind: target.kind,
      });
    }
  }

  /**
   * Records of the file Urahn keeps without showing them, once each. The
   * file's home person is not taken: the tree has persons and its own way
   * of being looked at, and the change history could not take it back.
   */
  metaRows(): void {
    const { extraRecords } = this.reading;
    const kept: GedcomNode[] = parseStoredNodes(
      this.here.meta.get(EXTRA_RECORDS_META_KEY)
    );
    const known = new Set(kept.map((node) => JSON.stringify(node)));
    const added = extraRecords.filter(
      (node) => !known.has(JSON.stringify(node))
    );
    if (added.length > 0) {
      this.meta.set(
        EXTRA_RECORDS_META_KEY,
        JSON.stringify([...kept, ...added])
      );
    }
  }
}

/** Works out what merging the file into the open tree adds and pairs. */
export const planMerge = (
  here: TreeSnapshot,
  incoming: IncomingTree,
  options: MergeOptions
): MergePlan => {
  const planner = new Planner(here, incoming, options);
  planner.mediaItems();
  planner.persons(options.pairs);
  planner.sourcesAndRepositories();
  planner.places();
  planner.families();
  planner.names();
  planner.events();
  planner.citationsAndLinks();
  planner.prune();
  // What here a record of the file was found to be.
  const found = new Set(planner.same.values());
  planner.putFirst();
  planner.removeReplaced(found);
  planner.removeDeleted(found);
  planner.fileSource(options.fileSource);
  planner.metaRows();
  const { rows } = planner;
  const fresh = new Set(planner.media.map((row) => row.id));
  /** Places, sources and archives here that get a name, a note, a scan. */
  const addedTo = [
    ...rows.placeNames.map(({ placeId }) => placeId),
    ...[...rows.notes, ...rows.mediaLinks, ...rows.citationLinks].map(
      ({ targetId }) => targetId
    ),
  ].filter(
    (id) =>
      here.places.has(id) || here.sources.has(id) || here.repositories.has(id)
  );
  return {
    addedTo: planner.addedTo,
    fileSourceId: planner.fileSourceId,
    media: planner.media,
    // A stored file that was here already keeps what it says here.
    mediaUpdates: new Map(
      [...incoming.reading.mediaUpdates].filter(
        ([id]) => !(here.media.has(id) || fresh.has(id))
      )
    ),
    meta: planner.meta,
    childPatches: planner.childPatches,
    eventPatches: planner.eventPatches,
    familyPatches: planner.familyPatches,
    fillings: planner.fillings,
    namePatches: planner.namePatches,
    personPatches: planner.personPatches,
    removals: planner.removals,
    conflicts: [...planner.conflicts.values()],
    recordsChanged: new Set([...planner.recordsChanged, ...addedTo]),
    removedFrom: planner.removedFrom,
    rows,
  };
};

/** Takes a partner out of a family; both stay. */
const removePartner = (tx: Tx, familyPartnerId: string): void => {
  tx.remove(familyPartners, familyPartnerId);
};

/** Writes a plan: one write, so one step to undo. */
export const writeMerge = (tx: Tx, plan: MergePlan): void => {
  writeRows(tx, plan);
  for (const [id, patch] of plan.personPatches) {
    tx.update(persons, id, patch);
  }
  for (const [id, patch] of plan.namePatches) {
    tx.update(personNames, id, patch);
  }
  for (const [id, patch] of plan.eventPatches) {
    tx.update(events, id, patch);
  }
  for (const [id, patch] of plan.familyPatches) {
    tx.update(families, id, patch);
  }
  for (const [id, patch] of plan.childPatches) {
    tx.update(familyChildren, id, patch);
  }
  for (const { write } of plan.fillings) {
    write(tx);
  }
  for (const [key, value] of plan.meta) {
    tx.setMeta(key, value);
  }
  const { removals } = plan;
  const goes = [
    [deleteName, removals.names],
    [deleteEvent, removals.events],
    [removeChild, removals.children],
    [removePartner, removals.partners],
    [deleteFamily, removals.families],
    [deletePerson, removals.persons],
    [deleteMedia, removals.media],
  ] as const;
  for (const [remove, ids] of goes) {
    for (const id of ids) {
      remove(tx, id);
    }
  }
};
