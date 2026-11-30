import type { TreeSnapshot } from "@tilia/core";
import { createLocalStorage } from "@ui-sdk/core";
import { create } from "zustand";

import type { Route } from "./router";

/** Record kinds that have a page of their own and can be revisited. */
export type VisitKind = "person" | "family" | "place" | "source" | "media";

export interface Visit {
  kind: VisitKind;
  id: string;
  /** Epoch milliseconds of the most recent visit. */
  at: number;
}

const MAX_VISITS = 40;
const STORAGE_PREFIX = "tilia.recent.";
const visitsOf = (projectId: string) =>
  createLocalStorage(STORAGE_PREFIX + projectId);

interface HistoryState {
  projectId: string | null;
  visits: Visit[];
}

export const useHistory = create<HistoryState>(() => ({
  projectId: null,
  visits: [],
}));

const isVisit = (value: unknown): value is Visit =>
  typeof value === "object" &&
  value !== null &&
  "kind" in value &&
  "id" in value &&
  "at" in value &&
  typeof value.id === "string" &&
  typeof value.at === "number" &&
  typeof value.kind === "string";

const read = (projectId: string): Visit[] => {
  try {
    const raw = visitsOf(projectId).get();
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(isVisit) : [];
  } catch {
    return [];
  }
};

/** Loads the visit history of a project; `null` when none is open. */
export const loadHistory = (projectId: string | null): void => {
  useHistory.setState({
    projectId,
    visits: projectId ? read(projectId) : [],
  });
};

/** The record a route shows, if it is a record page. */
export const visitOfRoute = (
  route: Route
): { kind: VisitKind; id: string } | null => {
  if (route.view === "person") {
    return route.id === "new" ? null : { id: route.id, kind: "person" };
  }
  if (!("id" in route) || !route.id) {
    return null;
  }
  if (route.view === "families") {
    return { id: route.id, kind: "family" };
  }
  if (route.view === "places") {
    return { id: route.id, kind: "place" };
  }
  if (route.view === "sources") {
    return { id: route.id, kind: "source" };
  }
  return route.view === "media" ? { id: route.id, kind: "media" } : null;
};

/** Moves `visit` to the front; newest first, one entry per record. */
export const withVisit = (visits: readonly Visit[], visit: Visit): Visit[] =>
  [
    visit,
    ...visits.filter(
      (entry) => entry.kind !== visit.kind || entry.id !== visit.id
    ),
  ].slice(0, MAX_VISITS);

/** Remembers that the record behind `route` was just opened. */
export const recordVisit = (route: Route, now: number = Date.now()): void => {
  const target = visitOfRoute(route);
  const { projectId, visits } = useHistory.getState();
  if (!target || !projectId) {
    return;
  }
  const [latest] = visits;
  if (latest?.kind === target.kind && latest.id === target.id) {
    return;
  }
  const next = withVisit(visits, { ...target, at: now });
  useHistory.setState({ visits: next });
  visitsOf(projectId).set(JSON.stringify(next));
};

const exists = (snapshot: TreeSnapshot, visit: Visit): boolean => {
  const tables = {
    family: snapshot.families,
    media: snapshot.media,
    person: snapshot.persons,
    place: snapshot.places,
    source: snapshot.sources,
  };
  return tables[visit.kind].has(visit.id);
};

/** Visits whose record still exists, newest first. */
export const liveVisits = (
  snapshot: TreeSnapshot,
  visits: readonly Visit[],
  limit: number
): Visit[] => visits.filter((visit) => exists(snapshot, visit)).slice(0, limit);

/** Where a visit leads. */
export const routeOfVisit = (visit: Visit): Route => {
  if (visit.kind === "person") {
    return { id: visit.id, view: "person" };
  }
  const views = {
    family: "families",
    media: "media",
    place: "places",
    source: "sources",
  } as const;
  return { id: visit.id, view: views[visit.kind] };
};
