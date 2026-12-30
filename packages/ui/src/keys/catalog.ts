/*
 * Every keyboard shortcut of Urahn, in one table. The keys a page binds,
 * the hint in a tooltip, the palette and a menu, the overview behind `?`
 * and the accelerators of the desktop menu all come from here, so a key is
 * written once and cannot say one thing in one place and another elsewhere.
 *
 * Keys use ui-sdk's syntax (`mod+e`, `shift+f10`, several sets separated by
 * a space). `g>p` is a sequence: G, then P (see `go-keys.tsx`).
 */

/** Where a shortcut belongs; the overview groups by it. */
export type CommandGroup =
  | "app"
  | "go"
  | "list"
  | "record"
  | "edit"
  | "tree"
  | "desktop";

export interface CommandSpec {
  readonly keys: string;
  /** Different keys on Apple platforms, where their habits differ. */
  readonly apple?: string;
  readonly group: CommandGroup;
  /** Also runs while a text field has focus (Escape cancels an edit). */
  readonly allowInInput?: boolean;
  /**
   * Bound by the component itself (a list's rows, the canvas); the catalog
   * only names it for the overview.
   */
  readonly hintOnly?: boolean;
  /** Its keys only say together what they do (the arrows): all are shown. */
  readonly together?: boolean;
  /**
   * Its single key opens another page, so it rests while a page is edited:
   * a stray key must not ask to throw the draft away ("G, then …" rests in
   * `go-keys.tsx` for the same reason).
   */
  readonly leavesPage?: boolean;
}

const COMMANDS = {
  "app.palette": { group: "app", keys: "mod+k" },
  "app.search": { group: "app", keys: "/" },
  "app.shortcuts": { group: "app", keys: "?" },
  "app.undo": { allowInInput: true, group: "app", keys: "mod+z" },
  "app.redo": {
    allowInInput: true,
    apple: "mod+shift+z",
    group: "app",
    keys: "ctrl+y mod+shift+z",
  },
  "app.sidebar": { group: "app", keys: "mod+b" },
  "app.settings": { group: "app", keys: "mod+," },
  "app.newPerson": { group: "app", keys: "n", leavesPage: true },
  "app.export": { group: "app", keys: "mod+shift+e" },
  "app.regions": { group: "app", keys: "f6" },
  "app.regionsBack": { group: "app", keys: "shift+f6" },
  "app.contextMenu": { group: "app", keys: "shift+f10" },

  "go.overview": { group: "go", keys: "g>h" },
  "go.family": { group: "go", keys: "g>s" },
  "go.persons": { group: "go", keys: "g>p" },
  "go.families": { group: "go", keys: "g>f" },
  "go.places": { group: "go", keys: "g>o" },
  "go.sources": { group: "go", keys: "g>q" },
  "go.media": { group: "go", keys: "g>m" },
  "go.kinship": { group: "go", keys: "g>v" },
  "go.numbers": { group: "go", keys: "g>z" },
  "go.sanity": { group: "go", keys: "g>r" },
  "go.settings": { group: "go", keys: "g>e" },

  "list.move": {
    group: "list",
    hintOnly: true,
    keys: "up down",
    together: true,
  },
  "list.open": { group: "list", hintOnly: true, keys: "enter" },
  "list.find": { group: "list", keys: "mod+f" },
  "list.new": { group: "list", keys: "n" },

  "record.edit": { group: "record", keys: "e mod+e" },
  "record.previous": { group: "record", keys: "left" },
  "record.next": { group: "record", keys: "right" },
  "record.tree": { group: "record", keys: "s" },
  "record.back": { group: "record", keys: "escape" },
  "record.delete": { group: "record", keys: "mod+backspace" },

  "edit.save": { allowInInput: true, group: "edit", keys: "mod+s" },
  "edit.cancel": { allowInInput: true, group: "edit", keys: "escape" },

  "tree.list": { group: "tree", keys: "1" },
  "tree.graph": { group: "tree", keys: "2" },
  "tree.map": { group: "tree", keys: "3" },
  "tree.time": { group: "tree", keys: "4" },
  "tree.all": { group: "tree", keys: "5 a" },
  "tree.around": { group: "tree", keys: "6" },
  "tree.fan": { group: "tree", keys: "7" },
  "tree.pedigree": { group: "tree", keys: "8" },
  "tree.circle": { group: "tree", keys: "9" },
  "tree.move": {
    group: "tree",
    hintOnly: true,
    keys: "up down left right",
    together: true,
  },
  "tree.root": { group: "tree", hintOnly: true, keys: "enter" },
  "tree.preview": { group: "tree", keys: "space" },
  "tree.profile": { group: "tree", keys: "p" },
  "tree.zoomIn": { group: "tree", hintOnly: true, keys: "+" },
  "tree.zoomOut": { group: "tree", hintOnly: true, keys: "-" },
  "tree.fit": { group: "tree", hintOnly: true, keys: "0" },
  "tree.home": { group: "tree", hintOnly: true, keys: "home" },
  // The picture alone on the screen: a tree, a poster, a scan, a photo.
  "tree.full": { group: "tree", keys: "f" },
  "tree.leaveFull": { group: "tree", keys: "escape" },
  "tree.edit": { group: "tree", keys: "e mod+e" },

  // Only the desktop menu has these; the browser keeps the keys itself.
  "desktop.newPerson": { group: "desktop", keys: "mod+n" },
  "desktop.newProject": { group: "desktop", keys: "mod+shift+n" },
  "desktop.openFile": { group: "desktop", keys: "mod+o" },
  "desktop.projects": { group: "desktop", keys: "mod+shift+o" },
  "desktop.views": { group: "desktop", hintOnly: true, keys: "mod+1" },
  "desktop.back": { group: "desktop", keys: "mod+[" },
  "desktop.forward": { group: "desktop", keys: "mod+]" },
  "desktop.up": { group: "desktop", keys: "mod+up" },
  "desktop.quit": { group: "desktop", keys: "mod+q" },
} as const satisfies Record<string, CommandSpec>;

