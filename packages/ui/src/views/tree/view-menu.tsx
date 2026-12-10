import { Button } from "@ui-sdk/react/button";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import { SlidersHorizontalIcon } from "lucide-react";
import type { ReactNode } from "react";

import { useTranslation } from "../../i18n";
import { useIsMobile } from "../../lib/use-media-query";

/**
 * What a kind of tree shows beyond its person ("Ansicht"): the same menu in
 * every variant that has a choice, in the page header, so the picture keeps
 * the whole page and does not move when the variant changes. A phone has
 * no room for it in the header; there it floats in the top corner.
 */
const ViewMenu = ({ children }: { children: ReactNode }) => {
  const { t } = useTranslation("graph");
  const mobile = useIsMobile();
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            aria-label={mobile ? t("toolbar.options") : undefined}
            data-variant={mobile ? undefined : "ghost"}
          >
            <SlidersHorizontalIcon aria-hidden="true" />
            {mobile ? null : t("toolbar.options")}
          </Button>
        }
      />
      <PopoverContent align="end" sideOffset={8}>
        <PopoverTitle>{t("toolbar.options")}</PopoverTitle>
        <div className="flex flex-col items-start gap-2">{children}</div>
      </PopoverContent>
    </Popover>
  );
};

/** The header's actions with the view menu in front of them. */
export const withViewMenu = (
  options: ReactNode,
  actions: ReactNode,
  mobile: boolean
): ReactNode =>
  mobile ? (
    actions
  ) : (
    <>
      <ViewMenu>{options}</ViewMenu>
      {actions}
    </>
  );

/** The view menu on a phone: in the corner above the picture. */
export const FloatingViewMenu = ({ children }: { children: ReactNode }) =>
  useIsMobile() ? (
    <div
      className="absolute end-3 top-3 z-10 flex gap-2"
      data-slot="tree-actions"
    >
      <ViewMenu>{children}</ViewMenu>
    </div>
  ) : null;
