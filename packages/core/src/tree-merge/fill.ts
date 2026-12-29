import { pushTo } from "../collections";
import type { GedcomExtensionNode } from "../schema";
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

/** A detail as it is compared: empty when nothing is said. */
export const saidIn = (value: unknown): string => {
  if (value === null || value === undefined) {
    return "";
  }
  return typeof value === "string" ? norm(value) : JSON.stringify(value);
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
    const fitting = (known.get(key) ?? []).flatMap((entry) => {
      const patch = takenIn<Partial<Here>>(entry.says, row, details);
      return patch ? [{ entry, patch }] : [];
    });
    const twin = fitting.find(({ patch }) => isNothing(patch)) ?? fitting.at(0);
    if (!twin) {
      pushTo(known, key, { says: row });
      added.push(row);
      continue;
    }
    const { entry, patch } = twin;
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
