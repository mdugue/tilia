/**
 * The slices of the Tauri APIs the adapters use. Adapters receive them as
 * parameters so the logic is testable without a webview (see `tauri.ts` for
 * the real bindings).
 */

export interface FsEntry {
  name: string;
  isDirectory: boolean;
  isFile: boolean;
}

export interface FsApi {
  exists: (path: string) => Promise<boolean>;
  mkdir: (path: string, options?: { recursive?: boolean }) => Promise<void>;
  readDir: (path: string) => Promise<FsEntry[]>;
  readFile: (path: string) => Promise<Uint8Array>;
  readTextFile: (path: string) => Promise<string>;
  remove: (path: string, options?: { recursive?: boolean }) => Promise<void>;
  stat: (path: string) => Promise<{ mtime: Date | null }>;
  writeFile: (path: string, data: Uint8Array) => Promise<void>;
  writeTextFile: (path: string, data: string) => Promise<void>;
}

export interface DialogFilter {
  name: string;
  extensions: string[];
}

export interface DialogApi {
  open: (options: {
    title?: string;
    directory?: boolean;
    multiple?: boolean;
    recursive?: boolean;
    filters?: DialogFilter[];
  }) => Promise<string | string[] | null>;
  save: (options: {
    title?: string;
    defaultPath?: string;
    filters?: DialogFilter[];
  }) => Promise<string | null>;
}

export interface PathApi {
  /** Platform path separator; only callable inside the Tauri webview. */
  separator: () => string;
  documentDir: () => Promise<string>;
  appConfigDir: () => Promise<string>;
}

/** `invoke` from `@tauri-apps/api/core`, reduced to what the adapters need. */
export type Invoke = (
  command: string,
  /** A `Uint8Array` is sent as the raw request body. */
  args?: Record<string, unknown> | Uint8Array,
  options?: { headers: Record<string, string> }
) => Promise<unknown>;

/** Texts the adapters show themselves, in the user's language. */
export type DesktopText = (
  key:
    | "cannotCreate"
    | "createFolderTitle"
    | "kindGedcom"
    | "kindGedzip"
    | "kindProject"
    | "kindTree"
    | "missing"
    | "notProject"
    | "openFolderTitle",
  folder?: string
) => string;

export interface DesktopDeps {
  dialog: DialogApi;
  text: DesktopText;
  fs: FsApi;
  invoke: Invoke;
  path: PathApi;
}
