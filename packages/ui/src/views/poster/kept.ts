import { createLocalStorage } from "@ui-sdk/core";
import { useCallback, useEffect, useMemo, useState } from "react";

import { isRecord, storedRecord } from "../../lib/stored";
import { useApp } from "../../state/app";
import { projectKey } from "../../state/storage-keys";
import { leavesOut, NOTHING_LEFT_OUT } from "./families";
import type { FamilyLevel, LeftBranch, LeftOut } from "./families";
import { POSTER_KINDS, POSTER_PARTS } from "./layout";
import type { PosterKind, PosterPart } from "./layout";
import { FORMATS } from "./look";
import type { Format } from "./look";

/*
 * What Gestalten keeps of a project's posters on this device, so that
 * another kind, a look at the register or the next day finds a poster as
 * it was left. It is saved as it is chosen, without a button. How posters
 * look in general is kept for all projects (`look.ts`).
 */

/** What is chosen for a person, the same on every kind of poster. */
export interface KeptPerson {
  left: LeftOut;
  /** The degree of kinship; missing while the poster decides it. */
  reach?: number | null;
}

/** What is chosen for one poster: a kind and part around a person. */
interface KeptPoster {
  title?: string;
  paper?: string;
  /** Whose descendants stand out. */
  mark?: string;
  /** Whom the folded plans are for, one a line. */
  recipients?: string;
}

/** The poster last worked on, to go on with. */
export interface LastPoster {
  format: Format;
  id: string;
  kind: PosterKind;
  part: PosterPart;
  plain: boolean;
}

export interface Kept {
  last: LastPoster | null;
  persons: Readonly<Record<string, KeptPerson>>;
  posters: Readonly<Record<string, KeptPoster>>;
}

const KEPT_PERSON: KeptPerson = { left: NOTHING_LEFT_OUT };
const KEPT_POSTER: KeptPoster = {};

const recordOf = (value: unknown): Record<string, unknown> =>
  isRecord(value) ? value : {};

const isLevel = (value: unknown): value is FamilyLevel =>
  value === "partner" || value === "none";

const branchOf = (value: unknown): LeftBranch[] => {
  const { personId, way } = recordOf(value);
  return typeof personId === "string" && (way === "up" || way === "down")
    ? [{ personId, way }]
    : [];
};

const leftOf = (value: unknown): LeftOut => {
  const { apart, branches, families } = recordOf(value);
  return {
    apart: apart === true,
    branches: Array.isArray(branches) ? branches.flatMap(branchOf) : [],
    families: Object.fromEntries(
      Object.entries(recordOf(families)).filter(
        (entry): entry is [string, FamilyLevel] => isLevel(entry[1])
      )
    ),
  };
};

const personOf = (value: unknown): KeptPerson => {
  const { left, reach } = recordOf(value);
  return {
    left: leftOf(left),
    ...(reach === null || typeof reach === "number" ? { reach } : {}),
  };
};

const posterOf = (value: unknown): KeptPoster => {
  const { mark, paper, recipients, title } = recordOf(value);
  return {
    ...(typeof mark === "string" ? { mark } : {}),
    ...(typeof paper === "string" ? { paper } : {}),
    ...(typeof recipients === "string" ? { recipients } : {}),
    ...(typeof title === "string" ? { title } : {}),
  };
};

const lastOf = (value: unknown): LastPoster | null => {
  const last = recordOf(value);
  const kind = POSTER_KINDS.find((known) => known === last.kind);
  const part = kind && POSTER_PARTS[kind].find((known) => known === last.part);
  if (!(kind && part) || typeof last.id !== "string") {
    return null;
  }
  return {
    format: FORMATS.find((known) => known === last.format) ?? "poster",
    id: last.id,
    kind,
    part,
    plain: last.plain === true,
  };
};

const mapped = <T>(
  value: unknown,
  read: (entry: unknown) => T
): Record<string, T> =>
  Object.fromEntries(
    Object.entries(recordOf(value)).map(([key, entry]) => [key, read(entry)])
  );

/** What was stored, as far as it can still be read. */
export const parseKept = (raw: string | null | undefined): Kept => {
  const stored = storedRecord(raw);
  return {
    last: lastOf(stored.last),
    persons: mapped(stored.persons, personOf),
    posters: mapped(stored.posters, posterOf),
  };
};

/** `entries` with one of them changed; one that says nothing is dropped. */
const withEntry = <T extends object>(
  entries: Readonly<Record<string, T>>,
  key: string,
  value: T,
  says: boolean
): Record<string, T> => {
  const rest = Object.fromEntries(
    Object.entries(entries).filter(([known]) => known !== key)
  );
  return says ? { ...rest, [key]: value } : rest;
};

export const keptPerson = (kept: Kept, personId: string): KeptPerson =>
  kept.persons[personId] ?? KEPT_PERSON;

/** Whether anything is chosen for a person. */
export const personChosen = ({ left, reach }: KeptPerson): boolean =>
  leavesOut(left) || reach !== undefined;

export const withPerson = (
  kept: Kept,
  personId: string,
  person: KeptPerson
): Kept => ({
  ...kept,
  persons: withEntry(kept.persons, personId, person, personChosen(person)),
});

/** `kept` without anything chosen for a person. */
export const withoutPerson = (kept: Kept, personId: string): Kept =>
  withPerson(kept, personId, KEPT_PERSON);

export const keptPoster = (kept: Kept, poster: string): KeptPoster =>
  kept.posters[poster] ?? KEPT_POSTER;

/** `null` takes a choice back, one left out stays as it is. */
export const withPoster = (
  kept: Kept,
  poster: string,
  change: { [Key in keyof KeptPoster]?: string | null }
): Kept => {
  const next = posterOf({ ...keptPoster(kept, poster), ...change });
  return {
    ...kept,
    posters: withEntry(
      kept.posters,
      poster,
      next,
      Object.keys(next).length > 0
    ),
  };
};

/**
 * What is kept for the open project, and how it changes: saved at once. A
 * change still counts once the page that offered it is gone, since "undo"
 * outlives it, and the page then on screen hears of it.
 */
export const useKept = (): [Kept, (change: (before: Kept) => Kept) => void] => {
  const projectId = useApp((state) => state.project?.ref.id) ?? "";
  const storage = useMemo(
    () => createLocalStorage(projectKey("posters", projectId)),
    [projectId]
  );
  const [kept, setKept] = useState(() => parseKept(storage.get()));
  useEffect(
    () =>
      storage.subscribe((raw) => {
        // What this page changed itself it already has: the same objects
        // mean the poster is not laid out again.
        setKept((before) =>
          JSON.stringify(before) === raw ? before : parseKept(raw)
        );
      }),
    [storage]
  );
  const change = useCallback(
    (update: (before: Kept) => Kept): void => {
      setKept(update);
      storage.set(JSON.stringify(update(parseKept(storage.get()))));
    },
    [storage]
  );
  return [kept, change];
};
