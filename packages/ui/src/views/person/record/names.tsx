import { Button } from "@ui-sdk/react/button";
import { Collapsible, CollapsiblePanel } from "@ui-sdk/react/collapsible";
import { useId, useState } from "react";
import type { ReactNode } from "react";

import {
  hasNameParts,
  isNicknameOnly,
  nameDraftLabel,
} from "../../../components/editors/name-draft";
import type { NameDraft } from "../../../components/editors/name-draft";
import {
  citationCountOf,
  CitationLines,
  EvidenceMark,
  useClaimEvidence,
} from "../../../components/panels/evidence";
import { Add, Fact, Facts } from "../../../components/record-field";
import { RecordBlock, useEditing } from "../../../components/record-page";
import { useLocale, useTranslation } from "../../../i18n";
import { useSnapshot } from "../../../state/app";
import { newNameEntry, withPrimaryName } from "../edit/draft";
import type { NameEntry, PersonDraft } from "../edit/draft";
import type { DraftProps } from "./kin";
import { formLabel, formText } from "./name-forms";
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
  const locale = useLocale();
  const editing = useEditing();
  const [primary, ...further] = names;
  const items: Item[] = [];
  /** The same name in other scripts, right after the name it belongs to. */
  const pushForms = (entry: NameEntry) => {
    for (const [index, form] of entry.forms.entries()) {
      const value = formText(form);
      if (value) {
        items.push({
          entry,
          key: `${entry.key}-form-${index}`,
          label: formLabel(form, locale, t("name.form")),
          part: "given",
          value,
        });
      }
    }
  };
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
    pushForms(primary);
  }
  for (const entry of further) {
    if (hasNameParts(entry) || entry.key === shownKey) {
      items.push({
        entry,
        key: entry.key,
        // A name of nothing but a nickname is one, whatever its kind says.
        label: isNicknameOnly(entry)
          ? t("name.nickname")
          : t(`domain:nameType.${entry.type}`),
        part: "given",
        value: nameDraftLabel(entry) || t("edit.name.blank"),
      });
      pushForms(entry);
    }
  }
  return items;
};

/** A stored name's label in the list of its citations. */
const nameLabel = (
  entry: NameEntry,
  primary: boolean,
  t: (key: string) => string
) => (primary ? t("evidence.claim.name") : nameDraftLabel(entry));

/**
 * The citations of the names while reading: one mark at the end of the
 * line for all of them, and under it, the citations by name.
 */
const useNamesEvidence = (names: readonly NameEntry[]) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const [open, setOpen] = useState(false);
  const id = useId();
  const cited = names.flatMap((entry, index) => {
    if (entry.id === null) {
      return [];
    }
    const count = citationCountOf(snapshot, { id: entry.id, kind: "name" });
    return count > 0
      ? [{ count, id: entry.id, label: nameLabel(entry, index === 0, t) }]
      : [];
  });
  const count = cited.reduce((sum, entry) => sum + entry.count, 0);
  if (count === 0) {
    return { mark: null, panel: null };
  }
  const labelled = cited.length > 1 || cited[0]?.id !== names[0]?.id;
  return {
    mark: (
      <EvidenceMark
        claim={t("evidence.claim.name")}
        controls={id}
        count={count}
        onToggle={() => {
          setOpen((now) => !now);
        }}
        open={open}
      />
    ),
    panel: (
      <Collapsible open={open}>
        <CollapsiblePanel hiddenUntilFound id={id}>
          <div className="flex flex-col gap-1 pt-1 pb-2">
            {cited.map((entry) => (
              <div key={entry.id}>
                {labelled ? (
                  <span className="text-muted-foreground text-xs">
                    {entry.label}
                  </span>
                ) : null}
                <CitationLines target={{ id: entry.id, kind: "name" }} />
              </div>
            ))}
          </div>
        </CollapsiblePanel>
      </Collapsible>
    ),
  };
};

