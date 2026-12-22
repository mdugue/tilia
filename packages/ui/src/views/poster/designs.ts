import { createLocalStorage } from "@ui-sdk/core";
import { posterDesigns } from "@urahn/core";
import type { PosterDesign, TreeSnapshot } from "@urahn/core";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useTranslation } from "../../i18n";
import { reportError } from "../../lib/error-reports";
import { useLabels } from "../../lib/labels";
import { run } from "../../lib/run";
import { recordOf, storedRecord } from "../../lib/stored";
import {
  designPreviews,
  mutateDesigns,
  projectName,
  useApp,
  useSnapshot,
} from "../../state/app";
import { sameState } from "../../state/draft-steps";
import { currentRoute, navigate, useRoute } from "../../state/router";
import type { Route } from "../../state/router";
import { projectKey } from "../../state/storage-keys";
import { pictureUrlOf } from "./export";
import type { PosterDrawing } from "./export";
import {
  addressOf,
  keptPerson,
  keptPoster,
  lastOf,
  personOf,
  posterKey,
  posterOf,
  usePostersSlot,
  useProjectId,
  withPerson,
  withPoster,
} from "./kept";
import type { Kept, KeptPerson, KeptPoster, LastPoster } from "./kept";
import type { PosterKind, PosterPart } from "./layout";
import { lookFrom, lookSlot, posterShownOf } from "./look";
import type { Format, PosterLook } from "./look";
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

/** What the address says of a poster. */
type Shown = Omit<Design, "look" | "person" | "poster">;

/** A stored design, as far as this version can read it. */
export const designOf = ({
  kind,
  part,
  personId,
  settings,
}: {
  kind: string;
  part: string;
  personId: string;
  settings: Record<string, unknown>;
}): Design => {
  const { format, plain } = settings;
  const { step: _step, ...shown } = posterShownOf({
    format: typeof format === "string" ? format : undefined,
    kind,
    part,
    plain: plain === true,
    view: "poster",
  });
  return {
    ...shown,
    look: lookFrom(recordOf(settings.look)),
    person: personOf(settings.person),
    personId,
    poster: posterOf(settings.poster),
  };
};

const rowOf = ({ kind, part, personId, ...settings }: Design) => ({
  kind,
  part,
  personId,
  settings,
});

const keyOf = ({ kind, part, personId }: Shown): string =>
  posterKey(kind, part, personId);

/** The choices for person and poster, as `Kept` holds them. */
const keptOf = (design: Design): Kept =>
  withPoster(
    withPerson(
      { last: null, persons: {}, posters: {} },
      design.personId,
      design.person
    ),
    keyOf(design),
    design.poster
  );

/**
 * The design on screen, from where its parts are kept. `begins` is the
 * reach the poster begins with where the size of the tree decides it: the
 * design holds on to it, so a tree that grows takes no one off.
 */
