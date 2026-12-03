import { Button } from "@ui-sdk/react/button";
import { Collapsible, CollapsiblePanel } from "@ui-sdk/react/collapsible";
import { useState } from "react";
import type { ReactNode } from "react";

import {
  hasNameParts,
  nameDraftLabel,
} from "../../../components/editors/name-draft";
import type { NameDraft } from "../../../components/editors/name-draft";
import { Add } from "../../../components/record-field";
import { RecordBlock, useEditing } from "../../../components/record-page";
import { useTranslation } from "../../../i18n";
import { newNameEntry, withPrimaryName } from "../edit/draft";
import type { NameEntry, PersonDraft } from "../edit/draft";
import type { DraftProps } from "./kin";
import { BESIDE_TITLE, NameParts } from "./name-parts";
import type { NamePart } from "./name-parts";

/** Parts of the primary name the title does not show while reading. */
const READ_PARTS = ["callName", "nickname"] as const;

interface Item {
  key: string;
  /** What kind of name or name part this is. */
  label: string;
  value: string;
  /** The name it belongs to, which pressing it shows with all parts. */
  entry: NameEntry;
  /** The part of that name the entry stands for. */
  part: NamePart;
}

/** The name whose parts are shown, and where the cursor went. */
interface Shown {
  key: string;
  part: NamePart;
  /** `false` while the parts close: they are still there, on their way out. */
  open: boolean;
}

/** A further name that was added and has nothing typed into it yet. */
const isBlank = (entry: NameEntry): boolean =>
  entry.id === null && !hasNameParts(entry);

/**
 * The entries of the line: parts of the primary name, then every further
 * name. One without anything in it is listed only while it is filled in
 * (`shownKey`).
 */
const useItems = (
  names: readonly NameEntry[],
  shownKey: string | null
): Item[] => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  const [primary, ...further] = names;
  const items: Item[] = [];
  if (primary) {
    for (const part of editing ? BESIDE_TITLE : READ_PARTS) {
      const value = primary[part].trim();
      if (value) {
        items.push({
          entry: primary,
          key: part,
          label: t(`name.${part}`),
          part,
          value,
        });
      }
    }
  }
  for (const entry of further) {
    if (hasNameParts(entry) || entry.key === shownKey) {
      items.push({
        entry,
        key: entry.key,
        label: t(`domain:nameType.${entry.type}`),
        part: "given",
        value: nameDraftLabel(entry) || t("edit.name.blank"),
      });
    }
  }
  return items;
};

interface PersonNamesProps extends DraftProps {
  stored: PersonDraft;
  /** What stands between the names and the ways to add to them. */
  children: ReactNode;
  /** Further ways to add something to the head, after those for names. */
  adds?: ReactNode;
}

/**
 * What a person is called beyond the name in the title, as one quiet line
 * under it: the call name, a nickname, and every further name with its
 * kind. While editing, an entry shows its name with all parts right under
 * the line, as fields of the page's draft like the two in the title. The
 * ways to add a name or a part of the name close the head's column, so
 * nothing above them moves when the page changes its state.
 */
export const PersonNames = ({
  draft,
  patch,
  stored,
  children,
  adds,
}: PersonNamesProps) => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  const [shown, setShown] = useState<Shown | null>(null);
  if (!editing && shown) {
    // The page is read again: the next time it is edited nothing is open.
    setShown(null);
  }
  const [primary, ...further] = draft.names;
  const current = shown
    ? draft.names.find((entry) => entry.key === shown.key)
    : undefined;
  const open = editing && shown?.open === true && current !== undefined;
  const items = useItems(
    editing ? draft.names : stored.names,
    open ? current.key : null
  );
  const isShown = (key: string): boolean => open && shown.key === key;
  const show = (entry: NameEntry, part: NamePart) => {
    setShown({ key: entry.key, open: true, part });
  };
  /** The parts stay while they close: they are on their way out. */
  const close = () => {
    setShown((now) => (now ? { ...now, open: false } : null));
  };
  /** Shows a name at one of its parts, or closes it when it is there. */
  const toggle = (entry: NameEntry, part: NamePart) => {
    if (isShown(entry.key) && shown?.part === part) {
      close();
    } else {
      show(entry, part);
    }
  };
  const change = (key: string, changes: Partial<NameDraft>) => {
    patch({
      names: draft.names.map((entry) =>
        entry.key === key ? { ...entry, ...changes } : entry
      ),
    });
  };
  const addName = () => {
    // A name that was added and left empty is the one to fill in.
    const blank = further.find(isBlank);
    const entry = blank ?? newNameEntry(false);
    if (!blank) {
      patch({ names: [...draft.names, entry] });
    }
    show(entry, "given");
  };
  // The same line in both states; while editing its entries can be pressed.
  const line = editing ? (
    <div data-pressable="" data-slot="record-names">
      {items.map((item) => (
        <Button
          aria-expanded={isShown(item.entry.key)}
          data-variant="ghost"
          key={item.key}
          onClick={() => {
            toggle(item.entry, item.part);
          }}
        >
          <span className="text-foreground">
            <span className="text-muted-foreground">{item.label}</span>{" "}
            {item.value}
          </span>
        </Button>
      ))}
    </div>
  ) : (
    <p className="m-0" data-slot="record-names">
      {items.map((item) => (
        <span key={item.key}>
          <span className="text-muted-foreground">{item.label}</span>{" "}
          {item.value}
        </span>
      ))}
    </p>
  );
  // One list of children for both states, so what stands under the names
  // keeps its place (and its state) when the page is edited or read again.
  return (
    <>
      {items.length > 0 ? line : null}
      <Collapsible className="-mt-2" open={open}>
        <CollapsiblePanel>
          {current ? (
            <NameParts
              entry={current}
              focus={open ? (shown?.part ?? null) : null}
              key={current.key}
              onChange={(changes) => {
                change(current.key, changes);
              }}
              onPrimary={() => {
                patch({ names: withPrimaryName(draft.names, current.key) });
                setShown(null);
              }}
              onRemove={() => {
                patch({
                  names: draft.names.filter(
                    (entry) => entry.key !== current.key
                  ),
                });
                setShown(null);
              }}
              saved={stored.names.find((entry) => entry.key === current.key)}
            />
          ) : null}
        </CollapsiblePanel>
      </Collapsible>
      {children}
      {editing ? (
        <RecordBlock>
          <div className="flex flex-wrap gap-x-3">
            <Add
              label={t("edit.name.add")}
              onAdd={addName}
              short={t("edit.name.furtherOne")}
            />
            {primary ? (
              <Add
                expanded={isShown(primary.key)}
                label={t("edit.name.moreParts")}
                onAdd={() => {
                  if (isShown(primary.key)) {
                    close();
                  } else {
                    show(primary, "prefix");
                  }
                }}
                short={t("edit.name.partsShort")}
              />
            ) : null}
            {adds}
          </div>
        </RecordBlock>
      ) : null}
    </>
  );
};
