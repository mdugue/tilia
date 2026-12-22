import { createLocalStorage } from "@ui-sdk/core";
import { posterDesigns } from "@urahn/core";
import type { PosterDesign, TreeSnapshot } from "@urahn/core";
import { useCallback, useMemo } from "react";

import { useTranslation } from "../../i18n";
import { reportError } from "../../lib/error-reports";
import { useLabels } from "../../lib/labels";
import { change } from "../../lib/run";
import { isRecord, storedRecord } from "../../lib/stored";
import { projectName, useApp, useSnapshot } from "../../state/app";
import { useRoute } from "../../state/router";
import type { Route } from "../../state/router";
import { projectKey } from "../../state/storage-keys";
import { pictureUrlOf } from "./export";
import type { PosterDrawing } from "./export";
import {
  keptPerson,
  keptPoster,
  lastOf,
  personOf,
  posterOf,
  postersSlot,
  withPerson,
  withPoster,
} from "./kept";
import type { Kept, KeptPerson, KeptPoster, LastPoster } from "./kept";
import { POSTER_KINDS, POSTER_PARTS } from "./layout";
import type { PosterKind, PosterPart } from "./layout";
import { FORMATS, lookFrom, lookSlot } from "./look";
import type { Format, PosterLook } from "./look";
import { sameChoice } from "./slot";
import type { Slot } from "./slot";

/*
 * Designs kept on purpose (D-148). A design is stored in the project, so a
 * backup carries it, and never changes by itself: what is tried out on an
 * open one stays on this device as its copy until it is taken over.
 */

/** Everything that makes a poster what it is. */
export interface Design {
  format: Format;
  kind: PosterKind;
  part: PosterPart;
  personId: string;
  plain: boolean;
  look: PosterLook;
  /** Whom the person's posters leave out, and how far they reach. */
  person: KeptPerson;
  /** Title, paper, mark and dedications. */
  poster: KeptPoster;
}

const recordOf = (value: unknown): Record<string, unknown> =>
  isRecord(value) ? value : {};

/** A stored design, as far as this version can read it. */
export const designOf = ({
  kind: storedKind,
  part: storedPart,
  personId,
  settings,
}: Pick<PosterDesign, "kind" | "part" | "personId" | "settings">): Design => {
  const kind = POSTER_KINDS.find((known) => known === storedKind) ?? "tree";
  const parts = POSTER_PARTS[kind];
  const stored = recordOf(settings);
  return {
    format: FORMATS.find((known) => known === stored.format) ?? "poster",
    kind,
    look: lookFrom(recordOf(stored.look)),
    part:
      parts.find((known) => known === storedPart) ?? parts[0] ?? "ancestors",
    person: personOf(stored.person),
    personId,
    plain: stored.plain === true,
    poster: posterOf(stored.poster),
  };
};

const rowOf = ({ kind, part, personId, ...settings }: Design) => ({
  kind,
  part,
  personId,
  settings,
});

/** How a poster on a wall is looked at is no part of its design. */
const compared = ({ look: { wall: _wall, ...look }, ...design }: Design) => ({
  ...design,
  look,
});

/** Whether two designs make the same poster. */
export const sameDesign = (one: Design, other: Design): boolean =>
  sameChoice(compared(one), compared(other));

const posterKey = ({
  kind,
  part,
  personId,
}: Pick<Design, "kind" | "part" | "personId">): string =>
  `${kind}:${part}:${personId}`;

/** The choices for person and poster, as `Kept` holds them. */
const keptOf = (design: Design): Kept =>
  withPoster(
    withPerson(
      { last: null, persons: {}, posters: {} },
      design.personId,
      design.person
    ),
    posterKey(design),
    design.poster
  );

/** The design on screen, from where its parts are kept. */
export const designFrom = (
  shown: Omit<Design, "look" | "person" | "poster">,
  look: PosterLook,
  kept: Kept
): Design => ({
  ...shown,
  look,
  person: keptPerson(kept, shown.personId),
  poster: keptPoster(kept, posterKey(shown)),
});

