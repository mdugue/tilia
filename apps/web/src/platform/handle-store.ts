/** A local project folder the user granted access to. */
export interface FolderRecord {
  id: string;
  name: string;
  updatedAt: number;
  handle: FileSystemDirectoryHandle;
}

const DATABASE_NAME = "tilia";
const STORE_NAME = "folders";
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
    if (!request.result.objectStoreNames.contains(STORE_NAME)) {
      request.result.createObjectStore(STORE_NAME, { keyPath: "id" });
    }
  });
  return await requestResult(request);
};

const withStore = async <T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> => {
  const database = await openDatabase();
  try {
    const store = database
      .transaction(STORE_NAME, mode)
      .objectStore(STORE_NAME);
    return await requestResult(run(store));
  } finally {
    database.close();
  }
};

const isFolderRecord = (value: unknown): value is FolderRecord =>
  typeof value === "object" &&
  value !== null &&
  "id" in value &&
  typeof value.id === "string" &&
  "name" in value &&
  typeof value.name === "string" &&
  "updatedAt" in value &&
  typeof value.updatedAt === "number" &&
  "handle" in value &&
  value.handle instanceof FileSystemDirectoryHandle;

/**
 * Directory handles are structured-cloneable, so IndexedDB is the one place
 * they survive a reload (localStorage cannot hold them).
 */
export const listFolders = async (): Promise<FolderRecord[]> => {
  const values: unknown[] = await withStore("readonly", (store) =>
    store.getAll()
  );
  return values.filter(isFolderRecord);
};

export const getFolder = async (id: string): Promise<FolderRecord | null> => {
  const value: unknown = await withStore("readonly", (store) => store.get(id));
  return isFolderRecord(value) ? value : null;
};

export const saveFolder = async (record: FolderRecord): Promise<void> => {
  await withStore("readwrite", (store) => store.put(record));
};

export const forgetFolder = async (id: string): Promise<void> => {
  await withStore("readwrite", (store) => store.delete(id));
};
