/** Which build of Urahn is running, as the build wrote it in (`packages/ui/scripts/build-info.ts`). */
export interface BuildInfo {
  /** The version of the last release this build is based on, e.g. `0.4.0`. */
  version: string;
  /** The first seven characters of the commit, where the build host named it. */
  commit?: string;
  /** The day of the build, `yyyy-mm-dd`. */
  day: string;
}

declare const __URAHN_BUILD__: BuildInfo | undefined;

/** Absent where no build wrote it in: tests, and tools that load the code. */
export const buildInfo: BuildInfo | undefined =
  // An undeclared name throws where it is read; `typeof` does not.
  // oxlint-disable-next-line unicorn/no-typeof-undefined
  typeof __URAHN_BUILD__ === "undefined" ? undefined : __URAHN_BUILD__;

/**
 * One line to paste into a mail about a problem, the same in every
 * language: `Urahn 0.4.0 · a1b2c3d · 2026-12-13 · web`.
 */
export const buildLine = (info: BuildInfo, kind: "web" | "desktop"): string =>
  `Urahn ${[info.version, info.commit, info.day, kind]
    .filter((part) => part !== undefined)
    .join(" · ")}`;
