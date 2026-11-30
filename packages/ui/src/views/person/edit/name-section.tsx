import { Button } from "@ui-sdk/react/button";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronRightIcon,
  PlusIcon,
  StarIcon,
  Trash2Icon,
} from "lucide-react";
import { useState } from "react";

import type { NameDraft } from "../../../components/editors/name-draft";
import { useTranslation } from "../../../i18n";
import { newNameEntry, withMovedName, withPrimaryName } from "./draft";
import type { NameEntry } from "./draft";
import type { SectionProps } from "./identity-section";
import { FormSection, GroupLabel } from "./layout";
import { NameFields } from "./name-fields";

/** How a draft name reads in the list, like the stored one would. */
const labelOf = (entry: NameEntry): string =>
  [entry.prefix, entry.given, entry.surnamePrefix, entry.surname, entry.suffix]
    .map((part) => part.trim())
    .filter((part) => part !== "")
    .join(" ") || entry.nickname.trim();

interface FurtherNameProps {
  entry: NameEntry;
  open: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onToggle: () => void;
  onPatch: (changes: Partial<NameDraft>) => void;
  onMove: (direction: -1 | 1) => void;
  onPrimary: () => void;
  onRemove: () => void;
}

const FurtherName = ({
  entry,
  open,
  canMoveUp,
  canMoveDown,
  onToggle,
  onPatch,
  onMove,
  onPrimary,
  onRemove,
}: FurtherNameProps) => {
  const { t } = useTranslation("persons");
  const label = labelOf(entry) || t("edit.name.blank");
  return (
    <Collapsible
      onOpenChange={(next: boolean) => {
        if (next !== open) {
          onToggle();
        }
      }}
      open={open}
      render={<li />}
    >
      <div className="flex items-center gap-0.5">
        <CollapsibleTrigger className="hover:bg-muted flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-md px-1.5 text-start font-normal">
          <ChevronRightIcon
            aria-hidden="true"
            className={`text-muted-foreground size-4 shrink-0 transition-transform ${open ? "rotate-90" : ""}`}
          />
          <span className="min-w-0 truncate font-medium">{label}</span>
          <span className="text-muted-foreground shrink-0 text-xs">
            {t(`domain:nameType.${entry.type}`)}
          </span>
        </CollapsibleTrigger>
        <Button
          aria-label={t("edit.name.moveUp", { name: label })}
          className="max-md:size-11"
          data-variant="ghost"
          disabled={!canMoveUp}
          onClick={() => {
            onMove(-1);
          }}
        >
          <ArrowUpIcon aria-hidden="true" />
        </Button>
        <Button
          aria-label={t("edit.name.moveDown", { name: label })}
          className="max-md:size-11"
          data-variant="ghost"
          disabled={!canMoveDown}
          onClick={() => {
            onMove(1);
          }}
        >
          <ArrowDownIcon aria-hidden="true" />
        </Button>
        <Button
          aria-label={t("edit.name.makePrimary", { name: label })}
          className="max-md:size-11"
          data-variant="ghost"
          onClick={onPrimary}
        >
          <StarIcon aria-hidden="true" />
        </Button>
        <Button
          aria-label={t("edit.name.remove", { name: label })}
          className="max-md:size-11"
          data-variant="ghost"
          onClick={onRemove}
        >
          <Trash2Icon aria-hidden="true" />
        </Button>
      </div>
      <CollapsiblePanel className="text-foreground">
        <div className="ps-7 pt-2 pb-5">
          <NameFields autoFocus draft={entry} full patch={onPatch} />
        </div>
      </CollapsiblePanel>
    </Collapsible>
  );
};

/**
 * The primary name inline, and below it the further names (married,
 * alias, variants) as a list that can be reordered, expanded and promoted.
 */
export const NameSection = ({
  draft,
  patch,
  autoFocus,
}: SectionProps & { autoFocus: boolean }) => {
  const { t } = useTranslation("persons");
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [primary, ...further] = draft.names;
  const setNames = (names: NameEntry[]) => {
    patch({ names });
  };
  const patchName = (key: string, changes: Partial<NameDraft>) => {
    setNames(
      draft.names.map((entry) =>
        entry.key === key
          ? { ...entry, ...changes, isPrimary: entry.isPrimary }
          : entry
      )
    );
  };
  const add = () => {
    const entry = newNameEntry(false);
    setNames([...draft.names, entry]);
    setOpenKey(entry.key);
  };
  return (
    <FormSection hint={t("edit.name.hint")} title={t("edit.name.title")}>
      {primary ? (
        <NameFields
          autoFocus={autoFocus}
          draft={primary}
          key={primary.key}
          patch={(changes) => {
            patchName(primary.key, changes);
          }}
        />
      ) : null}
      <div className="flex flex-col gap-1">
        {further.length > 0 ? (
          <>
            <GroupLabel>{t("edit.name.further")}</GroupLabel>
            <ul className="flex flex-col">
              {further.map((entry, index) => (
                <FurtherName
                  canMoveDown={index < further.length - 1}
                  canMoveUp={index > 0}
                  entry={entry}
                  key={entry.key}
                  onMove={(direction) => {
                    setNames(withMovedName(draft.names, entry.key, direction));
                  }}
                  onPatch={(changes) => {
                    patchName(entry.key, changes);
                  }}
                  onPrimary={() => {
                    setNames(withPrimaryName(draft.names, entry.key));
                    setOpenKey(null);
                  }}
                  onRemove={() => {
                    setNames(
                      draft.names.filter((name) => name.key !== entry.key)
                    );
                  }}
                  onToggle={() => {
                    setOpenKey(openKey === entry.key ? null : entry.key);
                  }}
                  open={openKey === entry.key}
                />
              ))}
            </ul>
          </>
        ) : null}
        <div className="-ms-2">
          <Button data-variant="ghost" onClick={add}>
            <PlusIcon aria-hidden="true" />
            {t("edit.name.add")}
          </Button>
        </div>
      </div>
    </FormSection>
  );
};
