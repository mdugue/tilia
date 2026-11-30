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
  /** Serialises the whole database file (used by the `.tilia` archive). */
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

/** File exchange with the user: open/save `.tilia`, `.ged`, `.gdz`, media. */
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
  /** Where the project lives; shown to the user. */
  location: "opfs" | "folder";
  updatedAt?: number;
}

export interface OpenProject {
  ref: ProjectRef;
  db: DatabaseAdapter;
  media: MediaStoreAdapter;
}

/** Everything a shell (web, desktop) must provide to host the shared UI. */
export interface TiliaPlatform {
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
  /** Creates a project from raw `tree.sqlite` bytes (`.tilia` import). */
  importProject: (name: string, sqlite: Uint8Array) => Promise<OpenProject>;
  deleteProject: (ref: ProjectRef) => Promise<void>;
  /** Opens (or creates) a `*.tilia/` project folder chosen by the user. */
  openFolder?: (mode: "open" | "create") => Promise<OpenProject | null>;
}
