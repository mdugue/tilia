/** A local project folder the user granted access to. */
export interface FolderRecord {
  id: string;
  name: string;
  updatedAt: number;
  handle: FileSystemDirectoryHandle;
}

/** The file a browser project is kept in step with. */
export interface LinkRecord<Handle> {
  /** The project's id. */
  id: string;
  handle: Handle;
  /** `lastModified` of the file after the app last wrote it. */
  writtenAt: number;
  /** The moment whose state of the project that write held. */
  syncedAt: number;
}

export type FileRecord = LinkRecord<FileSystemFileHandle>;

const DATABASE_NAME = "tilia";
const STORE_NAME = "folders";
const FILE_STORE_NAME = "files";
const STORE_NAMES = [STORE_NAME, FILE_STORE_NAME] as const;
type StoreName = (typeof STORE_NAMES)[number];
const DATABASE_VERSION = 2;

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
    for (const name of STORE_NAMES) {
      if (!request.result.objectStoreNames.contains(name)) {
        request.result.createObjectStore(name, { keyPath: "id" });
      }
    }
  });
  return await requestResult(request);
};

const withStore = async <T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
  name: StoreName = STORE_NAME
): Promise<T> => {
  const database = await openDatabase();
  try {
    const store = database.transaction(name, mode).objectStore(name);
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

const isFileRecord = (value: unknown): value is FileRecord =>
  typeof value === "object" &&
  value !== null &&
  "id" in value &&
  typeof value.id === "string" &&
  "writtenAt" in value &&
  typeof value.writtenAt === "number" &&
  "syncedAt" in value &&
  typeof value.syncedAt === "number" &&
  "handle" in value &&
  value.handle instanceof FileSystemFileHandle;

export const getFile = async (id: string): Promise<FileRecord | null> => {
  const value: unknown = await withStore(
    "readonly",
    (store) => store.get(id),
    FILE_STORE_NAME
  );
  return isFileRecord(value) ? value : null;
};

export const saveFileRecord = async (record: FileRecord): Promise<void> => {
  await withStore("readwrite", (store) => store.put(record), FILE_STORE_NAME);
};

export const forgetFile = async (id: string): Promise<void> => {
  await withStore("readwrite", (store) => store.delete(id), FILE_STORE_NAME);
};
