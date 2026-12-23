import { ChevronLeftIcon, ChevronRightIcon, PanelLeftIcon } from "lucide-react";

import { useTranslation } from "../i18n";
import { toggleSidebar } from "../shell/sidebar-layout";
import { goBack, goForward, useHistoryPosition } from "../state/router";
import { IconButton } from "./icon-button";

/**
 * The sidebar switch, then back and forward through the pages visited, like
 * Finder's toolbar buttons. A browser tab has both beside its address, so
 * there the two stay away (`data-slot="history-steps"` in styles.css): they
 * are for the desktop app and an installed web app, which have no bar of a
 * browser. In a phone's frame the page's own back arrow stands instead.
 */
export const HistoryButtons = () => {
  const { t } = useTranslation("shell");
  const { canGoBack, canGoForward } = useHistoryPosition();
  return (
    <div
      className="hidden shrink-0 items-center in-data-app-frame:flex"
      data-no-drag
    >
      {/* Always in the same place, so a hidden sidebar is one press away. */}
      <IconButton
        command="app.sidebar"
        label={t("sidebar.toggle")}
        onClick={toggleSidebar}
      >
        <PanelLeftIcon aria-hidden="true" />
      </IconButton>
      <div data-slot="history-steps">
        <IconButton
          disabled={!canGoBack}
          label={t("nav.back")}
          onClick={goBack}
        >
          <ChevronLeftIcon aria-hidden="true" />
        </IconButton>
        <IconButton
          disabled={!canGoForward}
          label={t("nav.forward")}
          onClick={goForward}
        >
          <ChevronRightIcon aria-hidden="true" />
        </IconButton>
      </div>
    </div>
  );
};
