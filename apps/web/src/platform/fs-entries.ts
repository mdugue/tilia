// Small helpers for the File System Access API that the SQLite worker
// shares with the main thread: nothing here touches the DOM.

/** The database of a project folder, and its write-ahead log. */
export const DATABASE_FILE = "tree.sqlite";
export const WAL_FILE = "tree.sqlite-wal";

/**
 * Whether a failure is the browser's own of this name ("NotFoundError"),
 * also when it arrives from the worker, rebuilt as an `Error` by its name.
 */
export const isNamed = (error: unknown, name: string): boolean =>
  error instanceof Error && error.name === name;

/** The file of that name in `directory`; `null` where there is none. */
export const findFile = async (
  directory: FileSystemDirectoryHandle,
  name: string
): Promise<File | null> => {
  try {
    const handle = await directory.getFileHandle(name);
    return await handle.getFile();
  } catch (error) {
    if (isNamed(error, "NotFoundError")) {
      return null;
    }
    throw error;
  }
};
