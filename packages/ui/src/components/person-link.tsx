import { HoverCardTrigger } from "@ui-sdk/react/hover-card";
import type { MouseEvent } from "react";

import { useLabels } from "../lib/labels";
import { markRootPlace } from "../views/tree/root";
import { endPreview, personCard } from "./person-card";
import { openPersonMenu } from "./person-menu";

/**
 * What makes something in a picture the link of a person: their name read
 * out, the preview of the pointer, the menu, and the mark by which the keys
 * and the glides find them.
 */
export const usePersonLink = (
  personId: string,
  href: string,
  isRoot: boolean
) => {
  const labels = useLabels();
  const name = labels.person(personId);
  const dates = labels.lifespan(personId);
  /** What brings up their preview. */
  const card = { controller: personCard, href, payload: personId };
  return {
    card,
    dates,
    link: {
      "aria-current": isRoot ? ("true" as const) : undefined,
      "aria-label": [name, dates].filter(Boolean).join(", "),
      "data-person-id": personId,
      draggable: false,
      onClick: (event: MouseEvent) => {
        endPreview(event);
        if (isRoot) {
          markRootPlace(personId);
        }
      },
      onContextMenu: (event: MouseEvent) => {
        openPersonMenu(personId, event);
      },
    },
    name,
    /** The link itself, for an item of a canvas or a map to be drawn as. */
    trigger: <HoverCardTrigger {...card} />,
  };
};
