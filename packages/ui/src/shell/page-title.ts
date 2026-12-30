import { displayName, placeLabel } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { useEffect } from "react";

import { partnerSlots } from "../components/editors/family-label";
import { useTranslation } from "../i18n";
import { projectName, useApp, useSnapshot } from "../state/app";
import { addedPage } from "../state/extension";
import { lensOf } from "../state/router";
import type { Route } from "../state/router";
import { mediaTitleOf } from "../views/media/thumb";
import { isPosterStart, posterShownOf } from "../views/poster/look";

/*
 * The title of the tab, of its entries in the browser's history and of the
 * desktop window: the page first, as a tab cuts from the end, then the
 * project, then the app. "Anna Lindner – Meine Familie – Urahn". The title
 * stays on the device (the history of the browser, the window list of the
 * system); visits count the bare address only (`apps/web/src/visits.ts`) and
 * error reports carry no title (`lib/error-report-event.ts`).
 */

type Translate = (key: string, values?: Record<string, string>) => string;

export const APP_NAME = "Urahn";
const SEPARATOR = " – ";

/** Places as far as the village and its region: "Lindenau, Sachsen". */
const PLACE_LEVELS = 2;

const personLabel = (
  snapshot: TreeSnapshot,
  id: string,
  translate: Translate
): string => displayName(snapshot, id) || translate("common:unnamedPerson");

type RecordView = "person" | "families" | "places" | "sources" | "media";

const RECORD_VIEWS: readonly RecordView[] = [
  "person",
  "families",
  "places",
  "sources",
  "media",
];

const isRecordView = (
  route: Route
): route is Extract<Route, { view: RecordView }> =>
  RECORD_VIEWS.some((view) => view === route.view);

type Namer = (
  snapshot: TreeSnapshot,
  id: string,
  translate: Translate
) => string | null;

/** The name of each kind of record, `null` for one that is not (or no longer) there. */
const RECORD_NAMES: Record<RecordView, Namer> = {
  families: (snapshot, id, translate) =>
    snapshot.families.has(id)
      ? partnerSlots(snapshot, id)
          .map((personId) =>
            personId
              ? personLabel(snapshot, personId, translate)
              : translate("families:unknownPartner")
          )
          .join(" ∞ ")
      : null,
  media: (snapshot, id) => {
    const item = snapshot.media.get(id);
    return item ? mediaTitleOf(item) : null;
  },
  person: (snapshot, id, translate) =>
    snapshot.persons.has(id) ? personLabel(snapshot, id, translate) : null,
  places: (snapshot, id) =>
    snapshot.places.has(id)
      ? placeLabel(snapshot, id, PLACE_LEVELS) || null
      : null,
  sources: (snapshot, id) => snapshot.sources.get(id)?.title.trim() || null,
};

const recordPage = (
  route: Extract<Route, { view: RecordView }>,
  snapshot: TreeSnapshot,
  translate: Translate
): string[] => {
  if (route.view === "places" && route.part) {
    return [translate("places:complete.title")];
  }
  const name = route.id
    ? RECORD_NAMES[route.view](snapshot, route.id, translate)
    : null;
  if (!name) {
    const register = route.view === "person" ? "persons" : route.view;
    return [translate(`shell:nav.${register}`)];
  }
  return route.edit ? [translate("shell:pageTitle.edit", { name })] : [name];
};

const treePage = (
  route: Extract<Route, { view: "family" }>,
  snapshot: TreeSnapshot,
  translate: Translate
): string[] => {
  if (route.edit) {
    return [translate("shell:tree.editTitle")];
  }
  const lens = lensOf(route) ?? "graph";
  if (lens === "list") {
    return [translate(`shell:nav.${route.group ?? "persons"}`)];
  }
  const view = translate(`shell:tree.modes.${lens}`);
  return route.id && snapshot.persons.has(route.id)
    ? [personLabel(snapshot, route.id, translate), view]
    : [view];
};

const kinshipPage = (
  route: Extract<Route, { view: "kinship" }>,
  snapshot: TreeSnapshot,
  translate: Translate
): string[] => {
  const view = translate("shell:nav.kinship");
  const names = [route.id, route.other]
    .filter((id): id is string => id !== undefined && snapshot.persons.has(id))
    .map((id) => personLabel(snapshot, id, translate));
  const [first, second] = names;
  if (first && second) {
    return [translate("shell:pageTitle.pair", { first, second }), view];
  }
  return first ? [first, view] : [view];
};

