import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import type { ReactNode } from "react";

import {
  hasNameParts,
  nameDraftLabel,
} from "../../../components/editors/name-draft";
import { Add } from "../../../components/record-field";
import { RecordBlock, useEditing } from "../../../components/record-page";
import { useTranslation } from "../../../i18n";
import { newNameEntry, withPrimaryName } from "../edit/draft";
import type { NameEntry, PersonDraft } from "../edit/draft";
import type { DraftProps } from "./kin";
import { NameDialog } from "./name-dialog";
import type { NameRequest } from "./name-dialog";

/** Parts of the primary name the title does not show while reading. */
const READ_PARTS = ["callName", "nickname"] as const;

/** While editing the title is two fields, so every other part is listed. */
const EDIT_PARTS = [
  "prefix",
  "surnamePrefix",
  "suffix",
  "callName",
  "nickname",
] as const;

interface Item {
  key: string;
  /** What kind of name or name part this is. */
  label: string;
  value: string;
  /** The name it belongs to, which pressing it opens. */
  entry: NameEntry;
}

interface PersonNamesProps extends DraftProps {
  stored: PersonDraft;
  /** What stands between the names and the ways to add to them. */
  children: ReactNode;
}

/**
 * What a person is called beyond the name in the title, as one quiet line
 * under it: the call name, a nickname, and every further name with its
 * kind. While editing, an entry opens its name with all parts, and the
 * ways to add a name or a part of the name close the head's column, so
 * nothing above them moves.
 */
export const PersonNames = ({
  draft,
  patch,
  stored,
  children,
}: PersonNamesProps) => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  const [request, setRequest] = useState<NameRequest | null>(null);
  const [primary, ...further] = editing ? draft.names : stored.names;
  const items: Item[] = [];
  if (primary) {
    for (const part of editing ? EDIT_PARTS : READ_PARTS) {
      const value = primary[part].trim();
      if (value) {
        items.push({
          entry: primary,
          key: part,
          label: t(`name.${part}`),
          value,
        });
      }
    }
  }
  for (const entry of further) {
    if (hasNameParts(entry)) {
      items.push({
        entry,
        key: entry.key,
        label: t(`domain:nameType.${entry.type}`),
        value: nameDraftLabel(entry),
      });
    }
  }
  if (!editing) {
    return (
      <>
        {items.length > 0 ? (
          <p className="m-0" data-slot="record-names">
            {items.map((item) => (
              <span key={item.key}>
                <span className="text-muted-foreground">{item.label}</span>{" "}
                {item.value}
              </span>
            ))}
          </p>
        ) : null}
        {children}
      </>
    );
  }
  const close = () => {
    setRequest(null);
  };
  const applied = (entry: NameEntry): NameEntry[] =>
    draft.names.some((name) => name.key === entry.key)
      ? draft.names.map((name) =>
          name.key === entry.key
            ? { ...entry, isPrimary: name.isPrimary }
            : name
        )
      : [...draft.names, entry];
  return (
    <>
      {items.length > 0 ? (
        <div data-pressable="" data-slot="record-names">
          {items.map((item) => (
            <Button
              data-variant="ghost"
              key={item.key}
              onClick={() => {
                setRequest({ entry: item.entry, isNew: false });
              }}
            >
              <span className="text-foreground">
                <span className="text-muted-foreground">{item.label}</span>{" "}
                {item.value}
              </span>
            </Button>
          ))}
        </div>
      ) : null}
      {children}
      <RecordBlock>
        <div className="flex flex-wrap gap-x-3">
          <Add
            label={t("edit.name.add")}
            onAdd={() => {
              setRequest({
                entry: { ...newNameEntry(false), given: primary?.given ?? "" },
                isNew: true,
              });
            }}
            short={t("edit.name.furtherOne")}
          />
          {primary ? (
            <Add
              label={t("edit.name.moreParts")}
              onAdd={() => {
                setRequest({ entry: primary, isNew: false });
              }}
              short={t("edit.name.partsShort")}
            />
          ) : null}
        </div>
      </RecordBlock>
      <NameDialog
        onApply={(entry) => {
          patch({ names: applied(entry) });
          close();
        }}
        onClose={close}
        onPrimary={(entry) => {
          patch({ names: withPrimaryName(applied(entry), entry.key) });
          close();
        }}
        onRemove={() => {
          patch({
            names: draft.names.filter(
              (name) => name.key !== request?.entry.key
            ),
          });
          close();
        }}
        request={request}
      />
    </>
  );
};
