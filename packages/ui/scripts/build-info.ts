/*
 * What the build tells the app about itself, so that the settings can say
 * which build is running (`packages/ui/src/lib/build-info.ts`). The web app
 * is published with every change to `main`, so the version alone does not
 * name it: the commit and the day of the build do.
 */

export interface BuildInfoOptions {
  /** The version of the app (`package.json`). */
  version: string;
  /** The commit the build was made from, where the build host names it. */
  commit?: string;
  /** When the build ran; the default is now. */
  builtAt?: Date;
}

/** As long as `git log --oneline` shows it. */
const SHORT_COMMIT = 7;

/** The `define` entry for vite.config.ts: replaces `__URAHN_BUILD__`. */
export const buildInfoDefine = ({
  builtAt = new Date(),
  commit,
  version,
}: BuildInfoOptions): Record<string, string> => ({
  __URAHN_BUILD__: JSON.stringify({
    ...(commit ? { commit: commit.slice(0, SHORT_COMMIT) } : {}),
    day: builtAt.toISOString().slice(0, "yyyy-mm-dd".length),
    version,
  }),
});
