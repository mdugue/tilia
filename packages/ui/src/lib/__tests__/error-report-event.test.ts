import { describe, expect, test } from "bun:test";

import type { ErrorEvent } from "@sentry/browser";

import { safeErrorEvent, safeFile } from "../error-report-event";

const CONTEXT = {
  app: "web",
  locale: "de",
  userAgent: "Mozilla/5.0 (Macintosh) Safari/605",
} as const;

/** A report with no place of its own to add. */
const UNCAUGHT = { reportedAt: () => [], source: "uncaught" } as const;

/** Everything a client could put into a report, each part with a name in it. */
const LEAKY: ErrorEvent = {
  breadcrumbs: [{ category: "ui.click", message: "button[Sabine Wolf]" }],
  contexts: { state: { state: { type: "x", value: { p: "Sabine Wolf" } } } },
  debug_meta: {
    images: [
      {
        code_file: "https://app.urahn.app/assets/index-abc.js?person=Sabine",
        debug_id: "0b6f4a9e-1c2d-4e3f-8a9b-0c1d2e3f4a5b",
        type: "sourcemap",
      },
    ],
  },
  environment: "production",
  event_id: "9f1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e",
  exception: {
    values: [
      {
        stacktrace: { frames: [] },
        type: "SyntaxError",
        value: 'Unexpected token S, "Sabine Wolf" is not valid JSON',
      },
      {
        mechanism: { data: { name: "Sabine Wolf" }, handled: false, type: "x" },
        stacktrace: {
          frames: [
            {
              abs_path: "https://app.urahn.app/assets/index-abc.js#/persons/1",
              colno: 12,
              context_line: 'const name = "Sabine Wolf";',
              filename: "https://app.urahn.app/assets/index-abc.js?q=Sabine",
              function: "savePerson",
              in_app: true,
              lineno: 3,
              vars: { name: "Sabine Wolf" },
            },
            { filename: "Sabine Wolf.ged", function: "read „Sabine Wolf“" },
          ],
        },
        type: "Sabine Wolf",
        value: "SQLITE_CONSTRAINT_UNIQUE: Sabine Wolf exists twice",
      },
    ],
  },
  extra: { person: "Sabine Wolf" },
  message: "Sabine Wolf",
  release: "urahn@0.1.1",
  sdk: {
    integrations: ["Sabine"],
    name: "sentry.javascript.browser",
    settings: { infer_ip: "auto" },
    version: "11.23.0",
  },
  request: {
    headers: { Referer: "https://app.urahn.app/#/persons/Sabine" },
    url: "https://app.urahn.app/#/persons/Sabine",
  },
  tags: { person: "Sabine Wolf" },
  timestamp: 1_796_000_000,
  transaction: "/persons/Sabine",
  type: undefined,
  user: { email: "sabine@example.org", ip_address: "{{auto}}" },
};

/** What a report keeps of one message. */
const valueOf = (message: string): unknown =>
  safeErrorEvent(
    {
      exception: { values: [{ type: "TypeError", value: message }] },
      type: undefined,
    },
    CONTEXT,
    UNCAUGHT
  ).exception?.values?.[0]?.value;

