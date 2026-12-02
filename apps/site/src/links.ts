/** Where the site points to. One place, so a move changes one line. */

export const SITE_ORIGIN = "https://urahn.app";
export const WEB_APP_URL = "https://app.urahn.app";

/** Public repository that only holds the installers (see docs/RELEASING.md). */
export const RELEASES_URL = "https://github.com/mdugue/urahn-releases/releases";

/**
 * The release workflow uploads the installers under these names, so the
 * links always lead to the newest release.
 */
export const DOWNLOADS = {
  mac: `${RELEASES_URL}/latest/download/Urahn_macOS_universal.dmg`,
  windows: `${RELEASES_URL}/latest/download/Urahn_Windows_x64-setup.exe`,
} as const;

export type DownloadSystem = keyof typeof DOWNLOADS;
