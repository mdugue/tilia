import { useApp } from "../state/app";
import { storageKindOf } from "../state/storage";
import { reloadAfresh } from "./reload-afresh";

/**
 * Loads the app anew because a part of it is gone after an update, unless
 * that would lose the open project: one kept only in memory (a private
 * window where the browser keeps nothing) is gone with the page. Then the
 * failure goes on to the crash page, whose "Neu laden" is the user's own
 * choice. Says whether the page is being loaded anew.
 */
export const reloadAfterUpdate = (): boolean => {
  const state = useApp.getState();
  if (state.project !== null && storageKindOf(state.platform) === "memory") {
    return false;
  }
  void reloadAfresh();
  return true;
};