/** A name no other design has: "Fächer", then "Fächer 2". */
export const freshName = (name: string, taken: ReadonlySet<string>): string => {
  let free = name;
  for (let count = 2; taken.has(free); count += 1) {
    free = `${name} ${count}`;
  }
  return free;
};

/** What is tried out on a design and not in it yet, by what holds it. */
interface Copy {
  at?: unknown;
  kept?: unknown;
  look?: unknown;
}

const copiesOf = (projectId: string) =>
  createLocalStorage(projectKey("designs", projectId));

const readCopies = (projectId: string): Record<string, unknown> =>
  storedRecord(copiesOf(projectId).get());

const writeCopy = (projectId: string, id: string, copy: Copy | null): void => {
  const { [id]: _before, ...others } = readCopies(projectId);
  const next = copy ? { ...others, [id]: copy } : others;
  const storage = copiesOf(projectId);
  if (Object.keys(next).length === 0) {
    storage.remove();
  } else {
    storage.set(JSON.stringify(next));
  }
};

const readCopy = (projectId: string, id: string): Copy =>
  recordOf(readCopies(projectId)[id]);

/** One part of a design's copy; without a copy, as the design has it. */
const copySlot = (
  projectId: string,
  id: string,
  part: "kept" | "look",
  start: unknown
): Slot => ({
  get: () => JSON.stringify(readCopy(projectId, id)[part] ?? start),
  set: (raw) => {
    const value: unknown = JSON.parse(raw);
    writeCopy(projectId, id, { ...readCopy(projectId, id), [part]: value });
  },
  subscribe: (listener) => copiesOf(projectId).subscribe(listener),
});

/** The design's address, or that of the changes someone left it with. */
const addressOf = (
  id: string,
  {
    format,
    kind,
    part,
    personId,
    plain,
  }: Omit<LastPoster, "id"> & {
    personId: string;
  }
): Route => ({
  design: id,
  ...(format === "poster" ? {} : { format }),
  id: personId,
  kind,
  part,
  plain,
  view: "poster",
});

/** The changes a design was left with, if any. */
const leftOpen = (projectId: string, id: string): LastPoster | null =>
  lastOf(readCopy(projectId, id).at);

const useProjectId = (): string =>
  useApp((state) => state.project?.ref.id) ?? "";

/** What a design is called: its name, else what it shows and of whom. */
export const useDesignName = (): ((
  design: Design,
  name?: string | null
) => string) => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  const project = useApp(projectName);
  return useCallback(
    ({ format, kind, part, personId, poster }, name = null) =>
      name ??
      [
        format === "poster" ? null : t(`format.${format}`),
        t(`kind.${kind}`),
        poster.title?.trim() ||
          (part === "everyone"
            ? project
            : t(`file.${part}`, { name: labels.person(personId) })),
      ]
        .filter((piece) => piece !== null)
        .join(" – "),
    [t, labels, project]
  );
};

/** A kept design as the start of Gestalten lists it. */
export interface ListedDesign {
  row: PosterDesign;
  design: Design;
  name: string;
  /** Where it opens, with the changes it was left with. */
  route: Route;
  /** It was left with changes that are not in it yet. */
  open: boolean;
}

const newestFirst = (one: PosterDesign, other: PosterDesign): number =>
  other.createdAt - one.createdAt || other.id.localeCompare(one.id);

