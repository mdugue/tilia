import { Button } from "@ui-sdk/react/button";
import { ChevronLeftIcon, ChevronRightIcon, PanelLeftIcon } from "lucide-react";

import { useTranslation } from "../i18n";
import { toggleSidebar } from "../shell/sidebar-layout";
import { goBack, goForward, useHistoryPosition } from "../state/router";

/**
 * The sidebar switch, then back and forward through the pages visited, like
 * a browser's or Finder's toolbar buttons. Needed because the desktop app and an installed PWA have
 * no browser chrome. Phones use the page's own back arrow instead.
 */
export const HistoryButtons = () => {
  const { t } = useTranslation("shell");
  const { canGoBack, canGoForward } = useHistoryPosition();
  return (
    <div className="hidden shrink-0 items-center md:flex" data-no-drag>
      {/* Always in the same place, so a hidden sidebar is one press away. */}
      <Button
        aria-keyshortcuts="Meta+B Control+B"
        aria-label={t("sidebar.toggle")}
        data-sidebar-toggle=""
        data-variant="ghost"
        onClick={toggleSidebar}
        title={t("sidebar.toggle")}
      >
        <PanelLeftIcon aria-hidden="true" />
      </Button>
      <Button
        aria-label={t("nav.back")}
        data-variant="ghost"
        disabled={!canGoBack}
        onClick={goBack}
      >
        <ChevronLeftIcon aria-hidden="true" />
      </Button>
      <Button
        aria-label={t("nav.forward")}
        data-variant="ghost"
        disabled={!canGoForward}
        onClick={goForward}
      >
        <ChevronRightIcon aria-hidden="true" />
      </Button>
    </div>
  );
};
