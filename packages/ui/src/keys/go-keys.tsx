import { useShortcut } from "@ui-sdk/react/shortcuts";

import { useTranslation } from "../i18n";
import { isDrafting } from "../state/app";
import { navigate, registerRoute } from "../state/router";
import type { Route, ViewName } from "../state/router";
import type { CommandId } from "./catalog";
import {
  endGo,
  GO_SCOPE,
  startGo,
  useCharacterKeys,
  useCommand,
  useGoPending,
  useKeyHint,
} from "./commands";

interface GoPlace {
  command: CommandId;
  to: Route;
}

/**
 * "G, then …": where each second key leads, in the order of the sidebar.
 * Persons and families are the two lists of "Familie", each one key away.
 */
export const GO_TARGETS: readonly GoPlace[] = [
  { command: "go.overview", to: { view: "overview" } },
  { command: "go.family", to: { view: "family" } },
  { command: "go.persons", to: registerRoute("persons") },
  { command: "go.families", to: registerRoute("families") },
  { command: "go.places", to: { view: "places" } },
  { command: "go.sources", to: { view: "sources" } },
  { command: "go.media", to: { view: "media" } },
  { command: "go.kinship", to: { view: "kinship" } },
  { command: "go.numbers", to: { view: "numbers" } },
  { command: "go.sanity", to: { view: "sanity" } },
  { command: "go.settings", to: { view: "settings" } },
];

/** The keys that lead to a section of the sidebar. */
export const GO_COMMAND: ReadonlyMap<ViewName, CommandId> = new Map(
  GO_TARGETS.flatMap(({ command, to }) =>
    "mode" in to ? [] : [[to.view, command] as const]
  )
);

const GoTarget = ({ command, to }: GoPlace) => {
  useCommand(command, () => {
    navigate(to);
  });
  return null;
};

/** The second key of a sequence alone, as the bar shows it after G. */
const GoKey = ({ command }: { command: CommandId }) => {
  const last = useKeyHint(command).presses.at(-1);
  return last === undefined ? null : (
    <span data-slot="keys">
      <kbd>{last}</kbd>
    </span>
  );
};

/**
 * While G waits for its second key: a small bar at the foot of the window
 * that says which keys lead where (as "which-key" does in editors). Whoever
 * knows them is faster than the bar and never sees it for long.
 */
const GoBar = () => {
  const { t } = useTranslation("shell");
  const pending = useGoPending((state) => state.pending);
  if (!pending) {
    return null;
  }
  return (
    <output
      aria-label={t("keys.goBar")}
      className="urahn-go-bar"
      data-slot="go-bar"
    >
      <span className="font-semibold">{t("keys.goBar")}</span>
      {GO_TARGETS.map(({ command }) => (
        <span className="inline-flex items-center gap-1.5" key={command}>
          <GoKey command={command} />
          {t(`commands.${command}`)}
        </span>
      ))}
    </output>
  );
};

/** The keys "G, then …" for the whole project, and the bar that explains them. */
export const GoKeys = () => {
  const characterKeys = useCharacterKeys();
  const pending = useGoPending((state) => state.pending);
  // While a page is edited, G rests: a letter typed while the focus is on
  // a button instead of a field must not lead away from the work. The
  // page is left on purpose: with a button, a link or Escape.
  useShortcut(characterKeys ? "g" : null, startGo, {
    when: () => !(useGoPending.getState().pending || isDrafting()),
  });
  useShortcut(pending ? "escape" : null, endGo, {
    allowInInput: true,
    scope: GO_SCOPE,
  });
  return (
    <>
      {GO_TARGETS.map((target) => (
        <GoTarget key={target.command} {...target} />
      ))}
      <GoBar />
    </>
  );
};
