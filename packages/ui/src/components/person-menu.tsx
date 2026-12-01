import type { MouseEvent } from "react";

import { openContextMenu } from "./context-menu";
import { personMenuActions } from "./person-actions";

/** `onContextMenu` handler for anything that stands for a person. */
export const openPersonMenu = (personId: string, event: MouseEvent): void => {
  openContextMenu(personMenuActions(personId), event);
};
