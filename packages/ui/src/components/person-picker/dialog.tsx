import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
  createCommandController,
} from "@ui-sdk/react/command";
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { homePersonOf } from "@urahn/core";
import { SearchIcon, UserPlusIcon, UserRoundPenIcon } from "lucide-react";
import { useLayoutEffect, useMemo, useState } from "react";

import { useLocale, useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { useHistory } from "../../state/history";
import { NameMark } from "../person-avatar";
import { namesToCreate } from "./create";
import { readPicks, rememberPick } from "./recent";
import { PersonResult } from "./row";
import { buildPickerIndex, preferredEntry, searchPersons } from "./search";

const RESULT_LIMIT = 40;
const RECENT_LIMIT = 6;
const BROWSE_LIMIT = 12;

export interface PersonPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What the choice is for: "Change root person", "Add as godparent" … */
  title: string;
  description?: string;
  /** Ids that must not be offered (e.g. the person being edited). */
  exclude?: readonly string[];
  onPick: (personId: string) => void;
  /** Offers to create the person that was typed, when nobody listed is meant. */
  onCreate?: (name: string) => void;
  /**
   * Surnames the person to create probably has (a child of the family),
   * the likeliest first: a given name alone is offered with each of them.
   */
  surnames?: readonly string[];
  /**
   * Offers to keep what was typed as a name only, as a record wrote it,
   * for someone who is not to become a person of the tree (a witness).
   */
  onName?: (name: string) => void;
  /** Searched for at first, where anybody is found by it. */
  initialQuery?: string;
}

/**
 * The values of the entries that create a person, by their place among
 * the names offered; no id looks like one.
 */
const CREATE = "+";

const NO_SURNAMES: readonly string[] = [];
/** The value of the entry that keeps the typed name as a name only. */
const AS_NAME = "~";

interface Group {
  key: string;
  label: string;
  ids: string[];
  badge?: string;
}

/** What to offer before anything is typed: the likely candidates. */
const useStartGroups = (exclude: ReadonlySet<string>): Group[] => {
  const { t } = useTranslation();
  const snapshot = useSnapshot();
  const locale = useLocale();
  const projectId = useHistory((state) => state.projectId);
  const visits = useHistory((state) => state.visits);
  return useMemo(() => {
    const seen = new Set(exclude);
    const take = (
      ids: readonly (string | null | undefined)[],
      limit: number
    ) => {
      const result: string[] = [];
      for (const id of ids) {
        if (id && snapshot.persons.has(id) && !seen.has(id)) {
          seen.add(id);
          result.push(id);
        }
        if (result.length === limit) {
          break;
        }
      }
      return result;
    };
    const picked = take(readPicks(projectId), RECENT_LIMIT);
    const opened = take(
      visits.filter((visit) => visit.kind === "person").map((v) => v.id),
      RECENT_LIMIT
    );
    const home = take([homePersonOf(snapshot)], 1);
    const groups: Group[] = [
      { ids: picked, key: "picked", label: t("personPicker.picked") },
      { ids: opened, key: "opened", label: t("personPicker.opened") },
      {
        badge: t("personPicker.home"),
        ids: home,
        key: "home",
        label: t("personPicker.suggested"),
      },
    ].filter((group) => group.ids.length > 0);
    if (groups.length > 0) {
      return groups;
    }
    const first = take(
      buildPickerIndex(snapshot, locale).map((entry) => entry.id),
      BROWSE_LIMIT
    );
    return first.length > 0
      ? [{ ids: first, key: "all", label: t("personPicker.all") }]
      : [];
  }, [exclude, snapshot, locale, projectId, visits, t]);
};

const ROW_CLASS = "min-h-14 gap-3 rounded-xl px-2.5 py-2";

type BodyProps = Omit<PersonPickerDialogProps, "open" | "onOpenChange"> & {
  /** Closes the dialog; a picker that stands in a page has none. */
  onDone?: () => void;
};

