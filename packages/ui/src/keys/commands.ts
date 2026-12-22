import { isApple } from "@ui-sdk/core/renderer";
import { shortcuts } from "@ui-sdk/core/shortcuts";
import { usePreference } from "@ui-sdk/react/preferences";
import type { LucideIcon } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { create } from "zustand";

import { useTranslation } from "../i18n";
import { isDrafting } from "../state/app";
import { useFullView } from "../state/full-view";
import { characterKeysPreference } from "../state/settings";
import {
  hasModifier,
  isCharacterKey,
  isSequence,
  keysOf,
  sequenceOf,
  specOf,
} from "./catalog";
import type { CommandId } from "./catalog";
import { ariaOf, pressesOf } from "./format";
import type { KeyNames } from "./format";

/*
 * What can be done right now, by key or by name: every command a mounted
 * page binds and every action its header offers. The palette lists them
 * under "On this page", the overview behind `?` shows their keys, and the
 * desktop menu runs them (`runCommand`).
 */

export interface LiveCommand {
  /** The command's id, or `action:<id>` for a header action without keys. */
  key: string;
  command?: CommandId;
  label: string;
  icon?: LucideIcon;
  destructive?: boolean;
  /** Missing where a component handles the keys itself (`hintOnly`). */
  run?: () => void;
  /** Whether it can run now (a disabled button, the end of a list). */
  available: () => boolean;
}

interface Registry {
  live: ReadonlyMap<string, LiveCommand>;
}

export const useLiveCommands = create<Registry>(() => ({ live: new Map() }));

const addLive = (entry: LiveCommand): (() => void) => {
  useLiveCommands.setState({
    live: new Map([...useLiveCommands.getState().live, [entry.key, entry]]),
  });
  return () => {
    const now = useLiveCommands.getState().live;
    // A newer page may have taken the key over in the meantime.
    if (now.get(entry.key) === entry) {
      const next = new Map(now);
      next.delete(entry.key);
      useLiveCommands.setState({ live: next });
    }
  };
};

/**
 * Whether the keys of a command could be pressed now: under a dialog
 * ui-sdk lists only the dialog's own shortcuts, and the page waits.
 */
const reachable = (entry: LiveCommand): boolean =>
  shortcuts.list().some((shortcut) => shortcut.description === entry.label);

/**
 * Runs a command the current page offers, as its keys would (the desktop
 * menu calls it); `false` if none does now or a dialog lies over the page.
 */
export const runCommand = (id: CommandId): boolean => {
  const entry = useLiveCommands.getState().live.get(id);
  if (!(entry?.run && entry.available() && reachable(entry))) {
    return false;
  }
  entry.run();
  return true;
};

/** Whether the current page binds a command with keys of its own. */
export const isBound = (id: CommandId): boolean =>
  useLiveCommands.getState().live.get(id)?.run !== undefined;

/** The commands the current page binds (whether they can run is asked at the press). */
export const boundCommandIds = (): CommandId[] =>
  [...useLiveCommands.getState().live.values()]
    .filter((entry) => entry.run !== undefined)
    .flatMap((entry) => (entry.command ? [entry.command] : []));

// ---- "G, then P" ----

/** The ui-sdk scope in which the second key of a sequence is heard. */
export const GO_SCOPE = "go";
const GO_TIMEOUT_MS = 1500;

export const useGoPending = create<{ pending: boolean }>(() => ({
  pending: false,
}));

let goTimer: ReturnType<typeof setTimeout> | undefined;

export const endGo = (): void => {
  clearTimeout(goTimer);
  shortcuts.setScope(GO_SCOPE, false);
  useGoPending.setState({ pending: false });
};

/** After G: the next key chooses where to go, for a moment. */
export const startGo = (): void => {
  clearTimeout(goTimer);
  shortcuts.setScope(GO_SCOPE, true);
  useGoPending.setState({ pending: true });
  goTimer = setTimeout(endGo, GO_TIMEOUT_MS);
};

const goPending = (): boolean => useGoPending.getState().pending;

// ---- Keys as people read them ----

const characterKeysOn = (): boolean =>
  characterKeysPreference.get().value === "on";

export const useCharacterKeys = (): boolean =>
  usePreference(characterKeysPreference).value === "on";

export const useKeyNames = (): KeyNames => {
  const { t } = useTranslation("shell");
  return useMemo(
    () => ({
      backspace: t("keys.names.backspace"),
      ctrl: t("keys.names.ctrl"),
      enter: t("keys.names.enter"),
      home: t("keys.names.home"),
      shift: t("keys.names.shift"),
      space: t("keys.names.space"),
    }),
    [t]
  );
};

/** The key the held shortcuts start with: "⌘" on a Mac, else "Strg". */
export const useModifierName = (): string => {
  const names = useKeyNames();
  return isApple() ? "⌘" : names.ctrl;
};

export interface KeyHint {
  /**
   * What to show: `["⌘K"]`, the presses of a sequence (`["G", "P"]`), or
   * keys that act together (`["↑", "↓"]`).
   */
  presses: string[];
  /** The presses come one after the other ("G, then P"). */
  sequence: boolean;
  /** For `aria-keyshortcuts`. */
  aria?: string;
}

/** How a command's keys read on this platform, as far as they are live. */
export const useKeyHint = (id: CommandId | undefined): KeyHint => {
  const names = useKeyNames();
  const characterKeys = useCharacterKeys();
  if (id === undefined) {
    return { presses: [], sequence: false };
  }
  const apple = isApple();
  const keys = keysOf(id, apple);
  return {
    aria: ariaOf(keys, { apple, characterKeys }),
    presses: pressesOf(keys, {
      apple,
      characterKeys,
      every: specOf(id).together,
      names,
    }),
    sequence: isSequence(keys),
  };
};

