import type { TreeSnapshot } from "../snapshot/types";
import { fingerprintsOf, recordKey } from "./base";
import type { MergeBase } from "./base";

/**
 * What a shared base says about each person and family (D-115), by
 * `recordKey`. A record changed on one side only is taken from that side;
 * one changed on both sides, or not known to the base, is merged as without
 * a base (D-106).
 */
export interface BaseComparison {
  /** Changed in the file, not here: the file's version is taken. */
  theirs: ReadonlySet<string>;
  /** Changed here, not in the file: the file adds nothing to it. */
  ours: ReadonlySet<string>;
  /** Deleted here, unchanged in the file: it does not come back. */
  stayDeleted: ReadonlySet<string>;
  /** Unchanged here, deleted in the file: removed here, by id here. */
  deletedInFile: {
    persons: readonly string[];
    families: readonly string[];
  };
}

/** Compares the tree here and a file with the base both grew from. */
export const compareWithBase = (
  here: TreeSnapshot,
  incoming: TreeSnapshot,
  base: MergeBase
): BaseComparison => {
  const ours = fingerprintsOf(here);
  const theirs = fingerprintsOf(incoming);
  const idHere = new Map<string, string>();
  for (const person of here.persons.values()) {
    idHere.set(recordKey("person", person), person.id);
  }
  for (const family of here.families.values()) {
    idHere.set(recordKey("family", family), family.id);
  }
  const result = {
    deletedInFile: { families: [] as string[], persons: [] as string[] },
    ours: new Set<string>(),
    stayDeleted: new Set<string>(),
    theirs: new Set<string>(),
  };
  for (const [key, before] of Object.entries(base.records)) {
    const nowHere = ours[key];
    const inFile = theirs[key];
    if (nowHere === undefined) {
      if (inFile === before) {
        result.stayDeleted.add(key);
      }
      continue;
    }
    if (inFile === undefined) {
      const id = idHere.get(key);
      if (id && nowHere === before) {
        const list = key.startsWith("person:")
          ? result.deletedInFile.persons
          : result.deletedInFile.families;
        list.push(id);
      }
      continue;
    }
    if (nowHere === before && inFile !== before) {
      result.theirs.add(key);
    } else if (inFile === before && nowHere !== before) {
      result.ours.add(key);
    }
  }
  return result;
};
