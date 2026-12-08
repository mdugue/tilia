import type {
  MediaStoreAdapter,
  OpenProject,
  ProjectRef,
  UrahnPlatform,
} from "@urahn/core";

import { allocateConnectionId, createWorkerDatabase } from "./database";
import { createArchiveAdapter } from "./files";
import {
  forgetFolderProject,
  listFolderRecords,
  openFolder,
  openKnownFolder,
  supportsFolderAccess,
  toFolderRef,
} from "./folder";
import type { DirectoryChooser } from "./folder";
import { isNamed } from "./fs-entries";
import {
  createLinkedFileAdapter,
  supportsLinkedFiles,
  systemFileHost,
} from "./linked-file";
import type { FileSlot, LinkedFileHost } from "./linked-file";
import { projectDatabaseFile, projectMediaSegments } from "./media-path";
import {
  createDirectoryMediaStore,
  createMemoryMediaStore,
  readWithBlob,
  writeWithWritable,
} from "./media-store";
import type { FileReader, FileWriter } from "./media-store";
import { createPlaybackDerive } from "./playback";
import type { LoadPlaybackTranscoder } from "./playback";
import type { Persistence } from "./protocol";
import {
  createMemoryStore,
  createRegistry,
  sortProjects,
  toProjectRef,
} from "./registry";
import type { KeyValueStore, ProjectRegistry } from "./registry";
import { createRpcClient } from "./rpc";
import type { RpcClient, WorkerPort } from "./rpc";
import { browserChannel, browserLocks, createTabLink } from "./tab-link";
import type { TabLink } from "./tab-link";
import { createDerivativeAdapter } from "./thumbnail";

/** Where the tabs of one browser talk about the database. */
const LINK_CHANNEL = "urahn-database";

export type { DirectoryChooser } from "./folder";
export type { LinkRecord } from "./handle-store";
export type { FileSlot, LinkedFileHost } from "./linked-file";
export type { Persistence } from "./protocol";

export interface WebPlatform extends UrahnPlatform {
  kind: "web";
  /**
   * `"opfs"`: projects persist. `"memory"`: OPFS is unavailable (e.g. private
   * mode) and everything is lost on reload — the UI must say so.
   * `undefined` until `ready()` has resolved.
   */
  readonly persistence: Persistence | undefined;
  /** Why the platform fell back to memory; `""` otherwise. */
  readonly persistenceReason: string;
  /** Resolves once the SQLite worker runs, here or in another tab. */
  ready: () => Promise<Persistence>;
}

export interface WebPlatformOptions {
  /**
   * Injected worker (tests); defaults to the bundled SQLite worker, shared
   * with the other tabs of the browser (`tab-link.ts`).
   */
  worker?: WorkerPort;
  /**
   * Replaces the save dialog and the place its file handles are kept
   * (end-to-end tests); enables projects kept in a file.
   */
  fileHost?: LinkedFileHost<FileSlot>;
  /** Replaces `showDirectoryPicker` (smoke test); enables folder mode. */
  pickDirectory?: DirectoryChooser;
  /**
   * Lazily loads the video converter for playback copies. None ships yet
   * (see README, "Playback copies"); without it `derive` answers `null`.
   */
  loadPlaybackTranscoder?: LoadPlaybackTranscoder;
}

interface Backend {
  persistence: Persistence;
  registry: ProjectRegistry;
  mediaFor: (projectId: string) => MediaStoreAdapter;
  deleteMedia: (projectId: string) => Promise<void>;
}

const createSqliteWorker = (): WorkerPort => {
  const worker = new Worker(new URL("sqlite.worker.ts", import.meta.url), {
    type: "module",
  });
  return {
    addEventListener: (type, listener) => {
      worker.addEventListener(type, listener);
    },
    postMessage: (message, transfer) => {
      worker.postMessage(message, transfer);
    },
  };
};

const browserStore = (): KeyValueStore => {
  try {
    return globalThis.localStorage;
  } catch {
    // Storage blocked by the browser: the registry lives for this session.
    return createMemoryStore();
  }
};

