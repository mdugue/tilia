import { Preferences } from "@ui-sdk/react/preferences";
import {
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastTitle,
} from "@ui-sdk/react/toast";
import { KnownProblemError } from "@urahn/core";
import type { UrahnPlatform } from "@urahn/core";
import { LoaderCircleIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { initI18n } from "../i18n";
import { reportError } from "../lib/error-reports";
import { knownProblemOf } from "../lib/problem";
import { reportFailure, run } from "../lib/run";
import { watchTouchHover } from "../lib/touch-hover";
import { initApp, openFolder, useApp } from "../state/app";
import { watchLinkedFile } from "../state/linked-file";
import { watchOtherTabs } from "../state/other-tabs";
import { watchPreviewFeatures } from "../state/preview-features";
import { watchProjectWrites } from "../state/project-writes";
import { RouteProvider } from "../state/router";
import {
  errorReportsPreference,
  mapsPreference,
  themePreference,
  welcomePreference,
} from "../state/settings";
import { ConfirmDialog } from "./confirm-dialog";
import { CrashBoundary, StartProblem } from "./problem-page";
import { ProjectShell } from "./project-shell";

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
  const hasProject = useApp((state) => state.project !== null);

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

  // The project that was open last did not open this time: say so once.
  useEffect(() => {
    if (!ready) {
      return;
    }
    const { missedProject } = useApp.getState();
    if (missedProject) {
      useApp.setState({ missedProject: null });
      reportFailure(
        knownProblemOf(missedProject.error) ??
          new KnownProblemError("project-unavailable", {
            cause: missedProject.error,
            params: { name: missedProject.name },
          })
      );
    }
  }, [ready]);
  // Projects kept in step with a file on the computer: see `linked-file.ts`.
  useEffect(() => (ready ? watchLinkedFile() : undefined), [ready]);
  // A folder picked in the browser that can no longer be written.
  useEffect(() => (ready ? watchProjectWrites() : undefined), [ready]);
  // What another tab of the browser stores in the same project.
  useEffect(() => (ready ? watchOtherTabs() : undefined), [ready]);
  // A preview feature switched in another tab.
  useEffect(watchPreviewFeatures, []);
  // A finger does not hover: see `touch-hover.ts`.
  useEffect(watchTouchHover, []);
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
    // Where no project can be made in the usual place, one in a folder
    // elsewhere lets the app start after all.
    const toFolder = platform.supportsFolders
      ? (mode: "open" | "create") => {
          void run(async () => {
            if (await openFolder(mode)) {
              setFailure(null);
              setReady(true);
            }
          });
        }
      : undefined;
    return <StartProblem error={failure.error} onFolder={toFolder} />;
  }
  if (!ready) {
    return null;
  }
  return (
    <CrashBoundary>
      <Preferences preferences={PREFERENCES}>
        <RouteProvider>{hasProject ? <ProjectShell /> : null}</RouteProvider>
        <ConfirmDialog />
        <ToastRegion>
          {(item) => {
            const loading = item.type === "loading";
            return (
              <Toast>
                {loading ? (
                  <LoaderCircleIcon
                    aria-hidden="true"
                    className="text-muted-foreground size-4"
                    data-slot="spinner"
                  />
                ) : null}
                <div className="flex min-w-0 flex-1 flex-col">
                  <ToastTitle />
                  <ToastDescription />
                </div>
                {item.action ? <ToastAction /> : null}
                {loading ? null : <ToastClose aria-label="×" />}
              </Toast>
            );
          }}
        </ToastRegion>
      </Preferences>
    </CrashBoundary>
  );
};