describe("error report", () => {
  test("carries nothing of what the client collected beyond the listed parts", () => {
    const report = safeErrorEvent(LEAKY, CONTEXT, UNCAUGHT);
    const text = JSON.stringify(report);

    expect(text).not.toContain("Sabine");
    expect(text).not.toContain("Wolf");
    expect(text).not.toContain("persons");
    expect(Object.keys(report).toSorted()).toEqual([
      "debug_meta",
      "environment",
      "event_id",
      "exception",
      "level",
      "platform",
      "release",
      "request",
      "sdk",
      "tags",
      "timestamp",
      "type",
    ]);
    expect(report.user).toBeUndefined();
    expect(report.fingerprint).toBeUndefined();
    expect(report.sdk).toEqual({
      name: "sentry.javascript.browser",
      settings: { infer_ip: "never" },
      version: "11.23.0",
    });
    expect(report.request).toEqual({
      headers: { "User-Agent": CONTEXT.userAgent },
    });
    expect(report.tags).toEqual({
      app: "web",
      locale: "de",
      source: "uncaught",
      stack: "thrown",
    });
  });

  test("keeps where the program failed", () => {
    const report = safeErrorEvent(LEAKY, CONTEXT, UNCAUGHT);

    expect(report.exception?.values).toEqual([
      {
        mechanism: { handled: false, type: "uncaught" },
        stacktrace: { frames: [] },
        type: "SyntaxError",
        value: "",
      },
      {
        mechanism: { handled: false, type: "uncaught" },
        stacktrace: {
          frames: [
            {
              abs_path: "https://app.urahn.app/assets/index-abc.js",
              colno: 12,
              filename: "https://app.urahn.app/assets/index-abc.js",
              function: "savePerson",
              in_app: true,
              lineno: 3,
            },
            { filename: "?", function: "?", in_app: true },
          ],
        },
        type: "Error",
        value: "SQLITE_CONSTRAINT_UNIQUE",
      },
    ]);
    expect(report.debug_meta).toEqual({
      images: [
        {
          code_file: "https://app.urahn.app/assets/index-abc.js",
          debug_id: "0b6f4a9e-1c2d-4e3f-8a9b-0c1d2e3f4a5b",
          type: "sourcemap",
        },
      ],
    });
    expect(report.release).toBe("urahn@0.1.1");
  });

  test("an error without a place of its own gets the place that reported it", () => {
    const event: ErrorEvent = {
      exception: {
        values: [
          {
            stacktrace: { frames: [] },
            type: "TypeError",
            value: "Load failed",
          },
        ],
      },
      type: undefined,
    };
    const reportedAt = [
      {
        colno: 7,
        filename: "https://app.urahn.app/assets/react-dom-abc.js?x=Sabine",
        function: "reportViewTransitionError",
        lineno: 40,
      },
    ];
    const report = safeErrorEvent(event, CONTEXT, {
      reportedAt: () => reportedAt,
      source: "recovered",
    });

    expect(report.exception?.values).toEqual([
      {
        mechanism: { handled: true, type: "recovered" },
        stacktrace: {
          frames: [
            {
              colno: 7,
              filename: "https://app.urahn.app/assets/react-dom-abc.js",
              function: "reportViewTransitionError",
              in_app: true,
              lineno: 40,
            },
          ],
        },
        type: "TypeError",
        value: "Load failed",
      },
    ]);
    expect(report.tags?.stack).toBe("reported");
    expect(report.tags?.source).toBe("recovered");
    expect(report.fingerprint).toEqual(["{{ default }}", "Load failed"]);
  });

  test("of a message only the phrase of a failed load is kept, as the list writes it", () => {
    expect(valueOf("Load failed")).toBe("Load failed");
    expect(
      valueOf(
        "Failed to fetch dynamically imported module: https://app.urahn.app/assets/a.js?Sabine"
      )
    ).toBe("Failed to fetch dynamically imported module");
    expect(valueOf("Importing a module script failed.")).toBe(
      "Importing a module script failed"
    );
    expect(valueOf("null is not an object (evaluating 'Sabine.name')")).toBe(
      ""
    );
    expect(valueOf("Sabine Wolf could not be read")).toBe("");
  });

  test("a file is the address of a file of the app, or nothing", () => {
    expect(safeFile("tauri://localhost/assets/a.js?x=1#/persons/2")).toBe(
      "tauri://localhost/assets/a.js"
    );
    expect(safeFile("<anonymous>")).toBe("<anonymous>");
    expect(safeFile("[native code]")).toBe("[native code]");
    expect(safeFile("Sabine Wolf")).toBe("?");
    expect(safeFile(undefined)).toBeUndefined();
  });
});
