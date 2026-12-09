import { isApple } from "@ui-sdk/core/renderer";
import {
  createDialogController,
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { Input } from "@ui-sdk/react/input";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { normalizeName } from "@urahn/core";
import { useState } from "react";

import { useTranslation } from "../i18n";
import {
  COMMAND_IDS,
  GROUP_ORDER,
  keysOf,
  PAGE_GROUPS,
  specOf,
} from "../keys/catalog";
import type { CommandGroup, CommandId } from "../keys/catalog";
import {
  useCharacterKeys,
  useCommand,
  useLiveCommands,
  useModifierName,
} from "../keys/commands";
import { liveKeys } from "../keys/format";
import { Keys } from "../keys/keys";
import { searchWords } from "../lib/search";
import { characterKeysPreference } from "../state/settings";

/** A command the page offered when the overview opened, with its own words. */
interface PageCommand {
  id: CommandId;
  label: string;
}

const shortcutHelp = createDialogController<PageCommand[]>();

/**
 * What the page offers right now. Read before the dialog opens: under a
 * modal the page's commands rest, and its header labels say most.
 */
const pageCommands = (): PageCommand[] => {
  const seen = new Map<CommandId, PageCommand>();
  for (const entry of useLiveCommands.getState().live.values()) {
    const id = entry.command;
    if (id !== undefined && PAGE_GROUPS.has(specOf(id).group)) {
      seen.set(id, { id, label: entry.label });
    }
  }
  return [...seen.values()];
};

/** Opens the overview of the shortcuts, the page's own ones first. */
export const openShortcutHelp = (): void => {
  void shortcutHelp.open({ payload: pageCommands() });
};

const inDesktopApp = (): boolean =>
  document.documentElement.dataset.shell === "desktop";

const shown = (group: CommandGroup): boolean =>
  group !== "desktop" || inDesktopApp();

interface Row {
  id: CommandId;
  label: string;
}

/** The groups of the overview and their rows, as far as their keys are live. */
const useGroups = (
  page: readonly PageCommand[],
  query: string
): { group: CommandGroup; rows: Row[] }[] => {
  const { t } = useTranslation("shell");
  const characterKeys = useCharacterKeys();
  const apple = isApple();
  const words = searchWords(query);
  const pageLabel = new Map(page.map((entry) => [entry.id, entry.label]));
  const rowsOf = (group: CommandGroup): Row[] =>
    COMMAND_IDS.filter((id) => specOf(id).group === group)
      .filter((id) => !PAGE_GROUPS.has(group) || pageLabel.has(id))
      .filter((id) => liveKeys(keysOf(id, apple), characterKeys).length > 0)
      .map((id) => ({ id, label: pageLabel.get(id) ?? t(`commands.${id}`) }))
      .filter((row) => {
        const text = normalizeName(row.label);
        return words.every((word) => text.includes(word));
      });
  return GROUP_ORDER.filter(shown)
    .map((group) => ({ group, rows: rowsOf(group) }))
    .filter((entry) => entry.rows.length > 0);
};

const ShortcutRow = ({ row }: { row: Row }) => (
  <div className="flex min-h-7 items-center justify-between gap-6">
    <dt>{row.label}</dt>
    <dd className="m-0">
      <Keys command={row.id} />
    </dd>
  </div>
);

/**
 * How to see every key in place, and the setting for keys that act alone
 * (WCAG 2.1.4), right where they are listed.
 */
const CharacterKeysSwitch = () => {
  const { t } = useTranslation("shell");
  const on = useCharacterKeys();
  const key = useModifierName();
  return (
    <div className="border-border flex flex-col gap-1 border-t pt-3 text-sm">
      <p className="text-muted-foreground m-0 mb-2 text-xs">
        {t("shortcuts.reveal", { key })}
      </p>
      <label className="flex items-center justify-between gap-3">
        {t("shortcuts.characterKeys")}
        <Switch
          checked={on}
          onCheckedChange={(next: boolean) => {
            characterKeysPreference.set(next ? "on" : "off");
          }}
        >
          <SwitchThumb />
        </Switch>
      </label>
      <p className="text-muted-foreground m-0 text-xs">
        {t("shortcuts.characterKeysHint", { key })}
      </p>
    </div>
  );
};

const HelpBody = ({ page }: { page: readonly PageCommand[] }) => {
  const { t } = useTranslation("shell");
  const [query, setQuery] = useState("");
  const groups = useGroups(page, query);
  return (
    <>
      <DialogTitle>{t("shortcuts.title")}</DialogTitle>
      <Input
        aria-label={t("shortcuts.search")}
        onChange={(event) => {
          setQuery(event.currentTarget.value);
        }}
        placeholder={t("shortcuts.search")}
        type="search"
        value={query}
      />
      <div className="urahn-scroll -mx-1 flex max-h-[min(30rem,60dvh)] flex-col gap-4 px-1 text-sm">
        {groups.length === 0 ? (
          <p className="text-muted-foreground m-0">{t("shortcuts.empty")}</p>
        ) : null}
        {groups.map(({ group, rows }) => (
          <section className="flex flex-col gap-1" key={group}>
            <h3 className="text-muted-foreground m-0 text-xs font-medium">
              {t(`keys.groups.${group}`)}
            </h3>
            <dl className="m-0 flex flex-col">
              {rows.map((row) => (
                <ShortcutRow key={row.id} row={row} />
              ))}
            </dl>
          </section>
        ))}
      </div>
      <CharacterKeysSwitch />
      <div className="flex justify-end">
        <DialogClose>{t("common:actions.close")}</DialogClose>
      </div>
    </>
  );
};

/**
 * The shortcut overview (`?`): the keys of the page it opened on first,
 * then those that work everywhere, then "G, then …".
 */
export const ShortcutHelp = () => {
  useCommand("app.shortcuts", openShortcutHelp);
  return (
    <Dialog controller={shortcutHelp}>
      <DialogBackdrop />
      <DialogContent<PageCommand[]> data-size="shortcuts">
        {(state) => <HelpBody page={state.payload ?? []} />}
      </DialogContent>
    </Dialog>
  );
};
