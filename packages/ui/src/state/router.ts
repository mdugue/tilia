import { useSyncExternalStore } from "react";

export type Route =
  | { view: "overview" }
  | { view: "graph"; id?: string }
  | { view: "fan"; id?: string }
  | { view: "persons" }
  | { view: "person"; id: string; edit?: boolean }
  | { view: "families"; id?: string }
  | { view: "places"; id?: string }
  | { view: "sources"; id?: string }
  | { view: "media"; id?: string }
  | { view: "tasks" }
  | { view: "kinship"; id?: string; other?: string }
  | { view: "sanity" }
  | { view: "settings" };

export type ViewName = Route["view"];

const VIEWS: readonly ViewName[] = [
  "overview",
  "graph",
  "fan",
  "persons",
  "person",
  "families",
  "places",
  "sources",
  "media",
  "tasks",
  "kinship",
  "sanity",
  "settings",
];

const DEFAULT_ROUTE: Route = { view: "overview" };

const isView = (value: string | undefined): value is ViewName =>
  VIEWS.some((view) => view === value);

/** `#/person/<id>`, `#/kinship/<a>/<b>`, `#/persons`. */
export const parseRoute = (hash: string): Route => {
  const [view, id, other] = hash
    .replace(/^#\/?/u, "")
    .split("/")
    .map((part) => decodeURIComponent(part));
  if (!isView(view)) {
    return DEFAULT_ROUTE;
  }
  if (view === "person") {
    if (!id) {
      return { view: "persons" };
    }
    return other === "edit" ? { edit: true, id, view } : { id, view };
  }
  if (view === "kinship") {
    return { id: id || undefined, other: other || undefined, view };
  }
  if (
    view === "graph" ||
    view === "fan" ||
    view === "families" ||
    view === "places" ||
    view === "sources" ||
    view === "media"
  ) {
    return { id: id || undefined, view };
  }
  return { view };
};

export const formatRoute = (route: Route): string => {
  const parts: string[] = [route.view];
  if ("id" in route && route.id) {
    parts.push(route.id);
    if ("other" in route && route.other) {
      parts.push(route.other);
    }
    if ("edit" in route && route.edit) {
      parts.push("edit");
    }
  }
  return `#/${parts.map((part) => encodeURIComponent(part)).join("/")}`;
};

/*
 * Back / forward. The browser keeps the history; we only number the entries
 * (in `history.state`) to know whether there is somewhere to go, so the
 * buttons can be disabled like in Finder or Safari.
 */
const INDEX_KEY = "tiliaIndex";
const TOP_KEY = "tilia.historyTop";

const indexOfState = (state: unknown): number | null => {
  if (typeof state !== "object" || state === null || !(INDEX_KEY in state)) {
    return null;
  }
  const value = state[INDEX_KEY];
  return typeof value === "number" ? value : null;
};

let position = indexOfState(globalThis.history?.state) ?? 0;
let top = Math.max(
  position,
  Number(globalThis.sessionStorage?.getItem(TOP_KEY) ?? 0) || 0
);
const historyListeners = new Set<() => void>();

const trackHistory = (): void => {
  const known = indexOfState(globalThis.history.state);
  if (known === null) {
    // A new entry (link click or `navigate`): everything ahead is gone.
    position += 1;
    top = position;
    globalThis.history.replaceState(
      { [INDEX_KEY]: position },
      "",
      globalThis.location.hash
    );
  } else {
    position = known;
    top = Math.max(top, position);
  }
  globalThis.sessionStorage?.setItem(TOP_KEY, String(top));
  for (const listener of historyListeners) {
    listener();
  }
};

if (typeof globalThis.addEventListener === "function" && globalThis.history) {
  globalThis.addEventListener("hashchange", trackHistory);
}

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

export const goBack = (): void => {
  if (position > 0) {
    whenAllowed(() => {
      globalThis.history.back();
    }, false);
  }
};

export const goForward = (): void => {
  if (position < top) {
    whenAllowed(() => {
      globalThis.history.forward();
    }, false);
  }
};

/** The page one level up in the hierarchy, or `null` at a section's top. */
export const parentRoute = (route: Route): Route | null => {
  if (route.view === "person") {
    return route.edit && route.id !== "new"
      ? { id: route.id, view: "person" }
      : { view: "persons" };
  }
  const hasRecord = "id" in route && Boolean(route.id);
  const isTreeView = route.view === "graph" || route.view === "fan";
  return hasRecord && !isTreeView && route.view !== "kinship"
    ? { view: route.view }
    : null;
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

const getHash = (): string => globalThis.location?.hash ?? "";

/**
 * A page with unsaved work (the person editor) can ask before the app
 * navigates away. The guard resolves to true when leaving is fine.
 */
type NavigationGuard = () => Promise<boolean>;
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

/** Runs `leave` once the current page agrees to be left. */
const whenAllowed = (leave: () => void, force: boolean): void => {
  if (force || !navigationGuard) {
    leave();
    return;
  }
  const ask = async (guard: NavigationGuard): Promise<void> => {
    if (await guard()) {
      leave();
    }
  };
  void ask(navigationGuard);
};

export const navigate = (
  route: Route,
  options: { replace?: boolean; force?: boolean } = {}
): void => {
  whenAllowed(() => {
    applyNavigation(route, options.replace === true);
  }, options.force === true);
};

const applyNavigation = (route: Route, replace: boolean): void => {
  const options = { replace };
  const hash = formatRoute(route);
  if (hash === getHash()) {
    return;
  }
  if (options.replace) {
    globalThis.history.replaceState({ [INDEX_KEY]: position }, "", hash);
    globalThis.dispatchEvent(new HashChangeEvent("hashchange"));
  } else {
    globalThis.location.hash = hash;
  }
};

let cachedHash = "";
let cachedRoute: Route = DEFAULT_ROUTE;

/** The sidebar section a route belongs to (a person page is "persons"). */
export type Section = Exclude<ViewName, "person">;

export const sectionOf = (route: Route): Section =>
  route.view === "person" ? "persons" : route.view;

/**
 * Every section keeps its own place: where the user last was inside
 * "Personen" is independent of what they look at in "Stammbaum".
 */
const lastRouteBySection = new Map<Section, Route>();

const isTransient = (route: Route): boolean =>
  route.view === "person" && (route.edit === true || route.id === "new");

const getRoute = (): Route => {
  const hash = getHash();
  if (hash !== cachedHash) {
    cachedHash = hash;
    cachedRoute = parseRoute(hash);
    if (!isTransient(cachedRoute)) {
      lastRouteBySection.set(sectionOf(cachedRoute), cachedRoute);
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

export const useRoute = (): Route =>
  useSyncExternalStore(subscribe, getRoute, () => DEFAULT_ROUTE);

export const currentRoute = (): Route => getRoute();