const openDirectory = async (
  segments: readonly string[]
): Promise<FileSystemDirectoryHandle> => {
  let directory = await navigator.storage.getDirectory();
  for (const segment of segments) {
    directory = await directory.getDirectoryHandle(segment, { create: true });
  }
  return directory;
};

const createOpfsBackend = (rpc: RpcClient): Backend => {
  // Older Safari has no `createWritable`; the worker writes with a sync handle.
  const canWriteOnMainThread =
    "createWritable" in FileSystemFileHandle.prototype;
  const writerFor = (projectId: string): FileWriter => {
    if (canWriteOnMainThread) {
      return writeWithWritable;
    }
    return async (_handle, { directory, fileName }, bytes) => {
      const path = [...projectMediaSegments(projectId), directory, fileName];
      await rpc.call({ bytes, path, type: "writeFile" });
    };
  };
  // WebKit can fail to read an OPFS `File` on the main thread after a reload
  // ("NotReadableError"); a sync access handle in the worker still works.
  const readerFor =
    (projectId: string): FileReader =>
    async (handle, location) => {
      try {
        return await readWithBlob(handle, location);
      } catch {
        const { directory, fileName } = location;
        const path = [...projectMediaSegments(projectId), directory, fileName];
        return await rpc.call({ path, type: "readFile" });
      }
    };
  return {
    deleteMedia: async (projectId) => {
      const projects = await openDirectory(["projects"]);
      try {
        await projects.removeEntry(projectId, { recursive: true });
      } catch (error) {
        if (!isNamed(error, "NotFoundError")) {
          throw error;
        }
      }
    },
    mediaFor: (projectId) =>
      createDirectoryMediaStore(
        async () => await openDirectory(projectMediaSegments(projectId)),
        writerFor(projectId),
        readerFor(projectId)
      ),
    persistence: "opfs",
    registry: createRegistry(browserStore()),
  };
};

const createMemoryBackend = (): Backend => {
  const stores = new Map<string, MediaStoreAdapter>();
  return {
    deleteMedia: async (projectId) => {
      await Promise.resolve();
      stores.delete(projectId);
    },
    mediaFor: (projectId) => {
      const store = stores.get(projectId) ?? createMemoryMediaStore();
      stores.set(projectId, store);
      return store;
    },
    persistence: "memory",
    registry: createRegistry(createMemoryStore()),
  };
};

/** Asks once per session to exempt this origin from storage eviction. */
const requestPersistentStorage = async (): Promise<void> => {
  try {
    await navigator.storage.persist();
  } catch {
    // A refusal only means the browser may evict data under storage pressure.
  }
};

/** False when the browser cannot tell or may evict this origin's data. */
const isStoragePersisted = async (): Promise<boolean> => {
  try {
    return await navigator.storage.persisted();
  } catch {
    return false;
  }
};

const linkedFilesOf = (
  host: LinkedFileHost<FileSlot> | undefined
): Pick<UrahnPlatform, "linkedFiles"> => {
  if (host) {
    return { linkedFiles: createLinkedFileAdapter(host) };
  }
  return supportsLinkedFiles()
    ? { linkedFiles: createLinkedFileAdapter(systemFileHost) }
    : {};
};

