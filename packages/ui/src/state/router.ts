import { useSyncExternalStore } from "react";

export type Route =
  | { view: "overview" }
  | { view: "graph"; id?: string }
  | { view: "fan"; id?: string }
  | { view: "persons" }
  | { view: "person"; id: string }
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
    return id ? { id, view } : { view: "persons" };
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
  }
  return `#/${parts.map((part) => encodeURIComponent(part)).join("/")}`;
};

const subscribe = (onChange: () => void): (() => void) => {
  globalThis.addEventListener("hashchange", onChange);
  return () => {
    globalThis.removeEventListener("hashchange", onChange);
  };
};

const getHash = (): string => globalThis.location?.hash ?? "";

export const navigate = (
  route: Route,
  options: { replace?: boolean } = {}
): void => {
  const hash = formatRoute(route);
  if (hash === getHash()) {
    return;
  }
  if (options.replace) {
    globalThis.history.replaceState(null, "", hash);
    globalThis.dispatchEvent(new HashChangeEvent("hashchange"));
  } else {
    globalThis.location.hash = hash;
  }
};

let cachedHash = "";
let cachedRoute: Route = DEFAULT_ROUTE;

const getRoute = (): Route => {
  const hash = getHash();
  if (hash !== cachedHash) {
    cachedHash = hash;
    cachedRoute = parseRoute(hash);
  }
  return cachedRoute;
};

export const useRoute = (): Route =>
  useSyncExternalStore(subscribe, getRoute, () => DEFAULT_ROUTE);

export const currentRoute = (): Route => getRoute();
