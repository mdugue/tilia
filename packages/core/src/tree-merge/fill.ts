import { pushTo } from "../collections";
import type { GedcomExtensionNode } from "../schema";
import { extensionsTakingIn, fileIdentitiesOf } from "../store/merge";
import { joinedNodes } from "../store/merge-links";
import { norm } from "./keys";

/*
 * What a row here takes in from the row of the file it was found to be
 * (D-106): details it does not have yet. A detail it says differently makes
 * two rows of them, so neither is dropped.
 */

interface Extended {
  extensions?: GedcomExtensionNode[] | null;
}

/** Details of an event beyond what `eventKey` tells it by. */
export const EVENT_DETAILS = [
  "description",
  "cause",
  "agency",
  "address",
] as const;

export const NAME_DETAILS = ["language", "dateValue"] as const;

export const CITATION_DETAILS = [
  "transcription",
  "quality",
  "sourceKind",
  "url",
  "note",
] as const;

export const MEDIA_LINK_DETAILS = ["caption", "cropRect"] as const;

export const PARTICIPANT_DETAILS = [
  "personPhrase",
  "age",
  "roleDetail",
  "note",
] as const;

/*
 * What a place, a source or a repository takes in: a group of columns only
 * together, since a shelf mark is one of its archive and coordinates are of
 * the place with that GOV id. `type` stands apart: "other" says nothing.
 */
export const PLACE_DETAILS = [["govId"], ["govId", "lat", "lng"]] as const;

export const SOURCE_DETAILS = [
  ["abbreviation"],
  ["author"],
  ["publication"],
  ["repositoryId", "callNumber"],
  ["text"],
  ["note"],
] as const;

export const REPOSITORY_DETAILS = [
  ["address"],
  ["url"],
  ["email"],
  ["phone"],
  ["note"],
] as const;

/** A detail as it is compared: empty when nothing is said. */
export const saidIn = (value: unknown): string => {
  if (value === null || value === undefined) {
    return "";
  }
  return typeof value === "string" ? norm(value) : JSON.stringify(value);
};

/** The columns the version of the file says otherwise, emptied ones too. */
export const replacedBy = <Row extends object>(
  ours: Partial<Row>,
  theirs: Partial<Row>,
  columns: readonly (keyof Row)[]
): Partial<Row> => {
  const patch: Partial<Row> = {};
  for (const column of columns) {
    if (saidIn(theirs[column]) !== saidIn(ours[column])) {
      Object.assign(patch, { [column]: theirs[column] ?? null });
    }
  }
  return patch;
};

/**
 * The columns `ours` takes in from `theirs`, none where it says all of it
 * already; `null` where the two contradict each other.
 */
export const takenIn = <Ours extends Extended>(
  ours: Ours,
  theirs: Partial<Ours>,
  details: readonly (keyof Ours)[]
): Partial<Ours> | null => {
  const patch: Partial<Ours> = {};
  for (const column of details) {
    const value = theirs[column];
    const said = saidIn(value);
    const here = saidIn(ours[column]);
    if (value !== undefined && said && said !== here) {
      if (here) {
        return null;
      }
      patch[column] = value;
    }
  }
  const kept = ours.extensions ?? null;
  const extensions = joinedNodes(kept, theirs.extensions ?? null);
  if (extensions !== kept) {
    patch.extensions = extensions;
  }
  return patch;
};

/** Whether a patch of `takenIn` has nothing to write. */
export const isNothing = (patch: object): boolean =>
  Object.keys(patch).length === 0;

interface FiledRecord extends Extended {
  id: string;
  uid: string | null;
  extensions: GedcomExtensionNode[] | null;
  type?: string;
}

/**
 * Fills records here from those of the file they were found to be, one
 * after the other, with what they say nothing of. A record is not told
 * twice: `settle` says what is taken where the two differ.
 */
export const recordFiller = <Row extends FiledRecord>(
  groups: readonly (readonly (keyof Row)[])[],
  write: (id: string, patch: Partial<Row>) => void,
  settle: (ours: Row, theirs: Partial<Row>) => Partial<Row>
): ((here: Row | undefined, theirs: Partial<Row>) => void) => {
  const filled = new Map<string, Row>();
  return (here, theirs) => {
    if (!here) {
      return;
    }
    const ours = filled.get(here.id) ?? here;
    const patch: Partial<Row> = {};
    for (const group of groups) {
      Object.assign(
        patch,
        takenIn(ours, { ...theirs, extensions: null }, group)
      );
    }
    if (ours.type === "other" && theirs.type && theirs.type !== "other") {
      patch.type = theirs.type;
    }
    const extensions = extensionsTakingIn(
      ours,
      fileIdentitiesOf(theirs),
      theirs.extensions ?? null
    );
    if (extensions !== ours.extensions) {
      patch.extensions = extensions;
    }
    Object.assign(patch, settle({ ...ours, ...patch }, theirs));
    if (!isNothing(patch)) {
      filled.set(here.id, { ...ours, ...patch });
      write(here.id, patch);
    }
  };
};

/**
 * The first of `rows` that says all the row of the file does, else the first
 * that can take in what it lacks; none where all of them contradict it.
 */
export const twinOf = <Row extends Extended>(
  rows: readonly Row[],
  theirs: Partial<Row>,
  details: readonly (keyof Row)[]
): { row: Row; patch: Partial<Row> } | undefined => {
  const fitting = rows.flatMap((row) => {
    const patch = takenIn(row, theirs, details);
    return patch ? [{ patch, row }] : [];
  });
  return fitting.find(({ patch }) => isNothing(patch)) ?? fitting.at(0);
};

/**
 * Rows of the file that are not here yet, by a key both sides share. A row
 * already there that says the same speaks for the one of the file and takes
 * in what it lacks (`fill`); where all of them say it differently, both stay.
 */
export const unfolded = <
  Here extends Extended & { id: string },
  There extends Partial<Here> & Extended,
>(
  hereRows: Iterable<Here>,
  fileRows: readonly There[],
  keyOf: (row: Here | There) => string,
  details: readonly (keyof Here)[],
  fill: (row: Here, patch: Partial<Here>) => void
): There[] => {
  /** What is known under a key; `here` is missing on a row being added. */
  const known = new Map<string, { says: Partial<Here>; here?: Here }[]>();
  for (const here of hereRows) {
    pushTo(known, keyOf(here), { here, says: here });
  }
  const added: There[] = [];
  for (const row of fileRows) {
    const key = keyOf(row);
    const entries = known.get(key) ?? [];
    const twin = twinOf<Partial<Here>>(
      entries.map(({ says }) => says),
      row,
      details
    );
    const entry = entries.find(({ says }) => says === twin?.row);
    if (!twin || !entry) {
      pushTo(known, key, { says: row });
      added.push(row);
      continue;
    }
    const { patch } = twin;
    if (isNothing(patch)) {
      continue;
    }
    if (entry.here) {
      fill(entry.here, patch);
      entry.says = { ...entry.says, ...patch };
    } else {
      Object.assign(entry.says, patch);
    }
  }
  return added;
};
