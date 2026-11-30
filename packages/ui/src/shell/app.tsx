import type { TiliaPlatform } from "@tilia/core";
import { OverlayHost } from "@ui-sdk/react/overlays";
import { Preferences } from "@ui-sdk/react/preferences";
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastTitle,
} from "@ui-sdk/react/toast";
import { useEffect, useState } from "react";

import { initI18n } from "../i18n";
import { initApp, useApp } from "../state/app";
import { mapsPreference, themePreference } from "../state/settings";
import { ProjectShell } from "./project-shell";
import { StartScreen } from "./start-screen";

interface AppProps {
  /** Storage, files and media for the host (web or desktop). */
  platform: TiliaPlatform;
}

const PREFERENCES = [themePreference, mapsPreference];

/** The complete Tilia UI. Each shell mounts it with its own platform. */
export const App = ({ platform }: AppProps) => {
  const [ready, setReady] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const hasProject = useApp((state) => state.phase === "ready");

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
      {hasProject ? <ProjectShell /> : <StartScreen />}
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
