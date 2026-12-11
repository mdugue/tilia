import {
  BrowserClient,
  defaultStackParser,
  makeFetchTransport,
} from "@sentry/browser";
import type { EventHint, StackFrame } from "@sentry/browser";

import { safeErrorEvent, UNCAUGHT } from "./error-report-event";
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
  /** Made where the error was reported, for its place in the program. */
  syntheticException: Error;
}

const isReportHint = (hint: EventHint): hint is ReportHint => {
  const data: unknown = hint.data;
  return (
    typeof data === "object" &&
    data !== null &&
    "source" in data &&
    typeof data.source === "string" &&
    hint.syntheticException instanceof Error
  );
};

/** Where the error was reported, as frames, oldest first. */
const reportedAt = (hint: ReportHint): StackFrame[] =>
  defaultStackParser(hint.syntheticException.stack ?? "");

const originOf = (hint: EventHint): ReportOrigin =>
  isReportHint(hint)
    ? { reportedAt: reportedAt(hint), source: hint.data.source }
    : UNCAUGHT;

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