// ---- Binding ----

export interface CommandOptions {
  /** Checked at each press; the keys pass on while it is `false`. */
  when?: () => boolean;
  /**
   * Shown greyed in the palette and its keys do nothing; held keys stay
   * taken (Cmd/Ctrl+S must not reach the browser's "Save page as").
   */
  disabled?: boolean;
  /** `false` takes the command away altogether (keys and palette). */
  enabled?: boolean;
  /** The page's own words for it, e.g. "Delete …" in a header. */
  label?: string;
  icon?: LucideIcon;
  destructive?: boolean;
}

interface BindOptions {
  scope?: string;
  allowInInput?: boolean;
  description: string;
  when: () => boolean;
}

/**
 * `useShortcut` of ui-sdk, bound in a layout effect: the keys work from the
 * moment the page that offers them stands. Bound in a passive effect, they
 * came a frame later on a busy machine, and a key pressed as soon as the
 * page showed (Escape twice in a row) went nowhere.
 */
const useBind = (
  keys: string | null,
  handler: () => void,
  options: BindOptions
): void => {
  const latest = useRef({ handler, when: options.when });
  useLayoutEffect(() => {
    latest.current = { handler, when: options.when };
  });
  const { scope, allowInInput, description } = options;
  useLayoutEffect(() => {
    const stop = keys
      ? shortcuts.register(
          keys,
          () => {
            latest.current.handler();
          },
          {
            allowInInput,
            description,
            scope,
            when: () => latest.current.when(),
          }
        )
      : null;
    return () => {
      stop?.();
    };
  }, [keys, scope, allowInInput, description]);
};

const NO_RUN = (): void => {
  // Bound by the component that shows it (`hintOnly`).
};

/**
 * Binds a command of the catalog for as long as the component is mounted:
 * its keys run `run`, and the palette and the overview list it. Single keys
 * rest while a field has focus, while the setting has them off and while
 * "G, then …" waits for its second key.
 */
export const useCommand = (
  id: CommandId,
  run: () => void,
  options: CommandOptions = {}
): void => {
  const { t } = useTranslation("shell");
  const spec = specOf(id);
  const latest = useRef({
    disabled: options.disabled,
    run,
    when: options.when,
  });
  useLayoutEffect(() => {
    latest.current = { disabled: options.disabled, run, when: options.when };
  });
  const enabled = options.enabled !== false;
  const keys = enabled && spec.hintOnly !== true ? keysOf(id, isApple()) : null;
  const sequence =
    keys !== null && isSequence(keys) ? sequenceOf(keys)[1] : null;
  const combos = keys === null || sequence !== null ? [] : keys.split(" ");
  const plain = combos.filter(isCharacterKey).join(" ") || null;
  const held = combos.filter((combo) => !isCharacterKey(combo));
  // Escape, the arrows and F6 also wait while a sequence is open.
  const heldBare = held.some((combo) => !hasModifier(combo));
  const label = options.label ?? t(`commands.${id}`);
  // Escape leaves the full view first, whatever else it means on the page.
  const yields = () =>
    keys === "escape" && id !== "tree.leaveFull" && useFullView.getState().on;
  const allowed = () => !yields() && (latest.current.when?.() ?? true);
  // A disabled command lets single keys, the arrows and Escape pass on;
  // held keys stay taken so they do not reach the browser.
  const enabledNow = () => latest.current.disabled !== true;
  const fire = () => {
    if (enabledNow()) {
      latest.current.run();
    }
  };

  useBind(
    sequence,
    () => {
      endGo();
      fire();
    },
    {
      description: label,
      scope: GO_SCOPE,
      when: () => enabledNow() && allowed(),
    }
  );
  useBind(plain, fire, {
    allowInInput: false,
    description: label,
    when: () =>
      characterKeysOn() &&
      !goPending() &&
      !(spec.leavesPage === true && isDrafting()) &&
      enabledNow() &&
      allowed(),
  });
  useBind(held.join(" ") || null, fire, {
    allowInInput: spec.allowInInput,
    description: label,
    when: () =>
      !(heldBare && goPending()) && (enabledNow() || !heldBare) && allowed(),
  });

  const { icon, destructive } = options;
  const hasRun = spec.hintOnly !== true;
  useEffect(() => {
    const stop = enabled
      ? addLive({
          available: () =>
            latest.current.disabled !== true &&
            (latest.current.when?.() ?? true),
          command: id,
          destructive,
          icon,
          key: id,
          label,
          run: hasRun
            ? () => {
                latest.current.run();
              }
            : undefined,
        })
      : null;
    return () => {
      stop?.();
    };
  }, [id, enabled, label, icon, destructive, hasRun]);
};

/** Names keys a component handles itself (a list's rows), for the overview. */
export const useCommandHint = (id: CommandId): void => {
  useCommand(id, NO_RUN);
};

interface PageActionEntry {
  id: string;
  label: string;
  icon?: LucideIcon;
  destructive?: boolean;
  disabled?: boolean;
  run: () => void;
}

/** A header action without keys: the palette still offers it. */
export const usePageAction = (action: PageActionEntry): void => {
  const latest = useRef(action);
  useLayoutEffect(() => {
    latest.current = action;
  });
  const { id, label, icon, destructive } = action;
  useEffect(
    () =>
      addLive({
        available: () => latest.current.disabled !== true,
        destructive,
        icon,
        key: `action:${id}`,
        label,
        run: () => {
          latest.current.run();
        },
      }),
    [id, label, icon, destructive]
  );
};
