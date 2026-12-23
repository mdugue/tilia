// Small helpers for the File System Access API that the SQLite worker
// shares with the main thread: nothing here touches the DOM.

/**
 * Whether a failure is the browser's own of this name ("NotFoundError"),
 * also when it arrives from the worker, rebuilt as an `Error` by its name.
 */
export const isNamed = (error: unknown, name: string): boolean =>
  error instanceof Error && error.name === name;
