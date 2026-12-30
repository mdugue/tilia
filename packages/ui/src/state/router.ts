import { createLocalStorage } from "@ui-sdk/core";
import {
  addTransitionType,
  createContext,
  createElement,
  startTransition,
  use,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";

import {
  drillKind,
  leaveDrill,
  morphKey,
  morphKind,
  spendDrill,
} from "./morph-sources";
import type { DrillKind, MorphPage } from "./morph-sources";
import { sessionValue, STORAGE_KEYS } from "./storage-keys";

export type Route =
  | { view: "overview" }
  | ({ view: "family"; mode?: Lens; id?: string; edit?: boolean } & TreeLook)
  | { view: "person"; id: string; edit?: boolean }
  | { view: "families"; id: string; edit?: boolean }
  | { view: "places"; id?: string; edit?: boolean; part?: "complete" }
  | { view: "sources"; id?: string; edit?: boolean }
  | { view: "media"; id?: string; edit?: boolean }
  | { view: "kinship"; id?: string; other?: string }
  | { view: "numbers" }
  | { view: "sanity"; part?: "duplicates" }
  | { view: "merge" }
  /** A page an app built on Urahn adds (`state/extension.ts`). */
  | { view: "extra"; page?: string }
  | { view: "settings" }
  | {
      view: "poster";
      id?: string;
      /** What the poster shows (`views/poster/layout.ts` checks the words). */
      kind?: string;
      part?: string;
      /** Stems: no one's ancestors stand out. */
      plain?: boolean;
      /** The kept design it was opened from (`poster_designs`). */
      design?: string;
      /** What is made: a poster (left out) or a card. */
      format?: string;
      /**
       * After designing: printing and saving the poster, or its name
       * register, a document of its own.
       */
      step?: PosterStep;
    };

/**
 * What a tree shows beyond its person, so Back, a reload and a shared link
 * show the same tree. The address comes first; left out, a value follows
 * the viewer's own setting.
 */
export interface TreeLook {
  /** Branches opened by hand, as branch keys (`up:<person id>`). */
  open?: readonly string[];
  siblings?: boolean;
  partners?: boolean;
  /** The circle of each person: dots on their card, threads between them. */
  circle?: boolean;
  /**
   * The whole family in the tree lens though a person is chosen, who is
   * marked in it. Without a person the tree is that of everybody anyway.
   */
  all?: boolean;
  /** The year every lens looks at; all times without one. */
  year?: number;
  /** What the rows of the list are; persons when left out. */
  group?: "families";
}

export type ViewName = Route["view"];

/**
 * The ways to look at the family (ADR 020). All of them show the same
 * persons, share the filter, the person in the centre and the year, and are
 * one section of the app.
 */
export const LENSES = [
  "list",
  "graph",
  "fan",
  "pedigree",
  "circle",
  "map",
  "time",
] as const;
export type Lens = (typeof LENSES)[number];

export const isLens = (value: unknown): value is Lens =>
  LENSES.some((mode) => mode === value);

/** The lenses whose picture can be edited, with its empty places. */
const EDITABLE: ReadonlySet<Lens> = new Set([
  "graph",
  "fan",
  "pedigree",
  "circle",
]);
export const isEditableLens = (lens: Lens): boolean => EDITABLE.has(lens);

/**
 * What the switch offers: four ways to see everybody. The tree has forms of
 * its own (`TREE_FORMS`), chosen beside it.
 */
export const MAIN_LENSES = ["list", "graph", "map", "time"] as const;

/** The entry of the switch a lens belongs to: every tree is "Baum". */
export const mainLensOf = (lens: Lens): (typeof MAIN_LENSES)[number] =>
  MAIN_LENSES.find((main) => main === lens) ?? "graph";

/**
 * The forms of the tree: the family tree, which is that of everybody (`all`)
 * or the one around a person (`graph`), and those that need a person.
 */
export const TREE_FORMS = [
  "all",
  "graph",
  "fan",
  "pedigree",
  "circle",
] as const;
export type TreeForm = (typeof TREE_FORMS)[number];
export const isTreeForm = (value: unknown): value is TreeForm =>
  TREE_FORMS.some((form) => form === value);

/** These are drawn around somebody and show nothing without a person. */
export const needsPerson = (lens: Lens): boolean =>
  isEditableLens(lens) && lens !== "graph";

/** What is on the page: a lens, or the tree of everybody. */
export type Picture = Lens | "all";

/** Whether it shows everybody. */
export const showsEverybody = (picture: Picture | null): boolean =>
  picture === "all" || picture === "map" || picture === "time";

const LENS_STORAGE = createLocalStorage(STORAGE_KEYS.lens);
const storedLens = LENS_STORAGE.get();
/** The lens somebody looked through last: "Familie" opens with it. */
let lastLens: Lens = isLens(storedLens) ? storedLens : "graph";
/** The form of the tree somebody saw last: "Baum" comes back with it. */
let lastForm: TreeForm = "graph";
export const lastTreeForm = (): TreeForm => lastForm;
/** Whether the ancestors were last seen as a fan: they come back as one. */
let lastAncestors: "fan" | "pedigree" = "pedigree";
export const lastAncestorsForm = (): "fan" | "pedigree" => lastAncestors;

const VIEWS: readonly ViewName[] = [
  "overview",
  "family",
  "person",
  "families",
  "places",
  "sources",
  "media",
  "kinship",
  "numbers",
  "sanity",
  "settings",
  "poster",
  "merge",
  "extra",
];

const DEFAULT_ROUTE: Route = { view: "overview" };

/** The registers whose records have a page and an edit page of their own. */
export const RECORD_SECTIONS = [
  "families",
  "places",
  "sources",
  "media",
] as const;
export type RecordSectionName = (typeof RECORD_SECTIONS)[number];
/** A register that can be paged through from a record's page. */
export type ListSection = "persons" | RecordSectionName;

const isRecordSection = (
  value: string | undefined
): value is RecordSectionName =>
  RECORD_SECTIONS.some((section) => section === value);

const isView = (value: string | undefined): value is ViewName =>
  VIEWS.some((view) => view === value);

/** The last part of an edit page's address. */
const EDIT = "edit";
/** The other half of "Prüfung": `#/sanity/duplicates`. */
const DUPLICATES = "duplicates";
/** The places that lack something, with what is known: `#/places/complete`. */
const COMPLETE = "complete";
/** The steps after designing a poster, the last part of their address. */
export const POSTER_STEPS = ["print", "register"] as const;
export type PosterStep = (typeof POSTER_STEPS)[number];

/** The switches of a tree's look, in the order its address names them. */
const SWITCHES = ["siblings", "partners", "circle", "all"] as const;

/** A year as an address names it. */
const YEAR_PATTERN = /^\d{1,4}$/u;

/** `?open=up:<id>,down:<id>&siblings=1&partners=0&circle=1&year=1850` */
const treeLook = (query: string | undefined): TreeLook => {
  const params = new URLSearchParams(query ?? "");
  const open = (params.get("open") ?? "").split(",").filter(Boolean);
  const look: TreeLook = {};
  if (open.length > 0) {
    look.open = open;
  }
  for (const name of SWITCHES) {
    const value = params.get(name);
    if (value !== null) {
      look[name] = value === "1";
    }
  }
  const year = params.get("year") ?? "";
  if (YEAR_PATTERN.test(year)) {
    look.year = Number(year);
  }
  if (params.get("group") === "families") {
    look.group = "families";
  }
  return look;
};

const formatLook = (look: TreeLook): string => {
  const params: string[] = [];
  if (look.open && look.open.length > 0) {
    params.push(
      `open=${look.open.map((key) => encodeURIComponent(key)).join(",")}`
    );
  }
  for (const name of SWITCHES) {
    const value = look[name];
    if (value !== undefined) {
      params.push(`${name}=${value ? "1" : "0"}`);
    }
  }
  if (look.year !== undefined) {
    params.push(`year=${look.year}`);
  }
  if (look.group) {
    params.push(`group=${look.group}`);
  }
  return params.length > 0 ? `?${params.join("&")}` : "";
};

/**
 * `#/family` (the lens used last), `#/family/fan/<id>`,
 * `#/family/graph/<id>?open=…`. Without a person a lens shows everybody:
 * `#/family/graph`. A list has none in its address, it only marks whoever is
 * chosen. `#/family/graph/<id>/edit`
 * is the same tree with its empty places, like the edit page of a record.
 */
const familyRoute = (
  lens: string | undefined,
  id: string | undefined,
  query?: string,
  edit = false
): Route => {
  const route: Route = { view: "family", ...treeLook(query) };
  if (isLens(lens)) {
    route.mode = lens;
  } else if (id) {
    route.mode = "graph";
  }
  if (id && route.mode && route.mode !== "list") {
    route.id = id;
    // The map and the time only show: a place or a date is changed at its event.
    if (edit && isEditableLens(route.mode)) {
      route.edit = true;
    }
  }
  return route;
};

/** The register a section's records are listed in. */
export const registerRoute = (section: ListSection): Route => {
  if (section === "persons") {
    return { mode: "list", view: "family" };
  }
  return section === "families"
    ? { group: "families", mode: "list", view: "family" }
    : { view: section };
};

type PosterRoute = Extract<Route, { view: "poster" }>;

/** `#/poster/<id>[/print|/register]?design=…&format=…&kind=…&part=…`. */
const posterRoute = (
  id: string | undefined,
  other: string | undefined,
  query: string | undefined
): PosterRoute => {
  const params = new URLSearchParams(query ?? "");
  const design = params.get("design");
  const format = params.get("format");
  return {
    ...(design ? { design } : {}),
    ...(format ? { format } : {}),
    id: id || undefined,
    kind: params.get("kind") ?? undefined,
    part: params.get("part") ?? undefined,
    ...(params.get("highlight") === "none" ? { plain: true } : {}),
    step: POSTER_STEPS.find((step) => step === other),
    view: "poster",
  };
};

const formatPoster = (route: PosterRoute): string => {
  const parts = ["poster"];
  if (route.id) {
    parts.push(encodeURIComponent(route.id));
    if (route.step) {
      parts.push(route.step);
    }
  }
  const params = new URLSearchParams();
  if (route.design) {
    params.set("design", route.design);
  }
  // A poster is what an address without a format means.
  if (route.format && route.format !== "poster") {
    params.set("format", route.format);
  }
  if (route.kind) {
    params.set("kind", route.kind);
  }
  if (route.part) {
    params.set("part", route.part);
  }
  if (route.plain) {
    params.set("highlight", "none");
  }
  const look = params.toString();
  return addressOf(`${parts.join("/")}${look ? `?${look}` : ""}`);
};

/*
 * Whose pages an address means comes first in it: `#/@<project>/person/<id>`
 * (D-154). A link, a bookmark and a new tab then lead to the same tree, and
 * not to the one that happens to be open. It stands behind the `#`, so no
 * server ever sees it. An address without it (typed by hand, or from before
 * the rule) means the open tree and is written out as soon as it is shown.
 */
const TREE_MARK = "@";
const TREE_PART = /^#?\/?@(?<id>[^/?]*)\/?/u;

/** The project whose pages the app shows, as its addresses name it. */
let openTree: string | null = null;

/**
 * Addresses made from now on name this project; `null` names none. Said in
 * the same step as the project is put into the app: an address made between
 * the two would lead to the wrong one, and a page may keep it.
 */
export const nameTree = (id: string | null): void => {
  openTree = id;
};

/** A part of an address as it was meant; one that was cut off, as it stands. */
const decoded = (part: string): string => {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
};

/** The project an address names, if it names one. */
export const treeOf = (hash: string): string | null => {
  const id = TREE_PART.exec(hash)?.groups?.id;
  return id ? decoded(id) : null;
};

const addressOf = (path: string): string =>
  openTree === null
    ? `#/${path}`
    : `#/${TREE_MARK}${encodeURIComponent(openTree)}/${path}`;

/** The page of a view that is named by a word instead of a record's id. */
const partRoute = (view: ViewName, name: string | undefined): Route | null => {
  if (view === "sanity") {
    return name === DUPLICATES ? { part: DUPLICATES, view } : { view };
  }
  if (view === "extra") {
    return { page: name || undefined, view };
  }
  return view === "places" && name === COMPLETE
    ? { part: COMPLETE, view }
    : null;
};

/** The word `partRoute` reads, for the address of such a page. */
const partOf = (route: Route): string | undefined => {
  if (route.view === "extra") {
    return route.page;
  }
  return route.view === "sanity" || route.view === "places"
    ? route.part
    : undefined;
};

/** `#/person/<id>`, `#/kinship/<a>/<b>`, `#/persons`, in any project. */
export const parseRoute = (hash: string): Route => {
  const [path = "", query] = hash
    .replace(TREE_PART, "")
    .replace(/^#?\/?/u, "")
    .split("?");
  const [view, id, other, last] = path.split("/").map(decoded);
  // "tree" and "persons" are in the bookmarks of those who had them.
  if (view === "family" || view === "tree") {
    return isLens(id)
      ? familyRoute(id, other, query, last === EDIT)
      : familyRoute(undefined, id, query, other === EDIT);
  }
  if (view === "persons") {
    return registerRoute("persons");
  }
  if (!isView(view)) {
    return DEFAULT_ROUTE;
  }
  if (view === "kinship") {
    return { id: id || undefined, other: other || undefined, view };
  }
  const part = partRoute(view, id);
  if (part) {
    return part;
  }
  if (view === "poster") {
    return posterRoute(id, other, query);
  }
  if (view === "person" || isRecordSection(view)) {
    if (!id) {
      return registerRoute(view === "person" ? "persons" : view);
    }
    return other === EDIT ? { edit: true, id, view } : { id, view };
  }
  return { view };
};

/** The edit page of a record, e.g. `#/places/<id>/edit`. */
export const isEditRoute = (route: Route): boolean =>
  "edit" in route && route.edit === true;

/** The page of one record, or its edit page. */
export const recordRoute = (
  section: ListSection,
  id: string,
  edit = false
): Route => {
  const view = section === "persons" ? "person" : section;
  return edit ? { edit: true, id, view } : { id, view };
};

export const formatRoute = (route: Route): string => {
  if (route.view === "poster") {
    return formatPoster(route);
  }
  const parts: string[] = [route.view];
  const named = partOf(route);
  if (route.view === "family") {
    const lens = route.mode ?? (route.id ? "graph" : null);
    if (lens) {
      parts.push(lens);
    }
    if (route.id && lens !== "list") {
      parts.push(route.id);
    }
  } else if (named) {
    parts.push(named);
  } else if ("id" in route && route.id) {
    parts.push(route.id);
    if ("other" in route && route.other) {
      parts.push(route.other);
    }
  }
  // An edit address names what is edited: `…/<id>/edit`.
  if ("id" in route && route.id && isEditRoute(route)) {
    parts.push(EDIT);
  }
  const path = addressOf(
    parts.map((part) => encodeURIComponent(part)).join("/")
  );
  return route.view === "family" ? `${path}${formatLook(route)}` : path;
};

/*
 * Back / forward. The browser keeps the history; we only number the entries
 * (in `history.state`) to know whether there is somewhere to go, so the
 * buttons can be disabled like in Finder or Safari.
 */
const INDEX_KEY = "urahnIndex";

const indexOfState = (state: unknown): number | null => {
  if (typeof state !== "object" || state === null || !(INDEX_KEY in state)) {
    return null;
  }
  const value = state[INDEX_KEY];
  return typeof value === "number" ? value : null;
};

const historyTop = sessionValue("historyTop");

let position = indexOfState(globalThis.history?.state) ?? 0;
/** The history position of the page React currently shows. */
let shownPosition = position;
let top = Math.max(position, Number(historyTop.get()) || 0);
const historyListeners = new Set<() => void>();
/** The hash of each history entry seen in this session, by position. */
const hashAt = new Map<number, string>([
  [position, globalThis.location?.hash ?? ""],
]);

/** Which entry stands at a position: a new one there is another one. */
let entries = 0;
const entryAt = new Map<number, number>();

/**
 * How a page is left: on to a place, by a step through the history, or
 * away from the project altogether (another project, a closing window).
 */
export type Leaving = "onward" | "history" | "away";

/**
 * A page that is edited is asked before the app leaves it, with the place
 * that is next where it is known. The guard resolves to true when leaving
 * is fine, to false when the page stays, and to a place when the way on
 * leads there instead (the edit state of what was asked for).
 */
type NavigationGuard = (
  to: Route | null,
  how: Leaving
) => Promise<boolean | Route>;
let navigationGuard: NavigationGuard | null = null;

/** Installs the guard; returns the function that removes it again. */
export const guardNavigation = (guard: NavigationGuard): (() => void) => {
  navigationGuard = guard;
  return () => {
    if (navigationGuard === guard) {
      navigationGuard = null;
    }
  };
};

/**
 * The history position a step of the app's own is on its way to:
 * `trackHistory` knows it by that and asks nobody about it. It holds for
 * the next step through the history only (`noteStep`), whether or not
 * that one changes the address.
 */
let expected: number | null = null;
/** Whether the step that has just arrived was the app's own. */
let ownStep = false;
/**
 * While a step the browser took on its own is being taken back: called
 * once the app is back where it was. It goes on showing that place
 * meanwhile.
 */
let onHeld: (() => void) | null = null;

const stepThrough = (delta: number): void => {
  expected = position + delta;
  globalThis.history.go(delta);
};

/**
 * Every step through the history, before the address is seen to change
 * (and also when it does not change: two entries of one address).
 */
const noteStep = (event: PopStateEvent): void => {
  const known = indexOfState(event.state);
  ownStep = known !== null && known === expected;
  expected = null;
};

/**
 * The browser's own Back and Forward (its buttons, a swipe, a mouse key)
 * have changed the address before anybody was asked. The step is taken
 * back at once, the app goes on showing where it was, and the page is
 * asked as for the app's own Back; with its yes the step is taken again,
 * once the step back has arrived (a browser drops a second step that is
 * asked for while the first is on its way).
 */
const holdStep = (guard: NavigationGuard, delta: number): void => {
  const target = parseRoute(globalThis.location.hash);
  let arrived = false;
  let agreed = false;
  const again = (): void => {
    if (arrived && agreed) {
      stepThrough(delta);
    }
  };
  onHeld = () => {
    arrived = true;
    again();
  };
  expected = position;
  globalThis.history.go(-delta);
  const ask = async (): Promise<void> => {
    agreed = (await guard(target, "history")) === true;
    again();
  };
  void ask();
};

/**
 * Opens the project an address names, without changing the address. False
 * where it is not there or the page that is edited stays.
 */
type TreeOpener = (id: string) => Promise<boolean>;
let treeOpener: TreeOpener | null = null;

export const openTreesWith = (opener: TreeOpener): void => {
  treeOpener = opener;
};

/**
 * What the app goes on showing while the project of a new address opens:
 * the page it came from. `null` while address and page agree.
 */
let shownMeanwhile: string | null = null;

const writeEntry = (hash: string): void => {
  globalThis.history.replaceState({ [INDEX_KEY]: position }, "", hash);
  hashAt.set(position, hash);
};

/** Shows what the address says by now. */
const showAddress = (): void => {
  shownMeanwhile = null;
  globalThis.dispatchEvent(new HashChangeEvent("hashchange"));
};

/**
 * Goes where the address leads when that is another project. The address
 * may change again while one opens; one that leads nowhere is written over
 * with the page that is shown.
 */
const followAddress = async (opener: TreeOpener): Promise<void> => {
  const tree = treeOf(globalThis.location.hash);
  if (tree === null || tree === openTree) {
    showAddress();
    return;
  }
  const opened = await opener(tree);
  if (shownMeanwhile === null) {
    return;
  }
  if (opened) {
    // The address has changed once more in the meantime.
    await followAddress(opener);
    return;
  }
  // Written out: the address before may have named no project, or no page.
  writeEntry(formatRoute(parseRoute(shownMeanwhile)));
  showAddress();
};

/**
 * The app shows another project (`nameTree`) from now on, at a page of its
 * own:
 * - `stay`: the one the address names already;
 * - `next`: its overview, and Back leads to the project before;
 * - `instead`: its overview, in place of a page that is gone.
 */
export const enterTree = (arrival: "stay" | "next" | "instead"): void => {
  if (arrival !== "stay") {
    shownMeanwhile = null;
    applyNavigation({ view: "overview" }, arrival === "instead");
    return;
  }
  if (shownMeanwhile === null) {
    // The start: the page is there, its address may not name the project.
    writeEntry(formatRoute(parseRoute(globalThis.location.hash)));
  } else if (treeOf(globalThis.location.hash) === openTree) {
    showAddress();
  }
};

const trackHistory = (event: Event): void => {
  const known = indexOfState(globalThis.history.state);
  const own = ownStep;
  ownStep = false;
  if (onHeld && own) {
    // Back where the app is: nothing has changed for it.
    onHeld();
    onHeld = null;
    event.stopImmediatePropagation();
    return;
  }
  if (navigationGuard && known !== null && known !== position && !own) {
    // Nobody else hears of a step that is not taken yet.
    event.stopImmediatePropagation();
    holdStep(navigationGuard, known - position);
    return;
  }
  const before = hashAt.get(position) ?? "";
  if (known === null) {
    // A new entry (link click or `navigate`): everything ahead is gone.
    position += 1;
    entries += 1;
    entryAt.set(position, entries);
    top = position;
    writeEntry(
      treeOf(globalThis.location.hash) === null
        ? formatRoute(parseRoute(globalThis.location.hash))
        : globalThis.location.hash
    );
  } else {
    position = known;
    top = Math.max(top, position);
  }
  hashAt.set(position, globalThis.location.hash);
  historyTop.set(String(top));
  for (const listener of historyListeners) {
    listener();
  }
  if (shownMeanwhile !== null) {
    // `followAddress` is on its way and looks at the address again.
    event.stopImmediatePropagation();
    return;
  }
  const tree = treeOf(globalThis.location.hash);
  if (tree !== null && tree !== openTree && treeOpener) {
    // Nobody shows a page of a project that is not open yet.
    event.stopImmediatePropagation();
    shownMeanwhile = before;
    void followAddress(treeOpener);
  }
};

if (typeof globalThis.addEventListener === "function" && globalThis.history) {
  if (indexOfState(globalThis.history.state) === null) {
    // The entry the app started on is numbered too: a step back to it is
    // a step back, not a new entry.
    globalThis.history.replaceState({ [INDEX_KEY]: position }, "");
  }
  globalThis.addEventListener("popstate", noteStep);
  globalThis.addEventListener("hashchange", trackHistory);
}

/**
 * Which entry of the session's history is shown. A page opened anew is a
 * new one, also where it takes the position of one that was gone back from.
 */
export const historyEntry = (): string =>
  `${position}.${entryAt.get(position) ?? 0}`;

export interface HistoryPosition {
  canGoBack: boolean;
  canGoForward: boolean;
}

const positionKey = (): string => `${position}/${top}`;

/** Whether the back and forward buttons have somewhere to go. */
export const useHistoryPosition = (): HistoryPosition => {
  useSyncExternalStore(
    (onChange) => {
      historyListeners.add(onChange);
      return () => {
        historyListeners.delete(onChange);
      };
    },
    positionKey,
    () => "0/0"
  );
  return { canGoBack: position > 0, canGoForward: position < top };
};

/** The place a step through the history leads to, where it was seen. */
const placeAt = (at: number): Route | null => {
  const hash = hashAt.get(at);
  return hash === undefined ? null : parseRoute(hash);
};

const stepWhenAllowed = (delta: 1 | -1): void => {
  whenAllowed(
    () => {
      stepThrough(delta);
    },
    false,
    placeAt(position + delta),
    "history"
  );
};

export const goBack = (): void => {
  if (position > 0) {
    stepWhenAllowed(-1);
  }
};

/**
 * One step back for a page that has let go of its work already and is not
 * asked again. `false` where the app has nothing to go back to.
 */
export const leaveBack = (): boolean => {
  if (position === 0) {
    return false;
  }
  stepThrough(-1);
  return true;
};

export const goForward = (): void => {
  if (position < top) {
    stepWhenAllowed(1);
  }
};

/** The lens an address looks through; `null` away from the family. */
export const lensOf = (route: Route): Lens | null =>
  route.view === "family"
    ? (route.mode ?? (route.id ? "graph" : lastLens))
    : null;

/**
 * The picture a lens shows: the tree of everybody is another one than the
 * tree around a person, though both are the tree lens.
 */
export const pictureOf = (route: Route): Picture | null =>
  route.view === "family" &&
  lensOf(route) === "graph" &&
  (route.all || !route.id)
    ? "all"
    : lensOf(route);

/** Whether the rows of the list are families, not persons. */
export const isByFamilies = (route: Route): boolean =>
  route.view === "family" && route.group === "families";

export type Pane = Exclude<Picture, TreeForm> | "families" | "tree";

/**
 * Which page a picture is. All trees share one, so that everybody can glide
 * between them; the list by persons and by families are two.
 */
export const paneOf = (route: Route): Pane | null => {
  const picture = pictureOf(route);
  if (picture === "list" && isByFamilies(route)) {
    return "families";
  }
  return isTreeForm(picture) ? "tree" : picture;
};

/** Whether the chosen person has a box there that their profile opens from. */
export const hasRootBox = (picture: Picture | null): boolean =>
  picture === "graph" || picture === "pedigree";

/**
 * What a picture goes on showing when another person is put in its middle:
 * everybody or those around them, and the year it stands at.
 */
export const lastingLook = (route: Route): TreeLook =>
  route.view === "family"
    ? { all: pictureOf(route) === "all" || undefined, year: route.year }
    : {};

/** A record below a register; the tree and kinship take an id but have none. */
export const isRecordPage = (
  route: Route
): route is Extract<Route, { view: "person" | RecordSectionName }> & {
  id: string;
} =>
  "id" in route &&
  Boolean(route.id) &&
  (route.view === "person" || isRecordSection(route.view));

/**
 * The same place in its edit state, where it has one: the page of a record
 * or the tree of a person. `null` for every other place and for one that
 * is edited already. Editing goes along to such a place (D-130).
 */
export const editStateOf = (route: Route): Route | null => {
  if (isEditRoute(route)) {
    return null;
  }
  if (isRecordPage(route)) {
    return route.id === "new" ? null : { ...route, edit: true };
  }
  return route.view === "family" &&
    route.id &&
    isEditableLens(route.mode ?? "graph")
    ? { ...route, all: undefined, edit: true }
    : null;
};

/** The page one level up in the hierarchy, or `null` at a section's top. */
export const parentRoute = (route: Route): Route | null => {
  if (route.view === "family") {
    // Above the tree with its empty places is the tree itself.
    return route.edit ? { ...route, edit: undefined } : null;
  }
  if (!isRecordPage(route)) {
    return null;
  }
  // A person that does not exist yet has no page to go back up to.
  return route.edit && route.id !== "new"
    ? { id: route.id, view: route.view }
    : registerRoute(recordSectionOf(route));
};

/** "Up": to the parent page (Finder's Cmd+↑), not back in time. */
export const goUp = (): void => {
  const parent = parentRoute(getRoute());
  if (parent) {
    navigate(parent);
  }
};

const subscribe = (onChange: () => void): (() => void) => {
  globalThis.addEventListener("hashchange", onChange);
  return () => {
    globalThis.removeEventListener("hashchange", onChange);
  };
};

const getHash = (): string =>
  shownMeanwhile ??
  (onHeld ? hashAt.get(position) : undefined) ??
  globalThis.location?.hash ??
  "";

/**
 * Asks the page that is edited, if any, whether the project or the window
 * may go: it stores what it holds first. True at once without such a page.
 */
export const canLeavePage = async (): Promise<boolean> =>
  navigationGuard ? (await navigationGuard(null, "away")) === true : true;

/**
 * Runs `leave` once the current page agrees to be left, for `to` where
 * the place that is next is known. Where the page names another place,
 * that one takes the page's entry in the history (`leaveTo`).
 */
const whenAllowed = (
  leave: () => void,
  force: boolean,
  to: Route | null,
  how: Leaving = "onward"
): void => {
  if (force || !navigationGuard) {
    leave();
    return;
  }
  const ask = async (guard: NavigationGuard): Promise<void> => {
    const answer = await guard(to, how);
    if (answer === true) {
      leave();
    } else if (answer !== false) {
      leaveTo(answer, { force: true });
    }
  };
  void ask(navigationGuard);
};

/** Whether a place is the tree's edit mode, whoever it shows and how. */
export const isTreeEdit = (route: Route): boolean =>
  route.view === "family" && route.edit === true;

/**
 * The tree's edit mode is one step in the history, whoever it shows by
 * now: moving on inside it replaces the entry. Back then leaves the mode,
 * and Save or Cancel never leave an edit entry behind (`leaveTo`).
 */
export const staysInTreeEdit = (from: Route, to: Route): boolean =>
  isTreeEdit(from) && isTreeEdit(to);

export const navigate = (
  route: Route,
  options: { replace?: boolean; force?: boolean } = {}
): void => {
  whenAllowed(
    () => {
      const replace =
        options.replace === true || staysInTreeEdit(getRoute(), route);
      applyNavigation(route, replace);
    },
    options.force === true,
    route
  );
};

/**
 * Gives the page `from` a fuller or another address, without being asked
 * to. Nothing happens where the address has gone on already: a page is
 * still drawn for a moment after that, also with another project's data,
 * and would write over the place that is next.
 */
export const readdress = (from: Route, to: Route): void => {
  if (shownMeanwhile === null && getRoute() === from) {
    navigate(to, { replace: true });
  }
};

/**
 * Leaves a page that should not be returned to with Back, such as an edit
 * page after Save: one step back when the entry below is the target, so
 * the history does not end up with the same page twice in a row (moving
 * between two such entries changes nothing on screen). Otherwise the
 * current entry is replaced.
 */
export const leaveTo = (
  route: Route,
  options: { force?: boolean } = {}
): void => {
  whenAllowed(
    () => {
      if (position > 0 && hashAt.get(position - 1) === formatRoute(route)) {
        stepThrough(-1);
      } else {
        applyNavigation(route, true);
      }
    },
    options.force === true,
    route
  );
};

const applyNavigation = (route: Route, replace: boolean): void => {
  const hash = formatRoute(route);
  if (hash === getHash()) {
    return;
  }
  if (replace) {
    writeEntry(hash);
    globalThis.dispatchEvent(new HashChangeEvent("hashchange"));
  } else {
    globalThis.location.hash = hash;
  }
};

let cachedHash = "";
let cachedRoute: Route = DEFAULT_ROUTE;

/** The sidebar section a route belongs to. */
export type Section = Exclude<ViewName, "person" | "families">;

/** Persons and families are pages of "Familie", as its lenses are. */
export const sectionOf = (route: Route): Section =>
  route.view === "person" || route.view === "families" ? "family" : route.view;

/** The kind of record a record's page shows. */
export const recordSectionOf = (route: {
  view: "person" | RecordSectionName;
}): ListSection => (route.view === "person" ? "persons" : route.view);

/** Where a page belongs to: its record's register, or its section. */
export const topOf = (route: Route): Route =>
  isRecordPage(route)
    ? registerRoute(recordSectionOf(route))
    : { view: sectionOf(route) };

/**
 * Every section keeps its own place: where the user last was inside
 * "Familie" is independent of what they look at in "Orte".
 */
const lastRouteBySection = new Map<Section, Route>();

const isTransient = (route: Route): boolean =>
  isEditRoute(route) || (route.view === "person" && route.id === "new");

const getRoute = (): Route => {
  const hash = getHash();
  if (hash !== cachedHash) {
    cachedHash = hash;
    cachedRoute = parseRoute(hash);
    if (!isTransient(cachedRoute)) {
      lastRouteBySection.set(sectionOf(cachedRoute), cachedRoute);
    }
    if (cachedRoute.view === "family" && cachedRoute.mode) {
      lastLens = cachedRoute.mode;
      LENS_STORAGE.set(lastLens);
      const picture = pictureOf(cachedRoute);
      // Without a person it is the whole family whatever was seen before.
      if (cachedRoute.id && isTreeForm(picture)) {
        lastForm = picture;
      }
      if (picture === "fan" || picture === "pedigree") {
        lastAncestors = picture;
      }
    }
  }
  return cachedRoute;
};

/**
 * Link target of a sidebar entry: back to where the user was in that
 * section, or to the section's top level when they are already in it.
 */
export const sectionHref = (section: Section, current: Route): string => {
  const remembered = lastRouteBySection.get(section);
  const target =
    sectionOf(current) === section || !remembered
      ? { view: section }
      : remembered;
  return formatRoute(target);
};

/** Forgets all remembered places, e.g. when another project is opened. */
export const resetSections = (): void => {
  lastRouteBySection.clear();
};

export const currentRoute = (): Route => getRoute();

/** How deep a page sits below its section: register, record, editor. */
const depthOf = (route: Route): number => {
  if (isEditRoute(route)) {
    return 2;
  }
  return isRecordPage(route) ? 1 : 0;
};

/**
 * What a route change means in space, as a view transition type: deeper,
 * back up, or sideways to another section. Same depth follows the history.
 */
export type NavigationKind = "nav-forward" | "nav-back" | "nav-lateral";

export const navigationKind = (
  from: Route,
  to: Route,
  wentBack = false,
  drill: DrillKind | null = null
): NavigationKind => {
  // A figure leads deeper into what it counts, and back up.
  if (drill) {
    return drill === "drill-open" ? "nav-forward" : "nav-back";
  }
  if (sectionOf(from) !== sectionOf(to)) {
    return "nav-lateral";
  }
  const delta = depthOf(to) - depthOf(from);
  if (delta === 0) {
    if (depthOf(to) === 0) {
      return "nav-lateral";
    }
    return wentBack ? "nav-back" : "nav-forward";
  }
  return delta > 0 ? "nav-forward" : "nav-back";
};

/** A route as the morph of a record sees it (`state/morph-sources.ts`). */
const morphPage = (route: Route): MorphPage => ({
  address: formatRoute(route),
  record:
    isRecordPage(route) && !route.edit
      ? morphKey(recordSectionOf(route), route.id)
      : null,
});

/**
 * Ends a page change that is still on its way. The next one would wait for
 * it otherwise, and somebody who presses Back at once would watch the page
 * arrive first.
 */
const settleTransition = (): void => {
  for (const animation of document.getAnimations()) {
    const { effect } = animation;
    if (
      effect instanceof KeyframeEffect &&
      effect.pseudoElement?.startsWith("::view-transition")
    ) {
      animation.finish();
    }
  }
};

/** Longer than any page takes to arrive (`record-arrive`, styles.css). */
const ARRIVAL_MS = 1000;
let arrived: ReturnType<typeof setTimeout> | undefined;

const RouteContext = createContext<Route>(DEFAULT_ROUTE);

/**
 * Holds the route as React state and changes it inside a transition, so a
 * page change can animate (`<ViewTransition>`) and a lazy view keeps the old
 * page on screen until it is ready.
 */
export const RouteProvider = ({ children }: { children: ReactNode }) => {
  const [route, setRoute] = useState(getRoute);
  useEffect(() => {
    let shown = getRoute();
    return subscribe(() => {
      const wentBack = position < shownPosition;
      // A page that only rewrites its own address is still arriving.
      const moved = position !== shownPosition;
      shownPosition = position;
      const previous = shown;
      shown = getRoute();
      const next = shown;
      if (moved) {
        settleTransition();
      }
      startTransition(() => {
        if (previous !== next) {
          const left = formatRoute(previous);
          const drill = drillKind(left, formatRoute(next));
          addTransitionType(navigationKind(previous, next, wentBack, drill));
          if (drill) {
            addTransitionType(drill);
          } else {
            leaveDrill(left);
          }
          if (drill === "drill-close") {
            spendDrill();
          }
          const morph = morphKind(morphPage(previous), morphPage(next));
          if (morph) {
            addTransitionType(morph);
          }
          // The blocks of a page that opens out of its place arrive in turn.
          // Only then: what the page shows later simply stands there.
          document.documentElement.dataset.morph = morph ?? "";
          clearTimeout(arrived);
          arrived = setTimeout(() => {
            document.documentElement.dataset.morph = "";
          }, ARRIVAL_MS);
        }
        setRoute(next);
      });
    });
  }, []);
  return createElement(RouteContext, { value: route }, children);
};

export const useRoute = (): Route => use(RouteContext);

/**
 * The same family through another lens: the person and the year stay, and
 * each lens keeps of the look what means something to it.
 */
export const throughLens = (
  route: Extract<Route, { view: "family" }>,
  lens: Picture,
  personId: string | null
): Route => {
  const { year } = route;
  if (lens === "list") {
    return { mode: lens, view: "family", year };
  }
  const id = route.id ?? personId ?? undefined;
  if (lens === "all") {
    // Without a person the tree is that of everybody already.
    const all = id ? true : undefined;
    return { all, id, mode: "graph", view: "family", year };
  }
  return isEditableLens(lens)
    ? {
        ...route,
        all: undefined,
        group: undefined,
        id,
        mode: lens,
      }
    : { id, mode: lens, view: "family", year };
};
