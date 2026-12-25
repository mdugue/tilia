import type { Groups } from "../poster/everyone/groups";
import { layoutGroups } from "./layout";
import type { Everyone } from "./layout";

export interface EveryoneTask {
  groups: Groups;
  shape: number;
}

/** The part of the dedicated worker scope this file uses. */
interface EveryoneScope {
  onmessage: ((event: MessageEvent<EveryoneTask>) => void) | null;
  postMessage: (message: Everyone) => void;
}

// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the DOM lib types `self` as Window; in a worker it is the worker scope
const scope = globalThis as unknown as EveryoneScope;

// oxlint-disable-next-line unicorn/prefer-add-event-listener -- the one handler of this worker
scope.onmessage = ({ data }) => {
  // oxlint-disable-next-line unicorn/require-post-message-target-origin -- a worker scope's postMessage has no target origin
  scope.postMessage(layoutGroups(data.groups, data.shape));
};