/**
 * Gestalten: whose part and which kind, so a poster's entries in the
 * history differ: "Vorfahren von Anna Lindner – Fächer – Gestalten". The
 * name register is a document of its own.
 */
const posterPage = (
  route: Extract<Route, { view: "poster" }>,
  snapshot: TreeSnapshot,
  translate: Translate,
  /** The name given to the kept design that is open. */
  design: string | null
): string[] => {
  const view = translate("shell:nav.poster");
  const { format, kind, part, plain, step } = posterShownOf(route);
  if (step === "register") {
    return [translate("poster:register.title"), view];
  }
  if (isPosterStart(route)) {
    // The start, where the kind is chosen.
    return [view];
  }
  if (design) {
    return [design, view];
  }
  const about =
    route.id && snapshot.persons.has(route.id) && part !== "everyone" && !plain
      ? translate(`poster:file.${part}`, {
          name: personLabel(snapshot, route.id, translate),
        })
      : "";
  const what =
    format === "poster"
      ? translate(`poster:kind.${kind}`)
      : `${translate(`poster:kind.${kind}`)} · ${translate(`poster:format.${format}`)}`;
  return [about, what, view].filter(Boolean);
};

/**
 * What names the page, most telling first: "Anna Lindner", or
 * "Anna Lindner bearbeiten", "Anna Lindner", "Fächer". A record that is
 * gone leaves its register's name.
 */
export const pageTitleParts = (
  route: Route,
  snapshot: TreeSnapshot,
  translate: Translate,
  design: string | null = null
): string[] => {
  if (route.view === "family") {
    return treePage(route, snapshot, translate);
  }
  if (route.view === "kinship") {
    return kinshipPage(route, snapshot, translate);
  }
  if (route.view === "poster") {
    return posterPage(route, snapshot, translate, design);
  }
  if (route.view === "merge") {
    return [translate("shell:pageTitle.merge")];
  }
  if (route.view === "extra") {
    const page = addedPage(route.page);
    return page ? [translate(page.label)] : [];
  }
  if (isRecordView(route)) {
    return recordPage(route, snapshot, translate);
  }
  return [translate(`shell:nav.${route.view}`)];
};

/** The settings belong to the app, not to the project that is open. */
const belongsToProject = (route: Route): boolean => route.view !== "settings";

/** Page and project, without the app: what a window of the app is called. */
export const windowTitle = (
  route: Route,
  snapshot: TreeSnapshot,
  project: string,
  translate: Translate,
  design: string | null = null
): string =>
  [
    ...pageTitleParts(route, snapshot, translate, design),
    belongsToProject(route) ? project.trim() : "",
  ]
    .filter(Boolean)
    .join(SEPARATOR) || APP_NAME;

/** The whole title of a tab: page, project, app. */
export const documentTitle = (
  route: Route,
  snapshot: TreeSnapshot,
  project: string,
  translate: Translate,
  design: string | null = null
): string =>
  `${windowTitle(route, snapshot, project, translate, design)}${SEPARATOR}${APP_NAME}`;

let shownWindowTitle = APP_NAME;
const listeners = new Set<() => void>();

const showTitle = (tab: string, window: string): void => {
  document.title = tab;
  if (window !== shownWindowTitle) {
    shownWindowTitle = window;
    for (const listener of listeners) {
      listener();
    }
  }
};

/**
 * The window's title now; the desktop app sets it (a window of the system
 * names its app already).
 */
export const currentWindowTitle = (): string => shownWindowTitle;

export const subscribePageTitle = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/**
 * Keeps the title in step with the page, the record's name and the
 * language. Without a project open, the title is the app's name.
 */
export const usePageTitle = (route: Route): void => {
  const snapshot = useSnapshot();
  const project = useApp(projectName);
  const designId = route.view === "poster" ? route.design : undefined;
  const design = useApp(({ designs }) =>
    designId ? (designs.get(designId)?.name ?? null) : null
  );
  const { t } = useTranslation();
  useEffect(() => {
    const translate: Translate = (key, values) => t(key, values ?? {});
    showTitle(
      documentTitle(route, snapshot, project, translate, design),
      windowTitle(route, snapshot, project, translate, design)
    );
  }, [route, snapshot, project, design, t]);
  useEffect(
    () => () => {
      showTitle(APP_NAME, APP_NAME);
    },
    []
  );
};
