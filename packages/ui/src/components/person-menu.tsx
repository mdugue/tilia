import {
  createMenuController,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
} from "@ui-sdk/react/menu";
import type { MouseEvent } from "react";

import { getNativeBridge } from "../shell/native-bridge";
import type { NativeMenuEntry } from "../shell/native-bridge";
import { personMenuActions } from "./person-actions";
import type { PersonAction } from "./person-actions";

const personMenu = createMenuController<string>();

const toNativeEntries = (actions: readonly PersonAction[]): NativeMenuEntry[] =>
  actions.flatMap((action): NativeMenuEntry[] => {
    const entry: NativeMenuEntry = {
      disabled: action.disabled,
      id: action.id,
      label: action.label,
      run: action.run,
      type: "item",
    };
    return action.destructive ? [{ type: "separator" }, entry] : [entry];
  });

/** Where the menu opens: at the pointer, or below the element for the keyboard. */
const menuPoint = (
  event: MouseEvent<HTMLElement>
): { x: number; y: number } => {
  if (event.clientX !== 0 || event.clientY !== 0) {
    return { x: event.clientX, y: event.clientY };
  }
  const box = event.currentTarget.getBoundingClientRect();
  return { x: box.left, y: box.bottom };
};

/**
 * `onContextMenu` handler for anything that stands for a person. A native
 * shell shows a system menu; in the browser the one `PersonMenu` opens.
 */
export const openPersonMenu = (
  personId: string,
  event: MouseEvent<HTMLElement>
): void => {
  event.preventDefault();
  event.stopPropagation();
  const at = menuPoint(event);
  const native = getNativeBridge().contextMenu;
  if (native) {
    native(toNativeEntries(personMenuActions(personId)), at);
    return;
  }
  void personMenu.open({ anchor: at, payload: personId });
};

const PersonMenuItems = ({ personId }: { personId: string }) =>
  personMenuActions(personId).flatMap((action) => {
    const tone = action.destructive ? "text-destructive" : undefined;
    return [
      action.destructive ? <MenuSeparator key="separator" /> : null,
      <MenuItem
        disabled={action.disabled}
        key={action.id}
        onSelect={() => {
          action.run();
        }}
        value={action.id}
      >
        {action.icon ? (
          <action.icon aria-hidden="true" className={tone} />
        ) : null}
        <span className={tone}>{action.label}</span>
      </MenuItem>,
    ];
  });

/** The context menu for persons. Mounted once in the project shell. */
export const PersonMenu = () => (
  <Menu controller={personMenu}>
    <MenuContent<string>>
      {(state) =>
        state.payload ? <PersonMenuItems personId={state.payload} /> : null
      }
    </MenuContent>
  </Menu>
);
