import { sentryVitePlugin } from "@sentry/vite-plugin";

/*
 * What the build does for error reports (D-67): it names the version a
 * report is about, and it hands Sentry the source maps, so that a report
 * names a place in our code and not in the shrunk bundle.
 *
 * The source maps go to Sentry only; none stays in the build, so nobody
 * downloads them from the app. This needs `SENTRY_AUTH_TOKEN`, which only
 * the builds that are published have (Vercel production, the release
 * workflow). Without it the plugin does nothing at all.
 */

export interface ErrorReportBuildOptions {
  /** The version of the app (`package.json`). */
  version: string;
  /** The commit, where one build per commit is published (the web app). */
  commit?: string;
}

const SHORT_COMMIT = 12;

/** The name a report and its source maps share, e.g. `urahn@0.1.1+a1b2c3d4e5f6`. */
export const releaseName = ({
  commit,
  version,
}: ErrorReportBuildOptions): string =>
  commit
    ? `urahn@${version}+${commit.slice(0, SHORT_COMMIT)}`
    : `urahn@${version}`;

type Plugins = ReturnType<typeof sentryVitePlugin>;

export const errorReportsPlugin = (
  options: ErrorReportBuildOptions
): Plugins => {
  const authToken = process.env.SENTRY_AUTH_TOKEN;
  if (!authToken) {
    return [];
  }
  return sentryVitePlugin({
    authToken,
    org: "manuel-dugue",
    project: "urahn",
    release: {
      // The app names its version itself (`VITE_URAHN_RELEASE`).
      inject: false,
      name: releaseName(options),
      setCommits: false,
    },
    sourcemaps: { delete: true },
    // The plugin would otherwise report on itself to Sentry.
    telemetry: false,
    url: "https://de.sentry.io/",
  });
};
