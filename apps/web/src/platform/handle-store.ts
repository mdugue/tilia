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
  /** Size of what is being written, while a write is under way. */
  pendingSize?: number;
}

export type FileRecord = LinkRecord<FileSystemFileHandle>;

/** One store each; `version` 1 for both, so no tab of an older build is shut out. */
interface HandleDatabase {
  name: string;
  store: string;
}

const FOLDERS: HandleDatabase = { name: "tilia", store: "folders" };
const FILES: HandleDatabase = { name: "urahn-files", store: "files" };
/** The same for both databases; raising it shuts out tabs of an older build. */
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

const openDatabase = async ({
  name,
  store,
}: HandleDatabase): Promise<IDBDatabase> => {
  const request = indexedDB.open(name, DATABASE_VERSION);
  request.addEventListener("upgradeneeded", () => {
    if (!request.result.objectStoreNames.contains(store)) {
      request.result.createObjectStore(store, { keyPath: "id" });
    }
  });
  return await requestResult(request);
};

const withStore = async <T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
  target: HandleDatabase = FOLDERS
): Promise<T> => {
  const database = await openDatabase(target);
  try {
    const store = database
      .transaction(target.store, mode)
      .objectStore(target.store);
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
  "handle" in value &&
  value.handle instanceof FileSystemFileHandle;

export const getFile = async (id: string): Promise<FileRecord | null> => {
  const value: unknown = await withStore(
    "readonly",
    (store) => store.get(id),
    FILES
  );
  return isFileRecord(value) ? value : null;
};

export const listFiles = async (): Promise<FileRecord[]> => {
  const values: unknown[] = await withStore(
    "readonly",
    (store) => store.getAll(),
    FILES
  );
  return values.filter(isFileRecord);
};

export const saveFileRecord = async (record: FileRecord): Promise<void> => {
  await withStore("readwrite", (store) => store.put(record), FILES);
};

export const forgetFile = async (id: string): Promise<void> => {
  await withStore("readwrite", (store) => store.delete(id), FILES);
};