export type CommandId = keyof typeof COMMANDS;

export const isCommandId = (key: string): key is CommandId =>
  Object.hasOwn(COMMANDS, key);

export const COMMAND_IDS: readonly CommandId[] =
  Object.keys(COMMANDS).filter(isCommandId);

/** The order in which the overview shows the groups. */
export const GROUP_ORDER: readonly CommandGroup[] = [
  "record",
  "edit",
  "list",
  "tree",
  "app",
  "go",
  "desktop",
];

/** The groups that belong to a page rather than to the whole app. */
export const PAGE_GROUPS: ReadonlySet<CommandGroup> = new Set([
  "record",
  "edit",
  "list",
  "tree",
]);

export const specOf = (id: CommandId): CommandSpec => COMMANDS[id];

/** The keys of a command on this platform. */
export const keysOf = (id: CommandId, apple: boolean): string => {
  const spec = specOf(id);
  return apple ? (spec.apple ?? spec.keys) : spec.keys;
};

const MODIFIERS = new Set(["mod", "ctrl", "alt", "shift", "meta"]);

/** One set of keys, e.g. `mod+shift+e`, split into its parts. */
export const partsOf = (combo: string): string[] =>
  // `+` alone is the plus key; no shortcut combines it with others.
  combo === "+" ? ["+"] : combo.split("+");

/** Whether a set of keys holds Command, Control or Option. */
export const hasModifier = (combo: string): boolean =>
  partsOf(combo).some((part) => part !== "shift" && MODIFIERS.has(part));

/**
 * A key that types a character when pressed alone (`e`, `?`, `1`). Such
 * shortcuts can be switched off (WCAG 2.1.4), and never run in a field.
 */
export const isCharacterKey = (combo: string): boolean =>
  combo === "space" || (!hasModifier(combo) && /^(?:shift\+)?.$/u.test(combo));

export const isSequence = (keys: string): boolean => keys.includes(">");

/** The prefix and the second key of a sequence such as `g>p`. */
export const sequenceOf = (keys: string): [string, string] => {
  const [first = "", second = ""] = keys.split(">");
  return [first, second];
};

const ACCELERATOR_NAMES: Record<string, string> = {
  alt: "Alt",
  backspace: "Backspace",
  ctrl: "Ctrl",
  down: "Down",
  left: "Left",
  mod: "CmdOrCtrl",
  right: "Right",
  shift: "Shift",
  up: "Up",
};

/**
 * A command's first held keys as a Tauri accelerator, for the desktop menu:
 * `mod+shift+e` becomes `CmdOrCtrl+Shift+E`. A menu hears its keys before
 * the page and in every field, so a single key never becomes one.
 */
export const acceleratorOf = (
  id: CommandId,
  apple: boolean
): string | undefined => {
  const held = keysOf(id, apple).split(" ").find(hasModifier);
  if (held === undefined) {
    return undefined;
  }
  return partsOf(held)
    .map(
      (part) =>
        ACCELERATOR_NAMES[part] ??
        (part.length === 1 ? part.toUpperCase() : part)
    )
    .join("+");
};
