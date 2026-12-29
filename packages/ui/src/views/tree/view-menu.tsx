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
const ViewMenu = ({
  mobile,
  children,
}: {
  mobile: boolean;
  children: ReactNode;
}) => {
  const { t } = useTranslation("graph");
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            aria-label={mobile ? t("toolbar.options") : undefined}
            data-variant={mobile ? undefined : "ghost"}
          >
            <SlidersHorizontalIcon aria-hidden="true" />
            {mobile ? null : <span>{t("toolbar.options")}</span>}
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

/**
 * Places the view menu: in front of the header's `actions`, or on a phone
 * as `floating`, which the variant puts above its picture. Without a choice
 * there is no menu.
 */
export const useViewMenu = (
  options: ReactNode,
  actions: ReactNode
): { actions: ReactNode; floating: ReactNode } => {
  const mobile = useIsMobile();
  if (!options) {
    return { actions, floating: null };
  }
  const menu = <ViewMenu mobile={mobile}>{options}</ViewMenu>;
  if (!mobile) {
    return {
      actions: (
        <>
          {menu}
          {actions}
        </>
      ),
      floating: null,
    };
  }
  return {
    actions,
    floating: (
      <div
        className="absolute end-3 top-3 z-10 flex gap-2"
        data-slot="tree-actions"
      >
        {menu}
      </div>
    ),
  };
};