/** Every design of the project, the newest first, and what can be done with one. */
export const useDesigns = () => {
  const { posterDesigns: rows } = useSnapshot();
  const projectId = useProjectId();
  const nameOf = useDesignName();
  const designs = useMemo(
    () =>
      [...rows.values()].toSorted(newestFirst).map((row): ListedDesign => {
        const design = designOf(row);
        const left = leftOpen(projectId, row.id);
        return {
          design,
          name: nameOf(design, row.name),
          open: left !== null,
          route: addressOf(
            row.id,
            left ? { ...left, personId: left.id } : design
          ),
          row,
        };
      }),
    [rows, projectId, nameOf]
  );
  const taken = useMemo(
    () => new Set(designs.map(({ name }) => name)),
    [designs]
  );
  return {
    /** Keeps a design as a new one; its id, or `undefined` when it failed. */
    add: async (
      design: Design,
      preview: string | null,
      named: string = nameOf(design)
    ): Promise<string | undefined> => {
      const name = freshName(named, taken);
      return await change((tx) =>
        tx.insert(posterDesigns, {
          ...rowOf(design),
          // Going by what it shows, it follows a person who is renamed.
          name: name === nameOf(design) ? null : name,
          preview,
        })
      );
    },
    designs,
    remove: async (id: string): Promise<boolean> =>
      (await change((tx) => {
        tx.remove(posterDesigns, id);
        return true;
      })) ?? false,
    rename: async (id: string, name: string): Promise<void> => {
      await change((tx) => {
        tx.update(posterDesigns, id, { name: name.trim() || null });
      });
    },
    /** Takes what is on screen over into a design. */
    update: async (
      id: string,
      design: Design,
      preview: string | null
    ): Promise<boolean> =>
      (await change((tx) => {
        tx.update(posterDesigns, id, { ...rowOf(design), preview });
        return true;
      })) ?? false,
  };
};

/** Whom a design is around, where that person is still in the tree. */
const present = (
  design: Design,
  snapshot: TreeSnapshot,
  rootId: string
): Design =>
  snapshot.persons.has(design.personId)
    ? design
    : { ...design, personId: rootId };

/** The kept design that is open. */
export interface OpenDesign {
  id: string;
  name: string;
  /** As it is kept. */
  design: Design;
  /** Its address, without the changes made to it. */
  route: Route;
  /** Notes that `now` differs from it, or `null` that nothing does. */
  leave: (now: Design | null) => void;
}

/**
 * Where the poster on screen keeps its choices: with the design it was
 * opened from, else with the project's other posters. So trying something
 * out on one design changes no other poster.
 */
export const useDesignPlace = (
  rootId: string
): { opened: OpenDesign | null; look: Slot; kept: Slot; free: Slot } => {
  const route = useRoute();
  const snapshot = useSnapshot();
  const projectId = useProjectId();
  const nameOf = useDesignName();
  const id = route.view === "poster" ? route.design : undefined;
  const row = id ? snapshot.posterDesigns.get(id) : undefined;
  const free = useMemo(() => postersSlot(projectId), [projectId]);
  const stored = useMemo(
    () => (row ? present(designOf(row), snapshot, rootId) : null),
    [row, snapshot, rootId]
  );
  const slots = useMemo(
    () =>
      row && stored
        ? {
            kept: copySlot(projectId, row.id, "kept", keptOf(stored)),
            look: copySlot(projectId, row.id, "look", stored.look),
          }
        : { kept: free, look: lookSlot },
    [free, projectId, row, stored]
  );
  const opened = useMemo(
    (): OpenDesign | null =>
      row && stored
        ? {
            design: stored,
            id: row.id,
            leave: (now) => {
              if (!now) {
                writeCopy(projectId, row.id, null);
                return;
              }
              const { format, kind, part, personId, plain } = now;
              writeCopy(projectId, row.id, {
                ...readCopy(projectId, row.id),
                at: { format, id: personId, kind, part, plain },
                look: now.look,
              });
            },
            name: nameOf(stored, row.name),
            route: addressOf(row.id, stored),
          }
        : null,
    [row, stored, nameOf, projectId]
  );
  return { ...slots, free, opened };
};

/** Longest side of the small picture of a design, in pixels: sharp on a card at twice the pixels. */
const PREVIEW_SIDE = 480;

/**
 * The small picture a design is found by. It is only a help: without one
 * (the browser could not draw it) the design is kept all the same.
 */
export const previewOf = async (
  drawing: PosterDrawing | null,
  sheet: { width: number; height: number },
  background: string
): Promise<string | null> => {
  if (!drawing) {
    return null;
  }
  try {
    return await pictureUrlOf(drawing, sheet, PREVIEW_SIDE, background);
  } catch (error) {
    reportError(error, "recovered");
    return null;
  }
};
