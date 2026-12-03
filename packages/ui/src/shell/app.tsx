import type { TiliaPlatform } from "@tilia/core";
import { OverlayHost } from "@ui-sdk/react/overlays";
import { Preferences } from "@ui-sdk/react/preferences";
import {
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastTitle,
} from "@ui-sdk/react/toast";
import { Activity, useEffect, useState } from "react";

import { initI18n } from "../i18n";
import { initApp, useApp } from "../state/app";
import { watchLinkedFile } from "../state/linked-file";
import { RouteProvider } from "../state/router";
import {
  mapsPreference,
  themePreference,
  welcomePreference,
} from "../state/settings";
import { useUi } from "../state/ui";
import { ProjectShell } from "./project-shell";
import { StartScreen } from "./start-screen";
import { WelcomeScreen } from "./welcome-screen";

interface AppProps {
  /** Storage, files and media for the host (web or desktop). */
  platform: TiliaPlatform;
}

const PREFERENCES = [themePreference, mapsPreference, welcomePreference];

/** The complete Urahn UI. Each shell mounts it with its own platform. */
export const App = ({ platform }: AppProps) => {
  const [ready, setReady] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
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
        setFailure(error instanceof Error ? error.message : String(error));
      }
    };
    void start();
    return () => {
      cancelled = true;
    };
  }, [platform]);

  // Projects kept in step with a file on the computer: see `linked-file.ts`.
  useEffect(() => (ready ? watchLinkedFile() : undefined), [ready]);

  if (failure) {
    return (
      <p className="text-destructive p-6" role="alert">
        {failure}
      </p>
    );
  }
  if (!ready) {
    return null;
  }
  return (
    <Preferences preferences={PREFERENCES}>
      <RouteProvider>
        {/* Hidden, not unmounted: an unsaved edit survives the welcome screen. */}
        <Activity mode={showWelcome ? "hidden" : "visible"}>
          {hasProject ? <ProjectShell /> : <StartScreen />}
        </Activity>
      </RouteProvider>
      {showWelcome ? <WelcomeScreen /> : null}
      <OverlayHost />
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
  );
};