export const createWebPlatform = (
  options: WebPlatformOptions = {}
): WebPlatform => {
  let link: TabLink | null = null;
  let port = options.worker;
  if (!port) {
    link = createTabLink({
      channel: browserChannel(LINK_CHANNEL),
      locks: browserLocks(),
      worker: createSqliteWorker(),
    });
    ({ port } = link);
  }
  const rpc = createRpcClient(port);
  let persistence: Persistence | undefined;
  let persistenceReason = "";
  let persistRequested = false;

  const start = async (): Promise<Backend> => {
    const result = await rpc.call({ type: "init" });
    ({ persistence } = result);
    persistenceReason = result.reason;
    return result.persistence === "opfs"
      ? createOpfsBackend(rpc)
      : createMemoryBackend();
  };
  // Started eagerly so the WASM module loads while the UI boots.
  const backendPromise = start();
  // Failures are reported by `ready()` and by every project method.
  const swallow = async (): Promise<void> => {
    try {
      await backendPromise;
    } catch {
      // Intentionally empty, see above.
    }
  };
  void swallow();

  const persistOnce = (backend: Backend): void => {
    if (persistRequested || backend.persistence !== "opfs") {
      return;
    }
    persistRequested = true;
    void requestPersistentStorage();
  };

  /**
   * Tells the other tabs of every change stored in the project, and lets
   * the app hear of theirs.
   */
  const shared = (project: OpenProject): OpenProject => {
    if (!link) {
      return project;
    }
    const { db, ref } = project;
    const tabs = link;
    return {
      ...project,
      changes: (listener) => tabs.onChange(ref.id, listener),
      visitors: (listener) => tabs.visit(ref.id, listener),
      db: {
        ...db,
        batch: async (statements) => {
          await db.batch(statements);
          tabs.announce(ref.id);
        },
      },
    };
  };

  const openStored = async (
    backend: Backend,
    id: string,
    name: string
  ): Promise<OpenProject> => {
    const connectionId = allocateConnectionId();
    await rpc.call({
      db: connectionId,
      file: projectDatabaseFile(id),
      type: "open",
    });
    const entry = { id, name, updatedAt: Date.now() };
    backend.registry.upsert(entry);
    persistOnce(backend);
    return shared({
      db: createWorkerDatabase(rpc, connectionId),
      media: backend.mediaFor(id),
      ref: toProjectRef(entry, "opfs"),
    });
  };

  const platform: WebPlatform = {
    createProject: async (name) => {
      const backend = await backendPromise;
      return await openStored(backend, crypto.randomUUID(), name);
    },
    deleteProject: async (ref: ProjectRef) => {
      if (ref.location === "folder") {
        await forgetFolderProject(ref);
        return;
      }
      const backend = await backendPromise;
      await rpc.call({ file: projectDatabaseFile(ref.id), type: "deleteFile" });
      await backend.deleteMedia(ref.id);
      backend.registry.remove(ref.id);
      // The project is gone by now; a link that stays behind harms nobody.
      await platform.linkedFiles?.unlink(ref.id).catch(() => null);
    },
    derivatives: {
      ...createDerivativeAdapter(),
      // Without a converter there is no `derive`: the UI then does not
      // offer playback copies instead of offering and failing.
      ...(options.loadPlaybackTranscoder
        ? { derive: createPlaybackDerive(options.loadPlaybackTranscoder) }
        : {}),
    },
    files: createArchiveAdapter(),
    importProject: async (name, sqlite) => {
      const backend = await backendPromise;
      const id = crypto.randomUUID();
      await rpc.call({
        bytes: sqlite,
        file: projectDatabaseFile(id),
        type: "import",
      });
      return await openStored(backend, id, name);
    },
    kind: "web",
    ...linkedFilesOf(options.fileHost),
    listProjects: async () => {
      const backend = await backendPromise;
      const stored = backend.registry
        .list()
        .map((entry) => toProjectRef(entry, "opfs"));
      const folderRecords = platform.supportsFolders
        ? await listFolderRecords()
        : [];
      const folders = folderRecords.map(toFolderRef);
      return sortProjects([...stored, ...folders]);
    },
    openProject: async (ref) => {
      if (ref.location === "folder") {
        return shared(await openKnownFolder(rpc, ref));
      }
      const backend = await backendPromise;
      const entry = backend.registry
        .list()
        .find((candidate) => candidate.id === ref.id);
      if (!entry) {
        throw new Error(`Unknown project: ${ref.name}`);
      }
      return await openStored(backend, entry.id, entry.name);
    },
    get persistence() {
      return persistence;
    },
    get persistenceReason() {
      return persistenceReason;
    },
    ready: async () => {
      const backend = await backendPromise;
      return backend.persistence;
    },
    storagePersisted: async () => {
      const backend = await backendPromise;
      return backend.persistence === "opfs" && (await isStoragePersisted());
    },
    supportsFolders:
      supportsFolderAccess() || options.pickDirectory !== undefined,
  };
  if (platform.supportsFolders) {
    platform.openFolder = async (mode) => {
      const project = await openFolder(rpc, mode, options.pickDirectory);
      return project ? shared(project) : null;
    };
  }
  return platform;
};