/** The search and its results, for the dialog and for a page of its own. */
export const PersonPickerPanel = ({
  title,
  exclude,
  onPick,
  onCreate,
  surnames = NO_SURNAMES,
  onName,
  initialQuery = "",
  onDone,
}: BodyProps) => {
  const { t } = useTranslation();
  const snapshot = useSnapshot();
  const locale = useLocale();
  const projectId = useHistory((state) => state.projectId);
  // Searched as typed, not deferred: Enter right after typing must take
  // the entry for what stands in the field, not for an earlier text.
  const excluded = useMemo(() => new Set(exclude), [exclude]);
  const index = useMemo(
    () => buildPickerIndex(snapshot, locale),
    [snapshot, locale]
  );
  const [query, setQuery] = useState(() =>
    searchPersons(index, initialQuery, { exclude: excluded, limit: 1 }).total >
    0
      ? initialQuery
      : ""
  );
  const result = useMemo(
    () =>
      searchPersons(index, query, {
        exclude: excluded,
        limit: RESULT_LIMIT,
      }),
    [index, query, excluded]
  );
  const startGroups = useStartGroups(excluded);
  const searching = query.trim() !== "";
  const named = result.hits.filter((hit) => hit.match === "name");
  const phonetic = result.hits.filter((hit) => hit.match === "phonetic");
  const available = snapshot.persons.size - excluded.size;
  const typed = query.trim();
  const creates = onCreate !== undefined;
  const offers = useMemo(
    () => (creates ? namesToCreate(typed, surnames) : []),
    [creates, typed, surnames]
  );
  const canName = onName !== undefined && typed !== "";
  const controller = useMemo(() => createCommandController(), []);
  const preferred = searching
    ? preferredEntry(
        result.hits,
        offers[0] ? `${CREATE}${offers[0].text}` : undefined
      )
    : null;
  useLayoutEffect(() => {
    controller.setValue(preferred);
  }, [controller, preferred]);
  const isEmpty = searching
    ? result.hits.length === 0 && offers.length === 0 && !canName
    : startGroups.length === 0;

  let status = t("count.persons", { count: Math.max(available, 0) });
  if (searching) {
    status =
      result.total > result.hits.length
        ? t("personPicker.more", {
            shown: result.hits.length,
            total: result.total,
          })
        : t("personPicker.found", { count: result.total });
  }

  return (
    <Command
      autoHighlight={false}
      controller={controller}
      filter={false}
      onAction={(personId: string) => {
        onDone?.();
        if (personId.startsWith(CREATE)) {
          onCreate?.(personId.slice(CREATE.length));
          return;
        }
        if (personId === AS_NAME) {
          onName?.(typed);
          return;
        }
        rememberPick(projectId, personId);
        onPick(personId);
      }}
      onQueryChange={(next: string) => {
        setQuery(next);
      }}
      query={query}
    >
      <div className="border-border flex items-center gap-2 border-b px-4">
        <SearchIcon
          aria-hidden="true"
          className="text-muted-foreground size-4 shrink-0"
        />
        <CommandInput
          aria-label={title}
          className="h-12 w-full border-0 bg-transparent outline-none"
          // A name put in for the user is typed over at once.
          onFocus={(event) => {
            event.currentTarget.select();
          }}
          placeholder={t("personPicker.placeholder")}
        />
      </div>
      {isEmpty ? (
        <CommandEmpty className="text-muted-foreground px-4 py-10 text-center text-sm">
          {searching
            ? t("personPicker.noMatch", { query: query.trim() })
            : t("personPicker.nobody")}
        </CommandEmpty>
      ) : null}
      <CommandList className="urahn-scroll max-h-[min(28rem,60dvh)] p-1.5">
        {searching ? (
          <>
            {named.length > 0 ? (
              <CommandGroup>
                {named.map((hit) => (
                  <CommandItem
                    className={ROW_CLASS}
                    key={hit.id}
                    value={hit.id}
                  >
                    <PersonResult personId={hit.id} query={query} />
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {phonetic.length > 0 ? (
              <CommandGroup>
                <CommandGroupLabel>
                  {t("personPicker.soundsAlike")}
                </CommandGroupLabel>
                {phonetic.map((hit) => (
                  <CommandItem
                    className={ROW_CLASS}
                    key={hit.id}
                    value={hit.id}
                  >
                    <PersonResult personId={hit.id} />
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {offers.length > 0 ? (
              <CommandGroup>
                {offers.map((offer) => (
                  <CommandItem
                    className={ROW_CLASS}
                    key={offer.text}
                    value={`${CREATE}${offer.text}`}
                  >
                    <span className="bg-control flex size-8 shrink-0 items-center justify-center rounded-full">
                      <UserPlusIcon aria-hidden="true" className="size-4" />
                    </span>
                    <span className="min-w-0 truncate font-medium">
                      {t("personPicker.create", { name: offer.label })}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {canName ? (
              <CommandGroup>
                <CommandItem className={ROW_CLASS} value={AS_NAME}>
                  <NameMark>
                    <UserRoundPenIcon aria-hidden="true" className="size-4" />
                  </NameMark>
                  <span className="min-w-0 truncate font-medium">
                    {t("personPicker.asName", { name: typed })}
                  </span>
                </CommandItem>
              </CommandGroup>
            ) : null}
          </>
        ) : (
          startGroups.map((group) => (
            <CommandGroup key={group.key}>
              <CommandGroupLabel>{group.label}</CommandGroupLabel>
              {group.ids.map((id) => (
                <CommandItem className={ROW_CLASS} key={id} value={id}>
                  <PersonResult badge={group.badge} personId={id} />
                </CommandItem>
              ))}
            </CommandGroup>
          ))
        )}
      </CommandList>
      <div className="border-border text-muted-foreground flex items-center gap-4 border-t px-4 py-2 text-[0.6875rem]">
        <span aria-live="polite" className="flex-1">
          {status}
        </span>
        <span aria-hidden="true" data-key-hint="">
          ↑↓ {t("personPicker.keys.move")}
        </span>
        <span aria-hidden="true" data-key-hint="">
          ↵ {t("personPicker.keys.pick")}
        </span>
        {onDone ? (
          <span aria-hidden="true" data-key-hint="">
            esc {t("personPicker.keys.close")}
          </span>
        ) : null}
      </div>
    </Command>
  );
};

/**
 * The one way to choose a person: a search dialog that starts with the
 * likely candidates (recently chosen, recently opened, home person) and
 * narrows down as you type, including names that only sound alike.
 */
export const PersonPickerDialog = ({
  open,
  onOpenChange,
  title,
  description,
  exclude,
  onPick,
  onCreate,
  surnames,
  onName,
  initialQuery,
}: PersonPickerDialogProps) => (
  <Dialog onOpenChange={onOpenChange} open={open}>
    <DialogBackdrop />
    <DialogContent data-size="palette">
      <div className="px-4 pt-3.5">
        <DialogTitle className="font-display text-base font-semibold">
          {title}
        </DialogTitle>
        {description ? (
          <DialogDescription className="text-muted-foreground text-sm">
            {description}
          </DialogDescription>
        ) : null}
      </div>
      {open ? (
        <PersonPickerPanel
          exclude={exclude}
          initialQuery={initialQuery}
          onCreate={onCreate}
          onName={onName}
          onDone={() => {
            onOpenChange(false);
          }}
          onPick={onPick}
          surnames={surnames}
          title={title}
        />
      ) : null}
    </DialogContent>
  </Dialog>
);