export const designFrom = (
  shown: Shown,
  look: PosterLook,
  kept: Kept,
  begins?: number | null
): Design => ({
  ...shown,
  look,
  person: {
    ...(begins === undefined ? {} : { reach: begins }),
    ...keptPerson(kept, shown.personId),
  },
  poster: keptPoster(kept, keyOf(shown)),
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

/**
 * A copy as it holds in the tree of now: made around somebody who has
 * since become one with the person of the design, it is around that one.
 */
export const followed = (
  copy: Copy,
  { personId }: Pick<PosterDesign, "personId">,
  persons: Pick<TreeSnapshot["persons"], "has">
): Copy => {
  const at = lastOf(copy.at);
  return at && !persons.has(at.id)
    ? recordOf(JSON.parse(JSON.stringify(copy).replaceAll(at.id, personId)))
    : copy;
};

/** One part of a design's copy; without a copy, as the design has it. */
const copySlot = (
  projectId: string,
  id: string,
  read: () => Copy,
  part: "kept" | "look",
  start: unknown
): Slot => ({
  get: () => JSON.stringify(read()[part] ?? start),
  set: (raw) => {
    const value: unknown = JSON.parse(raw);
    writeCopy(projectId, id, { ...read(), [part]: value });
  },
  subscribe: (listener) => copiesOf(projectId).subscribe(listener),
});

/** The poster a design shows, as its address says it. */
const posterOfDesign = (
  design: string,
  { format, kind, part, personId, plain }: Shown
): LastPoster => ({ design, format, id: personId, kind, part, plain });

/** Whom or what a poster is about: its own title, else what it shows of whom. */
export const useSubjectOf = (): ((
  part: PosterPart,
  personId: string,
  title?: string | null
) => string) => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  const project = useApp(projectName);
  return useCallback(
    (part, personId, title) =>
      title?.trim() ||
      (part === "everyone"
        ? project
        : t(`file.${part}`, { name: labels.person(personId) })),
    [t, labels, project]
  );
};

/** What a design is called: its name, else what it shows and of whom. */
export const useDesignName = (): ((
  design: Design,
  name?: string | null
) => string) => {
  const { t } = useTranslation("poster");
  const subjectOf = useSubjectOf();
  return useCallback(
    ({ format, kind, part, personId, poster }, name = null) =>
      name ??
      [
        format === "poster" ? null : t(`format.${format}`),
        t(`kind.${kind}`),
        subjectOf(part, personId, poster.title),
      ]
        .filter((piece) => piece !== null)
        .join(" – "),
    [t, subjectOf]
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

/** One change to the kept designs, with a failure reported. */
const change = async <T>(
  build: Parameters<typeof mutateDesigns<T>>[0]
): Promise<T | undefined> => await run(async () => await mutateDesigns(build));

/** How to stop waiting for a design to be undone, by the design. */
const waiting = new Map<string, () => void>();

const stopWaiting = (id: string): void => {
  waiting.get(id)?.();
  waiting.delete(id);
};

const projectOf = ({
  project,
}: ReturnType<typeof useApp.getState>): string | undefined => project?.ref.id;

/**
 * Runs `act` once when keeping the design `id` is undone, whichever way:
 * the button of the message, the keys or the history. Deleting it is not
 * undoing it (`remove` stops the wait).
 */
const whenUndone = (id: string, act: () => void): void => {
  const projectId = projectOf(useApp.getState());
  waiting.set(
    id,
    useApp.subscribe((state) => {
      const elsewhere = projectOf(state) !== projectId;
      if (elsewhere || !state.designs.has(id)) {
        stopWaiting(id);
        if (!elsewhere) {
          act();
        }
      }
    })
  );
};

/** The way from the poster on screen to the design kept from it. */
interface DesignMove {
  kept: Design;
  now: Design;
  opened: OpenDesign | null;
  /** The address of the poster on screen, as one of a design or of none. */
  routeOf: (design: string | undefined) => Route;
}

/** Every design of the project, the newest first, and what can be done with one. */
export const useDesigns = () => {
  const rows = useApp((state) => state.designs);
  const { persons } = useSnapshot();
  const projectId = useProjectId();
  const nameOf = useDesignName();
  const designs = useMemo(() => {
    const copies = readCopies(projectId);
    return [...rows.values()].toSorted(newestFirst).map((row): ListedDesign => {
      const design = designOf(row);
      const left = lastOf(followed(recordOf(copies[row.id]), row, persons).at);
      return {
        design,
        name: nameOf(design, row.name),
        open: left !== null,
        route: addressOf(left ?? posterOfDesign(row.id, design)),
        row,
      };
    });
  }, [rows, persons, projectId, nameOf]);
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
    /**
     * Goes from the design on screen, if one is open, to the one just
     * kept from it: `kept` is what was stored, `now` what the poster has
     * become since. The design left behind is as it was kept; undoing the
     * new one brings its changes back.
     */
    moveTo: (id: string, { kept, now, opened, routeOf }: DesignMove): void => {
      if (!sameState(kept, now)) {
        writeCopy(projectId, id, {
          at: posterOfDesign(id, now),
          kept: keptOf(now),
          look: now.look,
        });
      }
      navigate(routeOf(id), { replace: true });
      const before = opened && readCopies(projectId)[opened.id];
      opened?.leave(null);
      whenUndone(id, () => {
        if (opened && before && !readCopies(projectId)[opened.id]) {
          writeCopy(projectId, opened.id, recordOf(before));
        }
        const route = currentRoute();
        if (route.view === "poster" && route.design === id) {
          navigate(routeOf(opened?.id), { replace: true });
        }
      });
    },
    remove: async (id: string): Promise<boolean> => {
      stopWaiting(id);
      return (
        (await change((tx) => {
          tx.remove(posterDesigns, id);
          return true;
        })) ?? false
      );
    },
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

/** The small pictures of the kept designs; empty until they are read. */
export const usePreviews = (): ReadonlyMap<string, string | null> => {
  const designs = useApp((state) => state.designs);
  const [previews, setPreviews] = useState<ReadonlyMap<string, string | null>>(
    new Map()
  );
  useEffect(() => {
    let shown = true;
    void (async () => {
      const read = designs.size > 0 ? await run(designPreviews) : undefined;
      if (shown && read) {
        setPreviews(read);
      }
    })();
    return () => {
      shown = false;
    };
  }, [designs]);
  return previews;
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
  const row = useApp(({ designs }) => (id ? designs.get(id) : undefined));
  const free = usePostersSlot();
  const stored = useMemo(
    () => (row ? present(designOf(row), snapshot, rootId) : null),
    [row, snapshot, rootId]
  );
  const readCopy = useCallback(
    (): Copy =>
      row
        ? followed(
            recordOf(readCopies(projectId)[row.id]),
            row,
            snapshot.persons
          )
        : {},
    [projectId, row, snapshot]
  );
  const slots = useMemo(
    () =>
      row && stored
        ? {
            kept: copySlot(projectId, row.id, readCopy, "kept", keptOf(stored)),
            look: copySlot(projectId, row.id, readCopy, "look", stored.look),
          }
        : { kept: free, look: lookSlot },
    [free, projectId, readCopy, row, stored]
  );
  const opened = useMemo(
    (): OpenDesign | null =>
      row && stored
        ? {
            design: stored,
            id: row.id,
            leave: (now) => {
              writeCopy(
                projectId,
                row.id,
                now && {
                  ...readCopy(),
                  at: posterOfDesign(row.id, now),
                }
              );
            },
            name: nameOf(stored, row.name),
            route: addressOf(posterOfDesign(row.id, stored)),
          }
        : null,
    [row, stored, nameOf, projectId, readCopy]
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
