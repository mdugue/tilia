import type { MouseEvent } from "react";

import { openContextMenu } from "./context-menu";
import { personMenuActions } from "./person-actions";

/**
 * `onContextMenu` handler for anything that stands for a person, or for
 * several selected ones.
 */
export const openPersonMenu = (
  person: string | readonly string[],
  event: MouseEvent
): void => {
  const personIds = typeof person === "string" ? [person] : person;
  openContextMenu(personMenuActions(personIds), event);
};
