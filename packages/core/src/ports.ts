/**
 * Platform ports. `packages/core` talks to the outside world only through
 * these async interfaces; adapters live in `apps/*` (and `testing/` for tests).
 */

export type SqlValue = string | number | null;

export interface SqlStatement {
  sql: string;
  params?: readonly SqlValue[];
}

export interface SqlResult {
  columns: string[];
  rows: SqlValue[][];
}

/**
 * Minimal SQLite port. There are deliberately no interactive transactions:
 * every atomic unit of work is one `batch` (see docs/adr/001-storage-ports.md).
 */
export interface DatabaseAdapter {
  /** Runs one statement and returns its rows (empty for writes). */
  query: (statement: SqlStatement) => Promise<SqlResult>;
  /** Runs all statements atomically in one transaction, in order. */
  batch: (statements: readonly SqlStatement[]) => Promise<void>;
  /** Serialises the whole database file (used by the `.urahn` archive). */
  exportBytes: () => Promise<Uint8Array>;
  close: () => Promise<void>;
}

export interface MediaFileRef {
  sha256: string;
  extension: string;
}

/** Content-addressed blob store: `media/<sha256[0..2]>/<sha256>.<ext>`. */
export interface MediaStoreAdapter {
  has: (ref: MediaFileRef) => Promise<boolean>;
  put: (ref: MediaFileRef, bytes: Uint8Array) => Promise<void>;
  get: (ref: MediaFileRef) => Promise<Uint8Array | null>;
  delete: (ref: MediaFileRef) => Promise<void>;
  list: () => Promise<MediaFileRef[]>;
}

export interface PickedFile {
  name: string;
  bytes: Uint8Array;
}

/** File exchange with the user: open/save `.urahn`, `.ged`, `.gdz`, media. */
export interface ArchiveAdapter {
  pickFile: (options: {
    extensions: readonly string[];
    multiple?: boolean;
  }) => Promise<PickedFile[]>;
  saveFile: (file: {
    name: string;
    bytes: Uint8Array;
    mimeType: string;
  }) => Promise<boolean>;
}

export interface ThumbnailResult {
  dataUrl: string;
  /** Pixel size of the ORIGINAL image, not of the thumbnail. */
  width: number;
  height: number;
}

