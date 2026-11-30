import type { TiliaPlatform } from "@tilia/core";
import { OverlayHost } from "@ui-sdk/react/overlays";
import { Preferences, usePreference } from "@ui-sdk/react/preferences";
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastTitle,
} from "@ui-sdk/react/toast";
import { Activity, useEffect, useState } from "react";

import { initI18n } from "../i18n";
import { initApp, useApp } from "../state/app";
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

/** The complete Tilia UI. Each shell mounts it with its own platform. */
export const App = ({ platform }: AppProps) => {
  const [ready, setReady] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const hasProject = useApp((state) => state.phase === "ready");
  const { value: welcomeChoice } = usePreference(welcomePreference);
  const welcome = useUi((state) => state.welcome);
  const showWelcome =
    welcome === "open" || (welcome === "auto" && welcomeChoice !== "never");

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
      {/* Hidden, not unmounted: an unsaved edit survives the welcome screen. */}
      <Activity mode={showWelcome ? "hidden" : "visible"}>
        {hasProject ? <ProjectShell /> : <StartScreen />}
      </Activity>
      {showWelcome ? <WelcomeScreen /> : null}
      <OverlayHost />
      <ToastRegion>
        {() => (
          <Toast>
            <div className="flex min-w-0 flex-1 flex-col">
              <ToastTitle />
              <ToastDescription />
            </div>
            <ToastClose aria-label="×" />
          </Toast>
        )}
      </ToastRegion>
    </Preferences>
  );
};
