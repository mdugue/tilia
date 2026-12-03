/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Where error reports go; set only for builds that are published. */
  readonly VITE_ERROR_REPORTS_DSN?: string;
  /** The version a report is about; set by the build (vite.config.ts). */
  readonly VITE_URAHN_RELEASE?: string;
}
