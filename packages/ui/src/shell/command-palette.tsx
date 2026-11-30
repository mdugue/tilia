import { normalizeName, sortedPersons } from "@tilia/core";
import type { SearchHit } from "@tilia/core";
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
import { useShortcut } from "@ui-sdk/react/shortcuts";
import {
  ArrowLeftRightIcon,
  BookOpenTextIcon,
  ImagesIcon,
  LanguagesIcon,
  ListChecksIcon,
  LogOutIcon,
  MapPinIcon,
  QuoteIcon,
  SearchIcon,
  StickyNoteIcon,
  SunMoonIcon,
  Undo2Icon,
  UserIcon,
  UserPlusIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { setLocale, useLocale, useTranslation } from "../i18n";
import { lifespanOf, useLabels } from "../lib/labels";
import { run } from "../lib/run";
import {
  closeProject,
  setFocusPerson,
  undo,
  useSnapshot,
  useTreeStore,
} from "../state/app";
import { navigate } from "../state/router";
import type { Route } from "../state/router";
import { themePreference } from "../state/settings";
import { openNewPerson, openPalette, openTransfer, useUi } from "../state/ui";
import { NAV_ITEMS } from "./nav";

interface Entry {
  value: string;
  label: string;
  detail?: string;
  icon: LucideIcon;
  run: () => void;
}

const MAX_PERSONS = 8;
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
  task: ListChecksIcon,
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
            .map((name) =>
              [name.given, name.nickname, name.surnamePrefix, name.surname]
                .filter(Boolean)
                .join(" ")
            )
            .join(" ")
        ),
      })),
    [snapshot, labels.locale]
  );
  return useMemo(() => {
    const words = normalizeName(query).split(" ").filter(Boolean);
    if (words.length === 0) {
      return [];
    }
    return index
      .filter((person) => words.every((word) => person.key.includes(word)))
      .slice(0, MAX_PERSONS)
      .map((person) => ({
        detail: lifespanOf(snapshot, person.id),
        icon: UserIcon,
        label: labels.person(person.id, "surname-first"),
        run: () => {
          setFocusPerson(person.id);
          navigate({ id: person.id, view: "person" });
        },
        value: `person:${person.id}`,
      }));
  }, [index, query, snapshot, labels]);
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
    if (hit.kind === "task") {
      return { view: "tasks" };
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

const useSearchHits = (query: string): SearchHit[] => {
  const store = useTreeStore();
  const active = query.trim().length >= MIN_SEARCH_LENGTH;
  const [result, setResult] = useState<{ query: string; hits: SearchHit[] }>({
    hits: [],
    query: "",
  });

  useEffect(() => {
    let cancelled = false;
    const search = async () => {
      try {
        const hits = await store.search(query, { limit: SEARCH_LIMIT });
        if (!cancelled) {
          setResult({ hits, query });
        }
      } catch {
        if (!cancelled) {
          setResult({ hits: [], query });
        }
      }
    };
    const timer = setTimeout(() => {
      if (active) {
        void search();
      }
    }, SEARCH_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [active, query, store]);

  return active ? result.hits : [];
};

const useSearchEntries = (query: string, skip: Set<string>): Entry[] => {
  const { t } = useTranslation("shell");
  const routeOf = useHitRoute();
  const hits = useSearchHits(query);

  return hits
    .filter((hit) => !skip.has(`${hit.kind}:${hit.id}`))
    .map((hit) => ({
      detail: hit.match === "phonetic" ? t("palette.phonetic") : hit.snippet,
      icon: HIT_ICON[hit.kind],
      label: hit.title || hit.snippet || t("common:unnamed"),
      run: () => {
        navigate(routeOf(hit));
      },
      value: `hit:${hit.kind}:${hit.id}`,
    }));
};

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
      value: "action:add-person",
    },
    {
      icon: Undo2Icon,
      label: t("palette.undo"),
      run: () => {
        void run(undo);
      },
      value: "action:undo",
    },
    {
      icon: ArrowLeftRightIcon,
      label: t("palette.exportProject"),
      run: () => {
        openTransfer();
      },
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
      label: t("palette.toggleLanguage"),
      run: () => {
        void setLocale(locale === "de" ? "en" : "de");
      },
      value: "action:language",
    },
    {
      icon: LogOutIcon,
      label: t("palette.closeProject"),
      run: () => {
        void run(closeProject);
      },
      value: "action:close",
    },
  ];
};

const matchesQuery = (entry: Entry, query: string): boolean => {
  const words = normalizeName(query).split(" ").filter(Boolean);
  const label = normalizeName(entry.label);
  return words.every((word) => label.includes(word));
};

const EntryGroup = ({ label, entries }: { label: string; entries: Entry[] }) =>
  entries.length === 0 ? null : (
    <CommandGroup>
      <CommandGroupLabel>{label}</CommandGroupLabel>
      {entries.map((entry) => (
        <CommandItem key={entry.value} value={entry.value}>
          <CommandItemIcon>
            <entry.icon aria-hidden="true" />
          </CommandItemIcon>
          <span className="min-w-0 flex-1 truncate">{entry.label}</span>
          {entry.detail ? (
            <span className="text-muted-foreground max-w-[45%] shrink-0 truncate text-xs">
              {entry.detail}
            </span>
          ) : null}
        </CommandItem>
      ))}
    </CommandGroup>
  );

const PaletteBody = () => {
  const { t } = useTranslation("shell");
  const [query, setQuery] = useState("");
  const persons = usePersonEntries(query);
  const skip = useMemo(
    () => new Set(persons.map((entry) => entry.value)),
    [persons]
  );
  const hits = useSearchEntries(query, skip);
  const actions = useActionEntries().filter((entry) =>
    matchesQuery(entry, query)
  );
  const views = NAV_ITEMS.map((item): Entry => ({
    icon: item.icon,
    label: t(`nav.${item.view}`),
    run: () => {
      navigate({ view: item.view });
    },
    value: `view:${item.view}`,
  })).filter((entry) => matchesQuery(entry, query));

  const all = [...persons, ...hits, ...views, ...actions];
  return (
    <Command
      filter={false}
      onAction={(value: string) => {
        openPalette(false);
        all.find((entry) => entry.value === value)?.run();
      }}
      onQueryChange={(next: string) => {
        setQuery(next);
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
      <CommandList className="tilia-scroll max-h-[min(24rem,60dvh)] p-1">
        <EntryGroup entries={persons} label={t("nav.persons")} />
        <EntryGroup entries={hits} label={t("palette.results")} />
        <EntryGroup entries={views} label={t("palette.goTo")} />
        <EntryGroup entries={actions} label={t("palette.actions")} />
      </CommandList>
    </Command>
  );
};

/** Global command palette (Cmd/Ctrl+K): jump anywhere, run any action. */
export const CommandPalette = () => {
  const { t } = useTranslation("shell");
  const open = useUi((state) => state.paletteOpen);
  useShortcut(
    "mod+k",
    () => {
      openPalette(!useUi.getState().paletteOpen);
    },
    { description: t("palette.title") }
  );
  return (
    <Dialog
      onOpenChange={(next: boolean) => {
        openPalette(next);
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