/** The citations of a stored name while its parts are unfolded. */
const NameEvidence = ({ id, claim }: { id: string; claim: string }) => {
  const { t } = useTranslation("sources");
  const evidence = useClaimEvidence({ id, kind: "name" }, claim);
  return (
    <div className="flex flex-col pb-2">
      <Facts>
        <Fact label={t("citations.title")}>
          <div className="flex min-h-(--urahn-control-height) items-center">
            <div className="-ms-1.5">{evidence.mark}</div>
          </div>
        </Fact>
      </Facts>
      {evidence.panel}
    </div>
  );
};

interface NamesLineProps {
  items: readonly Item[];
  /** Reading: the count of the names' citations. */
  mark: ReactNode;
  isShown: (key: string) => boolean;
  onToggle: (entry: NameEntry, part: NamePart) => void;
}

/** The same line in both states; while editing its entries can be pressed. */
const NamesLine = ({ items, mark, isShown, onToggle }: NamesLineProps) => {
  const editing = useEditing();
  return editing ? (
    <div data-pressable="" data-slot="record-names">
      {items.map((item) => (
        <Button
          aria-expanded={isShown(item.entry.key)}
          data-variant="ghost"
          key={item.key}
          onClick={() => {
            onToggle(item.entry, item.part);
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
      {mark}
    </p>
  );
};

interface NameAddsProps {
  onAddName: () => void;
  /** Unfolds the parts of the primary name; none without a name. */
  onToggleParts: (() => void) | null;
  partsOpen: boolean;
  adds: ReactNode;
}

/** The ways to add a name or a part of it, closing the head's column. */
const NameAdds = ({
  onAddName,
  onToggleParts,
  partsOpen,
  adds,
}: NameAddsProps) => {
  const { t } = useTranslation("persons");
  return (
    <RecordBlock>
      <div className="flex flex-wrap gap-x-3">
        {onToggleParts ? (
          <Add
            expanded={partsOpen}
            label={t("edit.name.moreParts")}
            onAdd={onToggleParts}
            short={t("edit.name.partsShort")}
          />
        ) : null}
        <Add
          label={t("edit.name.add")}
          onAdd={onAddName}
          short={t("edit.name.furtherOne")}
        />
        {adds}
      </div>
    </RecordBlock>
  );
};

type ShownNameProps = Omit<Parameters<typeof NameParts>[0], "key"> & {
  isPrimary: boolean;
};

/** A name with all its parts, and while it is stored, its citations. */
const ShownName = ({ isPrimary, ...props }: ShownNameProps) => {
  const { t } = useTranslation("persons");
  const { entry } = props;
  return (
    <>
      <NameParts {...props} />
      {entry.id ? (
        <NameEvidence
          claim={nameLabel(entry, isPrimary, t)}
          id={entry.id}
          key={entry.id}
        />
      ) : null}
    </>
  );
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
  const evidence = useNamesEvidence(stored.names);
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
  const partsOpen = () => primary !== undefined && isShown(primary.key);
  const toggleParts = () => {
    if (primary === undefined) {
      return;
    }
    if (isShown(primary.key)) {
      close();
    } else {
      show(primary, "nickname");
    }
  };
  const line = (
    <NamesLine
      isShown={isShown}
      items={items}
      mark={evidence.mark}
      onToggle={toggle}
    />
  );
  // One list of children for both states, so what stands under the names
  // keeps its place (and its state) when the page is edited or read again.
  return (
    <>
      {items.length > 0 || (!editing && evidence.mark) ? line : null}
      {editing ? null : evidence.panel}
      <Collapsible className="-mt-2" open={open}>
        <CollapsiblePanel>
          {current ? (
            <ShownName
              entry={current}
              focus={open ? (shown?.part ?? null) : null}
              isPrimary={current.key === primary?.key}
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
        <NameAdds
          adds={adds}
          onAddName={addName}
          onToggleParts={primary ? toggleParts : null}
          partsOpen={partsOpen()}
        />
      ) : null}
    </>
  );
};
