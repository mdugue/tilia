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
import { initApp, openAddressed, openFolder, useApp } from "../state/app";
import { watchLinkedFile } from "../state/linked-file";
import { watchOtherTabs } from "../state/other-tabs";
import { watchProjectWrites } from "../state/project-writes";
import { openTreesWith, RouteProvider } from "../state/router";
import {
  errorReportsPreference,
  mapsPreference,
  themePreference,
  welcomePreference,
} from "../state/settings";
import { ConfirmDialog } from "./confirm-dialog";
import { CrashBoundary, StartProblem, StartStalled } from "./problem-page";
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

/**
 * How long a start may take before the window says so. A large family on a
 * slow phone opens in a few seconds; this is well past that.
 */
const START_STALLED_MS = 8000;

/** A start that did not finish in time; reported by its name alone. */
class StartStalledError extends Error {
  override name = "StartStalledError";
}

/** The complete Urahn UI. Each shell mounts it with its own platform. */
export const App = ({ platform }: AppProps) => {
  const [ready, setReady] = useState(false);
  const [failure, setFailure] = useState<{ error: unknown } | null>(null);
  const [stalled, setStalled] = useState(false);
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
        reportError(error, "start");
        setFailure({ error });
      }
    };
    void start();
    return () => {
      cancelled = true;
    };
  }, [platform]);

  // A start that hangs would leave the window empty: say so instead.
  const starting = !ready && !failure;
  useEffect(() => {
    const timer = starting
      ? setTimeout(() => {
          setStalled(true);
          reportError(
            new StartStalledError("The start did not finish."),
            "start"
          );
        }, START_STALLED_MS)
      : null;
    return () => {
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [starting]);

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
  // Back, or a link, into another project than the open one.
  useEffect(() => {
    openTreesWith(
      async (id) => (await run(async () => await openAddressed(id))) === true
    );
  }, []);
  // Projects kept in step with a file on the computer: see `linked-file.ts`.
  useEffect(() => (ready ? watchLinkedFile() : undefined), [ready]);
  // A folder picked in the browser that can no longer be written.
  useEffect(() => (ready ? watchProjectWrites() : undefined), [ready]);
  // What another tab of the browser stores in the same project.
  useEffect(() => (ready ? watchOtherTabs() : undefined), [ready]);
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
    return stalled ? <StartStalled /> : null;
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
