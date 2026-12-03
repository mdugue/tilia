import type { ErrorEvent, Exception, StackFrame } from "@sentry/browser";

/*
 * What an error report may hold. Urahn never sends anything from a family
 * tree, and an error can carry such things anywhere: its message quotes
 * what could not be read, the address of the page names a record, a trail
 * of clicks holds the texts of buttons. So nothing is filtered out of a
 * report; the report is built anew from the few parts listed here, and
 * everything else stays behind:
 *
 * - the kind of error: its class name and, from SQLite, the result code
 * - the place in the program: file of the app, function, line and column
 * - the version of Urahn, web or desktop, the language of the interface
 * - browser and operating system, as the browser names them
 *
 * No message text: it is the one part of an error that is written at
 * runtime, by the browser or by a library, out of whatever was at hand.
 */

/** What the app itself knows about the moment and adds to a report. */
export interface ReportContext {
  app: "web" | "desktop";
  /** The language of the interface. */
  locale: string;
  /** How the browser names itself and the system. */
  userAgent: string;
}

/** A class or function name as code writes it; nothing with spaces or quotes. */
const TYPE_NAME = /^[A-Za-z_$][\w$]{0,79}$/u;
const FUNCTION_NAME = /^[\w$.<>[\]/#* -]{1,200}$/u;
/** `<anonymous>`, `[native code]`: places a browser names instead of a file. */
const PLACEHOLDER_FILE = /^[<[][a-z ]{1,30}[>\]]$/u;
/** SQLite names its result codes; they say what failed without saying with what. */
const SQLITE_CODE = /\bSQLITE_[A-Z_]{2,40}\b/gu;
const DEBUG_ID = /^[0-9a-f-]{32,36}$/iu;
const UNKNOWN = "?";

/** Where a file of the app lives, without the query and the fragment of its address. */
export const safeFile = (file: string | undefined): string | undefined => {
  if (file === undefined) {
    return undefined;
  }
  if (PLACEHOLDER_FILE.test(file)) {
    return file;
  }
  if (!URL.canParse(file)) {
    return UNKNOWN;
  }
  const { host, pathname, protocol } = new URL(file);
  return `${protocol}//${host}${pathname}`;
};

const safeFrame = (frame: StackFrame): StackFrame => {
  const safe: StackFrame = { in_app: frame.in_app ?? true };
  const filename = safeFile(frame.filename);
  if (filename !== undefined) {
    safe.filename = filename;
  }
  const absolute = safeFile(frame.abs_path);
  if (absolute !== undefined) {
    safe.abs_path = absolute;
  }
  if (frame.function !== undefined) {
    safe.function = FUNCTION_NAME.test(frame.function)
      ? frame.function
      : UNKNOWN;
  }
  if (typeof frame.lineno === "number") {
    safe.lineno = frame.lineno;
  }
  if (typeof frame.colno === "number") {
    safe.colno = frame.colno;
  }
  return safe;
};

/** The one thing kept of a message: the result codes SQLite put into it. */
const safeValue = (value: string | undefined): string => {
  const codes = new Set(value?.match(SQLITE_CODE));
  return [...codes].join(" ");
};

const safeException = (exception: Exception): Exception => ({
  mechanism: {
    handled: exception.mechanism?.handled ?? true,
    type: "generic",
  },
  stacktrace: {
    frames: (exception.stacktrace?.frames ?? []).map((frame) =>
      safeFrame(frame)
    ),
  },
  type:
    exception.type !== undefined && TYPE_NAME.test(exception.type)
      ? exception.type
      : "Error",
  value: safeValue(exception.value),
});

/** Which source map belongs to which file of the app: an address and an id. */
const safeDebugMeta = (event: ErrorEvent): ErrorEvent["debug_meta"] => {
  const images = [];
  for (const image of event.debug_meta?.images ?? []) {
    if (image.type !== "sourcemap" || !DEBUG_ID.test(image.debug_id)) {
      continue;
    }
    const file = safeFile(image.code_file);
    if (file !== undefined && file !== UNKNOWN) {
      images.push({
        code_file: file,
        debug_id: image.debug_id,
        type: "sourcemap" as const,
      });
    }
  }
  return images.length > 0 ? { images } : undefined;
};

/**
 * The report that is sent in place of the one the Sentry client put
 * together: only the parts named at the top of this file.
 */
export const safeErrorEvent = (
  event: ErrorEvent,
  context: ReportContext
): ErrorEvent => {
  const safe: ErrorEvent = {
    exception: {
      values: (event.exception?.values ?? []).map((exception) =>
        safeException(exception)
      ),
    },
    level: "error",
    platform: "javascript",
    request: { headers: { "User-Agent": context.userAgent } },
    tags: { app: context.app, locale: context.locale },
    type: undefined,
  };
  if (event.event_id !== undefined) {
    safe.event_id = event.event_id;
  }
  if (event.timestamp !== undefined) {
    safe.timestamp = event.timestamp;
  }
  if (event.release !== undefined) {
    safe.release = event.release;
  }
  if (event.environment !== undefined) {
    safe.environment = event.environment;
  }
  if (event.sdk?.name !== undefined && event.sdk.version !== undefined) {
    // Sentry is told not to take the sender's IP address from the connection.
    safe.sdk = {
      name: event.sdk.name,
      settings: { infer_ip: "never" },
      version: event.sdk.version,
    };
  }
  const debugMeta = safeDebugMeta(event);
  if (debugMeta !== undefined) {
    safe.debug_meta = debugMeta;
  }
  return safe;
};