export interface CropRect {
  /** All values are fractions (0..1) of the original image size. */
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Derivative hook for media. Platforms provide a thumbnail generator today;
 * later image enhancement (contrast, binarisation) plugs in as `derive`.
 */
export interface MediaDerivativeAdapter {
  thumbnail: (
    bytes: Uint8Array,
    mimeType: string,
    crop?: CropRect
  ) => Promise<ThumbnailResult | null>;
  derive?: (
    bytes: Uint8Array,
    mimeType: string,
    operation: { kind: string; options?: Record<string, unknown> }
  ) => Promise<{ bytes: Uint8Array; mimeType: string } | null>;
}

export interface ProjectRef {
  id: string;
  name: string;
  /** What its folder is called, where that is not the project's name. */
  folderName?: string;
  /** Where the project lives; shown to the user. */
  location: "opfs" | "folder";
  updatedAt?: number;
}

/**
 * What keeps a project from being written to the place it is kept: as for
 * a project file (`LinkedFileProblem`), but nothing watches a folder for
 * changes from outside.
 */
export type ProjectWriteProblem = Exclude<LinkedFileProblem, "changed-outside">;

/**
 * For a project whose stored changes reach their place a moment later and
 * can fail on the way (a folder picked in the browser).
 */
export interface ProjectWrites {
  /**
   * Calls back whenever a write fails or succeeds again (`null`). Returns
   * what ends it.
   */
  watch: (
    listener: (problem: ProjectWriteProblem | null) => void
  ) => () => void;
  /** Asks for access again where needed, then writes. Needs a user gesture. */
  retry: () => Promise<void>;
}

export interface OpenProject {
  ref: ProjectRef;
  db: DatabaseAdapter;
  media: MediaStoreAdapter;
  /** Absent where a stored change is on disk at once. */
  writes?: ProjectWrites;
  /**
   * Calls `listener` when another tab or window stored a change in this
   * project; returns what ends it. Absent where nobody else can.
   */
  changes?: (listener: () => void) => () => void;
  /**
   * Calls `listener` with the number of other tabs or windows that have
   * this project open, now and whenever it changes; returns what ends it.
   * Absent where nobody else can.
   */
  visitors?: (listener: (others: number) => void) => () => void;
}

/**
 * What keeps a project file from being renewed. `changed-outside`: the file
 * is not the one the app last wrote, so it was left alone. `not-allowed`:
 * the user has to allow writing first (after a browser restart).
 * `missing`: the file was moved or deleted. `failed`: it is there but could
 * not be written (held by another program, no room left), or the project
 * could not be packed; the next try may well succeed.
 */
export type LinkedFileProblem =
  | "changed-outside"
  | "not-allowed"
  | "missing"
  | "failed";

export type LinkedFileWrite = "written" | LinkedFileProblem;

/** The file on the computer a project in the app's own storage is kept in step with. */
export interface LinkedFile {
  name: string;
  /** What is known to stand in the way before a write is tried. */
  problem: LinkedFileProblem | null;
  /** Whether the app can give the file another name (`rename`). */
  canRename: boolean;
}

/** A place the user chose for a project file, not yet tied to a project. */
export interface LinkedFileChoice {
  name: string;
  linkTo: (projectId: string) => Promise<LinkedFile>;
}

/**
 * Keeps a project that lives in the app's own storage in step with one
 * project file (`.urahn`) at a place the user chose. The app's storage stays
 * the working copy; the file is rewritten as a whole.
 */
export interface LinkedFileAdapter {
  /**
   * Asks where the file should be; `null` when the user cancels. The dialog
   * opens in the folder of the file the project `near` is tied to, if any:
   * the app itself is not told where that is. Needs a user gesture.
   *
   * `owners` are the projects kept in that very file already. The dialog
   * has emptied it by then, so their next write replaces what is there.
   */
  choose: (
    suggestedName: string,
    near?: string
  ) => Promise<{ owners: string[]; place: LinkedFileChoice } | null>;
  /**
   * Lets the user pick a file that is already there, read with the place
   * it lies in, so a project can be tied to it; `null` when cancelled.
   * Tied, the file counts as the app's own until it changes. Needs a user
   * gesture. `near` as in `choose`.
   */
  pick: (
    extensions: readonly string[],
    near?: string
  ) => Promise<{ file: PickedFile; place: LinkedFileChoice } | null>;
  /**
   * Reads the file a project is tied to, with its place as it is now (to
   * tie the project that takes its state); `null` where it cannot be read.
   */
  read: (
    projectId: string
  ) => Promise<{ file: PickedFile; place: LinkedFileChoice } | null>;
  get: (projectId: string) => Promise<LinkedFile | null>;
  /** Asks the user to allow writing again. Needs a user gesture. */
  allow: (projectId: string) => Promise<boolean>;
  /** `bytes` is asked for only once nothing stands in the way of writing. */
  write: (
    projectId: string,
    bytes: () => Promise<Uint8Array>,
    options?: { force?: boolean }
  ) => Promise<LinkedFileWrite>;
  /**
   * Gives the file another name in its folder; `null` where that is not
   * possible, and the file keeps its name then. Needs a user gesture. A
   * file the app may write would be replaced without a question, so a name
   * that another file of the app bears is refused: nobody can tell whether
   * the two lie in the same folder.
   */
  rename: (projectId: string, name: string) => Promise<LinkedFile | null>;
  /** Forgets the link; the file stays where it is. */
  unlink: (projectId: string) => Promise<void>;
}

/** Everything a shell (web, desktop) must provide to host the shared UI. */
export interface UrahnPlatform {
  kind: "web" | "desktop";
  /**
   * Where browser-managed projects are kept. `memory` means nothing
   * survives a reload (e.g. private browsing); absent until known.
   */
  persistence?: "opfs" | "memory";
  /**
   * Whether the browser has promised not to evict this origin's storage on
   * its own (`navigator.storage.persisted()`). Absent where the question
   * does not arise (desktop: projects are ordinary folders).
   */
  storagePersisted?: () => Promise<boolean>;
  files: ArchiveAdapter;
  derivatives: MediaDerivativeAdapter;
  /** True when a local project folder can be opened directly. */
  supportsFolders: boolean;
  listProjects: () => Promise<ProjectRef[]>;
  createProject: (name: string) => Promise<OpenProject>;
  openProject: (ref: ProjectRef) => Promise<OpenProject>;
  /** Creates a project from raw `tree.sqlite` bytes (`.urahn` import). */
  importProject: (name: string, sqlite: Uint8Array) => Promise<OpenProject>;
  /**
   * Opens raw `tree.sqlite` bytes as a database in memory that belongs to
   * no project and is gone when closed: to clean a copy before it is
   * passed on, or to read a `.urahn` file that is merged.
   */
  openDatabaseCopy: (sqlite: Uint8Array) => Promise<DatabaseAdapter>;
  deleteProject: (ref: ProjectRef) => Promise<void>;
  /** Absent where a project cannot be tied to a file (see the adapter). */
  linkedFiles?: LinkedFileAdapter;
  /** Opens (or creates) a `*.urahn/` project folder chosen by the user. */
  openFolder?: (mode: "open" | "create") => Promise<OpenProject | null>;
}
