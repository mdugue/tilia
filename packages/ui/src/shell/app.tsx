import { Preferences } from "@ui-sdk/react/preferences";
import {
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastTitle,
} from "@ui-sdk/react/toast";
import type { UrahnPlatform } from "@urahn/core";
import { Activity, useEffect, useState } from "react";

import { initI18n } from "../i18n";
import { reportError } from "../lib/error-reports";
import { knownProblemOf } from "../lib/problem";
import { reportFailure } from "../lib/run";
import { initApp, useApp } from "../state/app";
import { watchLinkedFile } from "../state/linked-file";
import { watchProjectWrites } from "../state/project-writes";
import { RouteProvider } from "../state/router";
import {
  errorReportsPreference,
  mapsPreference,
  themePreference,
  welcomePreference,
} from "../state/settings";
import { useUi } from "../state/ui";
import { ConfirmDialog } from "./confirm-dialog";
import { CrashBoundary, StartProblem } from "./problem-page";
import { ProjectShell } from "./project-shell";
import { StartScreen } from "./start-screen";
import { WelcomeScreen } from "./welcome-screen";

interface AppProps {
  /** Storage, files and media for the host (web or desktop). */
  platform: UrahnPlatform;
}

const PREFERENCES = [
  themePreference,
  mapsPreference,
  welcomePreference,
  errorReportsPreference,
];

/** The complete Urahn UI. Each shell mounts it with its own platform. */
export const App = ({ platform }: AppProps) => {
  const [ready, setReady] = useState(false);
  const [failure, setFailure] = useState<{ error: unknown } | null>(null);
  const hasProject = useApp((state) => state.phase === "ready");
  const showWelcome = useUi((state) => state.welcomeOpen);

  useEffect(() => {
    let cancelled = false;
    const start = async () => {
      try {
        await initI18n();
        await initApp(platform);
        if (!cancelled) {
          setReady(true);
        }
      } catch (error) {
        reportError(error);
        setFailure({ error });
      }
    };
    void start();
    return () => {
      cancelled = true;
    };
  }, [platform]);

  // Projects kept in step with a file on the computer: see `linked-file.ts`.
  useEffect(() => (ready ? watchLinkedFile() : undefined), [ready]);
  // A folder picked in the browser that can no longer be written.
  useEffect(() => (ready ? watchProjectWrites() : undefined), [ready]);
  useEffect(() => {
    // Work nobody waited for: a cause the app knows is still said.
    const onRejection = (event: PromiseRejectionEvent): void => {
      const known = knownProblemOf(event.reason);
      if (known) {
        event.preventDefault();
        reportFailure(known);
      }
    };
    globalThis.addEventListener("unhandledrejection", onRejection);
    return () => {
      globalThis.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  if (failure) {
    return <StartProblem error={failure.error} />;
  }
  if (!ready) {
    return null;
  }
  return (
    <CrashBoundary>
      <Preferences preferences={PREFERENCES}>
        <RouteProvider>
          {/* Hidden, not unmounted: an unsaved edit survives the welcome screen. */}
          <Activity mode={showWelcome ? "hidden" : "visible"}>
            {hasProject ? <ProjectShell /> : <StartScreen />}
          </Activity>
        </RouteProvider>
        {showWelcome ? <WelcomeScreen /> : null}
        <ConfirmDialog />
        <ToastRegion>
          {(item) => (
            <Toast>
              <div className="flex min-w-0 flex-1 flex-col">
                <ToastTitle />
                <ToastDescription />
              </div>
              {item.action ? <ToastAction /> : null}
              <ToastClose aria-label="×" />
            </Toast>
          )}
        </ToastRegion>
      </Preferences>
    </CrashBoundary>
  );
};
