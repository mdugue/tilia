import type { BrowserClient } from "@sentry/browser";

import { i18n } from "../i18n";
import { errorReportsPreference } from "../state/settings";
import { isAutomatedBrowser } from "./automated-browser";
import type { ReportHint } from "./error-report-client";
import type { ReportSource } from "./error-report-event";
import { knownProblemOf } from "./problem";

/*
 * Error reports (D-67): when the app fails in a way it has no words for,
 * it tells the developer where in the program that happened, so it can be
 * repaired. A report holds nothing from a family tree; what it may hold is
 * listed in `error-report-event.ts`, and whoever does not want reports
 * switches them off in the settings.
 *
 * Only a build that was given an address for reports sends any: the web
 * app at its public address and the published desktop app. A build on a
 * developer's machine, a preview and the tests send nothing, and neither
 * does a browser that a program drives or a crawler (`automated-browser.ts`).
 */

export interface ErrorReportOptions {
  app: "web" | "desktop";
  /** Where reports go (a Sentry DSN). Without one nothing is sent. */
  dsn: string | undefined;
  /** The version of the app the report is about. */
  release: string | undefined;
}

interface Target {
  app: "web" | "desktop";
  dsn: string;
  release: string | undefined;
}

const switchedOn = (): boolean => errorReportsPreference.get().value === "on";

/**
 * The client is loaded with the first report, so an app in which nothing
 * goes wrong never loads it.
 */
const loadClient = async ({
  app,
  dsn,
  release,
}: Target): Promise<BrowserClient> => {
  const { createReportClient } = await import("./error-report-client");
  return createReportClient({
    context: () => ({
      app,
      locale: i18n.language ?? "",
      userAgent: navigator.userAgent,
    }),
    dsn,
    release,
    switchedOn,
  });
};

/** One failure repeats itself; a handful of reports says all there is to say. */
const MAX_REPORTS_PER_START = 10;

let target: Target | null = null;
let client: Promise<BrowserClient> | null = null;
const reported = new Set<string>();

const send = async (
  error: Error,
  hint: ReportHint,
  to: Target
): Promise<void> => {
  try {
    client ??= loadClient(to);
    const loaded = await client;
    loaded.captureException(error, hint);
  } catch {
    // Offline, or the report could not be put together: then there is none.
  }
};

/**
 * Reports a failure the app has no words for. A cause the app knows is
 * no fault of the program (a full disk, a second window) and is not sent.
 */
export const reportError = (error: unknown, source: ReportSource): void => {
  if (target === null || !switchedOn() || !(error instanceof Error)) {
    return;
  }
  if (knownProblemOf(error)) {
    return;
  }
  // Made here and now, while the stack still leads to whoever reported
  // the error: an error the browser made itself (Safari's, for a failed
  // load or a view transition) names no place in the program. A listener
  // on the window leads nowhere, so it gives none.
  const fromListener = source === "uncaught" || source === "rejection";
  const syntheticException = new Error("reported");
  const reportedFrom = fromListener ? "" : (syntheticException.stack ?? "");
  // Kept in memory only, to tell one failure from the next: by its own
  // stack, or, where it has none, by its message and who reported it.
  const place = error.stack || `${error.message}\n${reportedFrom}`;
  const key = `${error.name}\n${source}\n${place}`;
  if (reported.has(key) || reported.size >= MAX_REPORTS_PER_START) {
    return;
  }
  reported.add(key);
  void send(
    error,
    {
      data: { source },
      ...(fromListener ? {} : { syntheticException }),
    },
    target
  );
};

/**
 * React's `onRecoverableError`: React went on, but something failed on the
 * way, such as a view transition the browser broke off. By default React
 * hands it to the window as uncaught; called here instead, it is reported
 * as recovered, from inside React.
 */
const reportRecoveredError = (error: unknown): void => {
  console.error(error);
  reportError(error, "recovered");
};

/** What every shell passes to `createRoot`. */
export const rootOptions = { onRecoverableError: reportRecoveredError };

/**
 * Called once by the shell, before the app is drawn: from then on what
 * nobody caught is reported too.
 */
export const startErrorReports = ({
  app,
  dsn,
  release,
}: ErrorReportOptions): void => {
  if (!dsn || target !== null) {
    return;
  }
  const signs = {
    userAgent: navigator.userAgent,
    webdriver: navigator.webdriver,
  };
  if (isAutomatedBrowser(signs)) {
    return;
  }
  target = { app, dsn, release };
  globalThis.addEventListener("error", (event: ErrorEvent) => {
    reportError(event.error, "uncaught");
  });
  globalThis.addEventListener(
    "unhandledrejection",
    (event: PromiseRejectionEvent) => {
      reportError(event.reason, "rejection");
    }
  );
};
