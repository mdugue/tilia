import { useAsyncOptions } from "@ui-sdk/react/async-options";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemIcon,
  CommandList,
} from "@ui-sdk/react/command";
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { normalizeName, sortedPersons } from "@urahn/core";
import type { SearchHit } from "@urahn/core";
import {
  CopyIcon,
  FileUpIcon,
  PencilIcon,
  ArrowLeftRightIcon,
  BookOpenTextIcon,
  HardDriveDownloadIcon,
  ImportIcon,
  ImagesIcon,
  KeyboardIcon,
  LanguagesIcon,
  LayersIcon,
  LightbulbIcon,
  MapPinIcon,
  QuoteIcon,
  Redo2Icon,
  SearchIcon,
  StickyNoteIcon,
  SunMoonIcon,
  Undo2Icon,
  UserIcon,
  UserPlusIcon,
  UsersRoundIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { Highlight, SearchHighlight } from "../components/highlight";
import {
  LOCALE_NAMES,
  LOCALES,
  setLocale,
  useLocale,
  useTranslation,
} from "../i18n";
import { COMMAND_IDS, PAGE_GROUPS, specOf } from "../keys/catalog";
import type { CommandId } from "../keys/catalog";
import { useCommand, useLiveCommands } from "../keys/commands";
import { GO_COMMAND } from "../keys/go-keys";
import { Keys } from "../keys/keys";
import { runSave } from "../lib/backup-action";
import { useLabels } from "../lib/labels";
import { run } from "../lib/run";
import { searchWords } from "../lib/search";
import { namePartsWithForms } from "../lib/search-texts";
import { stepWithKeys } from "../lib/undo-keys";
import { useApp, useSnapshot, useTreeStore } from "../state/app";
import { addedPages } from "../state/extension";
import { liveVisits, routeOfVisit, useHistory } from "../state/history";
import type { VisitKind } from "../state/history";
import { pickAndImport } from "../state/merging";
import { pickAndOpen } from "../state/opening";
import {
  formatRoute,
  LENSES,
  lensOf,
  navigate,
  registerRoute,
  useRoute,
} from "../state/router";
import type { Route } from "../state/router";
import { nameScriptPreference, themePreference } from "../state/settings";
import { openNewPerson, openPalette, useUi } from "../state/ui";
import { openExport } from "./export-dialog";
import { NAV_ITEMS, useShownNavItems } from "./nav";
import { openDuplicate } from "./project-actions";
import { openProjects } from "./projects-dialog";
import { openRename } from "./rename-dialog";
import { openShortcutHelp } from "./shortcut-help";
import { openWelcome } from "./welcome-dialog";

interface Entry {
  value: string;
  label: string;
  detail?: string;
  /** The detail is an excerpt of what was searched, so finds are marked in it. */
  detailFound?: boolean;
  icon: LucideIcon;
  run: () => void;
  /** Further words that find the entry, besides its label. */
  keywords?: string;
  /** Its keys stand beside it. */
  command?: CommandId;
  destructive?: boolean;
}

const MAX_PERSONS = 8;
const MAX_RECENT = 7;
const SEARCH_DELAY_MS = 120;
const MIN_SEARCH_LENGTH = 2;

const HIT_ICON: Record<SearchHit["kind"], LucideIcon> = {
  citation: QuoteIcon,
  media: ImagesIcon,
  note: StickyNoteIcon,
  person: UserIcon,
  place: MapPinIcon,
  repository: BookOpenTextIcon,
  source: BookOpenTextIcon,
};

const VISIT_ICON: Record<VisitKind, LucideIcon> = {
  family: UsersRoundIcon,
  media: ImagesIcon,
  person: UserIcon,
  place: MapPinIcon,
  source: BookOpenTextIcon,
};

/** Recently opened records, shown while nothing has been typed yet. */
const useRecentEntries = (query: string): Entry[] => {
  const snapshot = useSnapshot();
  const labels = useLabels();
  const { t } = useTranslation("shell");
  const visits = useHistory((state) => state.visits);
  return useMemo(() => {
    if (query.trim() !== "") {
      return [];
    }
    const titleOf: Record<VisitKind, (id: string) => string> = {
      family: (id) =>
        (snapshot.partnersByFamily.get(id) ?? [])
          .map((partner) => labels.person(partner.personId, "short"))
          .join(" ∞ ") || t("common:unnamed"),
      media: (id) => snapshot.media.get(id)?.title ?? t("common:unnamed"),
      person: (id) => labels.person(id, "surname-first"),
      place: (id) => labels.place(id),
      source: (id) => snapshot.sources.get(id)?.title ?? t("common:unnamed"),
    };
    return liveVisits(snapshot, visits, MAX_RECENT).map((visit) => ({
      detail:
        visit.kind === "person"
          ? labels.lifespan(visit.id)
          : t(`recent.kind.${visit.kind}`),
      icon: VISIT_ICON[visit.kind],
      label: titleOf[visit.kind](visit.id),
      run: () => {
        navigate(routeOfVisit(visit));
      },
      value: `recent:${visit.kind}:${visit.id}`,
    }));
  }, [query, snapshot, labels, visits, t]);
};

const usePersonEntries = (query: string): Entry[] => {
  const snapshot = useSnapshot();
  const labels = useLabels();
  const index = useMemo(
    () =>
      sortedPersons(snapshot, labels.locale).map((person) => ({
        id: person.id,
        key: normalizeName(
          (snapshot.namesByPerson.get(person.id) ?? [])
            .flatMap(namePartsWithForms)
            .map((parts) => parts.filter(Boolean).join(" "))
            .join(" ")
        ),
      })),
    [snapshot, labels.locale]
  );
  return useMemo(() => {
    const words = searchWords(query);
    if (words.length === 0) {
      return [];
    }
    return index
      .filter((person) => words.every((word) => person.key.includes(word)))
      .slice(0, MAX_PERSONS)
      .map((person) => ({
        detail: labels.lifespan(person.id),
        icon: UserIcon,
        label: labels.person(person.id, "surname-first"),
        run: () => {
          navigate({ id: person.id, view: "person" });
        },
        value: `person:${person.id}`,
      }));
  }, [index, query, labels]);
};

/** Where a full-text hit should take the user. */
const useHitRoute = () => {
  const snapshot = useSnapshot();
  return (hit: SearchHit): Route => {
    if (hit.kind === "person") {
      return { id: hit.id, view: "person" };
    }
    if (hit.kind === "place") {
      return { id: hit.id, view: "places" };
    }
    if (hit.kind === "media") {
      return { id: hit.id, view: "media" };
    }
    if (hit.kind === "citation") {
      return {
        id: snapshot.citations.get(hit.id)?.sourceId,
        view: "sources",
      };
    }
    if (hit.kind === "note") {
      const note = snapshot.notes.get(hit.id);
      if (note?.targetKind === "person") {
        return { id: note.targetId, view: "person" };
      }
      if (note?.targetKind === "family") {
        return { id: note.targetId, view: "families" };
      }
      return { view: "overview" };
    }
    return { id: hit.kind === "source" ? hit.id : undefined, view: "sources" };
  };
};

const SEARCH_LIMIT = 20;
const NO_HITS: readonly SearchHit[] = [];

/** Full-text search: debounced, and a newer search drops an older one. */
const useSearch = () => {
  const store = useTreeStore();
  return useAsyncOptions<SearchHit>(
    async (text) => await store.search(text, { limit: SEARCH_LIMIT }),
    { debounce: SEARCH_DELAY_MS, minLength: MIN_SEARCH_LENGTH }
  );
};

const useSearchEntries = (
  hits: readonly SearchHit[],
  skip: Set<string>
): Entry[] => {
  const { t } = useTranslation("shell");
  const routeOf = useHitRoute();

  return hits
    .filter((hit) => !skip.has(`${hit.kind}:${hit.id}`))
    .map((hit) => ({
      detail: hit.match === "phonetic" ? t("palette.phonetic") : hit.snippet,
      detailFound: hit.match !== "phonetic",
      icon: HIT_ICON[hit.kind],
      label: hit.title || hit.snippet || t("common:unnamed"),
      run: () => {
        navigate(routeOf(hit));
      },
      value: `hit:${hit.kind}:${hit.id}`,
    }));
};

/** What an action left to run once the palette has closed completely. */
let afterClose: (() => void) | null = null;

const useActionEntries = (): Entry[] => {
  const { t } = useTranslation("shell");
  const locale = useLocale();
  return [
    {
      icon: UserPlusIcon,
      label: t("palette.addPerson"),
      run: () => {
        openNewPerson();
      },
      command: "app.newPerson",
      value: "action:add-person",
    },
    {
      icon: Undo2Icon,
      label: t("palette.undo"),
      run: () => {
        void stepWithKeys("undo", "button");
      },
      command: "app.undo",
      value: "action:undo",
    },
    {
      icon: Redo2Icon,
      label: t("changes:redo"),
      run: () => {
        void stepWithKeys("redo", "button");
      },
      command: "app.redo",
      value: "action:redo",
    },
    {
      icon: HardDriveDownloadIcon,
      label: t("palette.backupProject"),
      run: () => {
        void runSave();
      },
      value: "action:backup",
    },
    {
      icon: PencilIcon,
      label: t("palette.renameProject"),
      run: () => {
        afterClose = openRename;
      },
      value: "action:rename",
    },
    {
      icon: CopyIcon,
      label: t("palette.duplicateProject"),
      run: () => {
        afterClose = openDuplicate;
      },
      value: "action:duplicate",
    },
    {
      icon: ImportIcon,
      label: t("palette.importFile"),
      run: () => {
        void run(pickAndImport);
      },
      value: "action:import",
    },
    {
      icon: FileUpIcon,
      label: t("project.open"),
      run: () => {
        void run(pickAndOpen);
      },
      value: "action:open",
    },
    {
      icon: ArrowLeftRightIcon,
      label: t("palette.exportProject"),
      run: () => {
        afterClose = openExport;
      },
      command: "app.export",
      value: "action:transfer",
    },
    {
      icon: SunMoonIcon,
      label: t("palette.toggleTheme"),
      run: () => {
        const current = themePreference.get().value;
        const dark =
          current === "dark" ||
          (current === "system" &&
            globalThis.matchMedia("(prefers-color-scheme: dark)").matches);
        themePreference.set(dark ? "light" : "dark");
      },
      value: "action:theme",
    },
    {
      icon: LanguagesIcon,
      label: t(
        nameScriptPreference.get().value === "latin"
          ? "palette.enteredNames"
          : "palette.latinNames"
      ),
      run: () => {
        const latin = nameScriptPreference.get().value === "latin";
        nameScriptPreference.set(latin ? "as-entered" : "latin");
      },
      value: "action:name-script",
    },
    ...LOCALES.filter((option) => option !== locale).map((option) => ({
      icon: LanguagesIcon,
      label: t("palette.language", { name: LOCALE_NAMES[option] }),
      run: () => {
        void setLocale(option);
      },
      value: `action:language:${option}`,
    })),
    {
      icon: LightbulbIcon,
      keywords: t("palette.welcomeKeywords"),
      label: t("palette.welcome"),
      run: () => {
        afterClose = openWelcome;
      },
      value: "action:welcome",
    },
    {
      icon: KeyboardIcon,
      label: t("shortcuts.title"),
      run: () => {
        // Under the palette only its own shortcuts count.
        afterClose = openShortcutHelp;
      },
      command: "app.shortcuts",
      value: "action:shortcuts",
    },
    {
      icon: LayersIcon,
      keywords: t("palette.projectsKeywords"),
      label: t("palette.projects"),
      run: () => {
        afterClose = openProjects;
      },
      value: "action:projects",
    },
  ];
};

const rankOf = (id: CommandId | undefined): number =>
  id === undefined ? COMMAND_IDS.length : COMMAND_IDS.indexOf(id);

/**
 * What the page behind the palette offers: its header actions and every
 * command it binds, each with its keys, so the palette teaches them.
 */
const usePageEntries = (): Entry[] => {
  const live = useLiveCommands((state) => state.live);
  return (
    [...live.values()]
      .filter(
        (entry) =>
          entry.run !== undefined &&
          (entry.command === undefined ||
            PAGE_GROUPS.has(specOf(entry.command).group)) &&
          entry.available()
      )
      // In the order of the catalog (Edit first); actions without keys last.
      .toSorted((a, b) => rankOf(a.command) - rankOf(b.command))
      .map((entry) => ({
        command: entry.command,
        destructive: entry.destructive,
        icon: entry.icon ?? KeyboardIcon,
        label: entry.label,
        run: () => {
          // The page's own dialogs and questions open once the palette is gone.
          afterClose = entry.run ?? null;
        },
        value: `page:${entry.key}`,
      }))
  );
};

const matchesQuery = (entry: Entry, query: string): boolean => {
  const words = searchWords(query);
  const text = normalizeName(`${entry.label} ${entry.keywords ?? ""}`);
  return words.every((word) => text.includes(word));
};

const EntryGroup = ({ label, entries }: { label: string; entries: Entry[] }) =>
  entries.length === 0 ? null : (
    <CommandGroup>
      <CommandGroupLabel>{label}</CommandGroupLabel>
      {entries.map((entry) => (
        <CommandItem key={entry.value} value={entry.value}>
          <CommandItemIcon>
            <entry.icon
              aria-hidden="true"
              className={entry.destructive ? "text-destructive" : undefined}
            />
          </CommandItemIcon>
          <span
            className={`min-w-0 flex-1 truncate ${entry.destructive ? "text-destructive" : ""}`}
          >
            <Highlight text={entry.label} />
          </span>
          {entry.detail ? (
            <span className="text-muted-foreground max-w-[45%] shrink-0 truncate text-xs">
              {entry.detailFound ? (
                <Highlight text={entry.detail} />
              ) : (
                entry.detail
              )}
            </span>
          ) : null}
          <Keys className="text-muted-foreground" command={entry.command} />
        </CommandItem>
      ))}
    </CommandGroup>
  );

/**
 * The lenses of "Familie", found by their names from anywhere; on the page
 * itself they are among its commands. Only once something is typed: they
 * are one entry of the sidebar.
 */
const useLensEntries = (query: string): Entry[] => {
  const { t } = useTranslation("shell");
  const inFamily = lensOf(useRoute()) !== null;
  const rootId = useApp((state) => state.treeRootId) ?? undefined;
  if (query.trim() === "") {
    return [];
  }
  const entryOf = (label: string, route: Route, keywords?: string): Entry => ({
    icon: UsersRoundIcon,
    keywords,
    label: `${t("nav.family")}: ${label}`,
    run: () => {
      navigate(route);
    },
    value: `lens:${formatRoute(route)}`,
  });
  return [
    ...(inFamily
      ? []
      : LENSES.map((mode) =>
          entryOf(
            t(`tree.modes.${mode}`),
            // Whoever is chosen stays so; a list names nobody.
            { id: mode === "list" ? undefined : rootId, mode, view: "family" },
            mode === "list" ? t("nav.persons") : undefined
          )
        )),
    entryOf(t("nav.families"), registerRoute("families")),
  ].filter((entry) => matchesQuery(entry, query));
};

const PaletteBody = () => {
  const { t } = useTranslation("shell");
  const shownItems = useShownNavItems(NAV_ITEMS);
  const [query, setQuery] = useState("");
  const recent = useRecentEntries(query);
  const persons = usePersonEntries(query);
  const skip = useMemo(
    () => new Set(persons.map((entry) => entry.value)),
    [persons]
  );
  const search = useSearch();
  const hits = useSearchEntries(
    // A failed search shows nothing rather than the hits of an earlier query.
    search.status === "error" ? NO_HITS : search.items,
    skip
  );
  const actions = useActionEntries().filter((entry) =>
    matchesQuery(entry, query)
  );
  const page = usePageEntries().filter((entry) => matchesQuery(entry, query));
  const lenses = useLensEntries(query);
  const sections = shownItems
    .map((item): Entry => ({
      command: GO_COMMAND.get(item.view),
      icon: item.icon,
      label: t(`nav.${item.view}`),
      run: () => {
        navigate({ view: item.view });
      },
      value: `view:${item.view}`,
    }))
    .filter((entry) => matchesQuery(entry, query));
  const added = addedPages()
    .map(({ icon, id, label }): Entry => ({
      icon,
      label: t(label),
      run: () => {
        navigate({ page: id, view: "extra" });
      },
      value: `extra:${id}`,
    }))
    .filter((entry) => matchesQuery(entry, query));
  const places = [...sections, ...lenses, ...added];

  const all = [...page, ...recent, ...persons, ...hits, ...places, ...actions];
  return (
    <Command
      filter={false}
      onAction={(value: string) => {
        openPalette(false);
        all.find((entry) => entry.value === value)?.run();
      }}
      onQueryChange={(next: string) => {
        setQuery(next);
        search.setQuery(next.trim());
      }}
      query={query}
    >
      <div className="border-border flex items-center gap-2 border-b px-3">
        <SearchIcon
          aria-hidden="true"
          className="text-muted-foreground size-4 shrink-0"
        />
        <CommandInput
          aria-label={t("palette.title")}
          className="h-11 w-full border-0 bg-transparent outline-none"
          placeholder={t("palette.placeholder")}
        />
      </div>
      {all.length === 0 ? (
        <CommandEmpty className="text-muted-foreground px-4 py-6 text-center text-sm">
          {t("palette.empty")}
        </CommandEmpty>
      ) : null}
      <SearchHighlight query={query}>
        <CommandList className="urahn-scroll max-h-[min(24rem,60dvh)] p-1">
          <EntryGroup entries={page} label={t("keys.onThisPage")} />
          <EntryGroup entries={recent} label={t("recent.title")} />
          <EntryGroup entries={persons} label={t("nav.persons")} />
          <EntryGroup entries={hits} label={t("palette.results")} />
          <EntryGroup entries={places} label={t("palette.goTo")} />
          <EntryGroup entries={actions} label={t("palette.actions")} />
        </CommandList>
      </SearchHighlight>
      <div
        aria-hidden="true"
        className="border-border text-muted-foreground flex items-center gap-4 border-t px-3 py-1.5 text-[0.6875rem]"
        data-slot="key-hints"
      >
        <span>↑↓ {t("palette.keys.move")}</span>
        <span>↵ {t("palette.keys.open")}</span>
        <span>esc {t("palette.keys.close")}</span>
      </div>
    </Command>
  );
};

/** Global command palette (Cmd/Ctrl+K): jump anywhere, run any action. */
export const CommandPalette = () => {
  const { t } = useTranslation("shell");
  const open = useUi((state) => state.paletteOpen);
  useCommand("app.palette", () => {
    openPalette(!useUi.getState().paletteOpen);
  });
  return (
    <Dialog
      onOpenChange={(next: boolean) => {
        openPalette(next);
      }}
      onOpenChangeComplete={(next: boolean) => {
        if (!next) {
          afterClose?.();
        }
        afterClose = null;
      }}
      open={open}
    >
      <DialogBackdrop />
      <DialogContent data-size="palette">
        <DialogTitle className="sr-only">{t("palette.title")}</DialogTitle>
        {open ? <PaletteBody /> : null}
      </DialogContent>
    </Dialog>
  );
};
