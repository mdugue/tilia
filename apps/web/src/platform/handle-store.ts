/** The file a browser project is kept in step with. */
export interface LinkRecord<Handle> {
  /** The project's id. */
  id: string;
  handle: Handle;
  /** `lastModified` of the file after the app last wrote it. */
  writtenAt: number;
  /** Size of what is being written, while a write is under way. */
  pendingSize?: number;
}

export type FileRecord = LinkRecord<FileSystemFileHandle>;

const DATABASE_NAME = "urahn-files";
const STORE = "files";
/** Raising it shuts out tabs of an older build. */
const DATABASE_VERSION = 1;

const requestResult = async <T>(request: IDBRequest<T>): Promise<T> => {
  const { promise, resolve, reject } = Promise.withResolvers<T>();
  request.addEventListener("success", () => {
    resolve(request.result);
  });
  request.addEventListener("error", () => {
    reject(request.error ?? new Error("IndexedDB request failed."));
  });
  return await promise;
};

const openDatabase = async (): Promise<IDBDatabase> => {
  const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
  request.addEventListener("upgradeneeded", () => {
    if (!request.result.objectStoreNames.contains(STORE)) {
      request.result.createObjectStore(STORE, { keyPath: "id" });
    }
  });
  return await requestResult(request);
};

/**
 * File handles are structured-cloneable, so IndexedDB is the one place they
 * survive a reload (localStorage cannot hold them).
 */
const withStore = async <T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> => {
  const database = await openDatabase();
  try {
    const store = database.transaction(STORE, mode).objectStore(STORE);
    return await requestResult(run(store));
  } finally {
    database.close();
  }
};

const isFileRecord = (value: unknown): value is FileRecord =>
  typeof value === "object" &&
  value !== null &&
  "id" in value &&
  typeof value.id === "string" &&
  "writtenAt" in value &&
  typeof value.writtenAt === "number" &&
  "handle" in value &&
  value.handle instanceof FileSystemFileHandle;

export const getFile = async (id: string): Promise<FileRecord | null> => {
  const value: unknown = await withStore("readonly", (store) => store.get(id));
  return isFileRecord(value) ? value : null;
};

export const listFiles = async (): Promise<FileRecord[]> => {
  const values: unknown[] = await withStore("readonly", (store) =>
    store.getAll()
  );
  return values.filter(isFileRecord);
};

export const saveFileRecord = async (record: FileRecord): Promise<void> => {
  await withStore("readwrite", (store) => store.put(record));
};

export const forgetFile = async (id: string): Promise<void> => {
  await withStore("readwrite", (store) => store.delete(id));
};
