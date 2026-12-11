import {
  BrowserClient,
  defaultStackParser,
  makeFetchTransport,
} from "@sentry/browser";
import type { EventHint } from "@sentry/browser";

import { isReportSource, safeErrorEvent } from "./error-report-event";
import type {
  ReportContext,
  ReportOrigin,
  ReportSource,
} from "./error-report-event";

/*
 * The one file that imports the Sentry client at runtime, and only these
 * three parts of it, so the build leaves the rest of the package out.
 * `error-reports.ts` loads this file with the first report.
 */

interface ReportClientOptions {
  /** What the app adds to a report, read when the report is made. */
  context: () => ReportContext;
  dsn: string;
  release: string | undefined;
  /** Asked again for every report: the setting may have changed. */
  switchedOn: () => boolean;
}

/** What `error-reports.ts` hands to `captureException` beside the error. */
export interface ReportHint extends EventHint {
  data: { source: ReportSource };
  /**
   * Made where the error was reported, for its place in the program; not
   * made by a listener on the window, whose place says nothing.
   */
  syntheticException?: Error;
}

const sourceOf = (hint: EventHint): ReportSource => {
  const data: unknown = hint.data;
  if (typeof data === "object" && data !== null && "source" in data) {
    const { source } = data;
    if (isReportSource(source)) {
      return source;
    }
  }
  return "uncaught";
};

const originOf = (hint: EventHint): ReportOrigin => ({
  reportedAt: () => defaultStackParser(hint.syntheticException?.stack ?? ""),
  source: sourceOf(hint),
});

/**
 * A client without integrations: nothing listens to clicks, requests, the
 * console or the address of the page.
 */
export const createReportClient = ({
  context,
  dsn,
  release,
  switchedOn,
}: ReportClientOptions): BrowserClient => {
  const client = new BrowserClient({
    beforeBreadcrumb: () => null,
    beforeSend: (event, hint) =>
      switchedOn() ? safeErrorEvent(event, context(), originOf(hint)) : null,
    // The client collects a good deal unless told otherwise, the sender's
    // IP address among it. All of it is off; `safeErrorEvent` then builds
    // the report anew, so neither of the two is relied on alone.
    dataCollection: {
      cookies: false,
      databaseQueryData: false,
      frameContextLines: 0,
      genAI: { inputs: false, outputs: false },
      graphQL: { document: false, variables: false },
      httpBodies: [],
      httpHeaders: false,
      mcp: { inputs: false, outputs: false },
      queues: false,
      stackFrameVariables: false,
      urlQueryParams: false,
      userInfo: false,
    },
    dsn,
    integrations: [],
    maxBreadcrumbs: 0,
    ...(release === undefined ? {} : { release }),
    sendClientReports: false,
    stackParser: defaultStackParser,
    transport: makeFetchTransport,
  });
  client.init();
  return client;
};
