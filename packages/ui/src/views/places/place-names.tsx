import {
  addPlaceName,
  dateToColumns,
  fromCanonical,
  placeNames,
} from "@tilia/core";
import type { HistoricalDate, PlaceName } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

import { TextField } from "../../components/data-table/toolbar";
import { DateField } from "../../components/date-field";
import { Section } from "../../components/page";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";

/** `"new"` adds a name, a row edits it, `null` keeps the dialog closed. */
type Editing = PlaceName | "new" | null;

interface Draft {
  name: string;
  language: string;
  date: HistoricalDate | null;
}

const draftOf = (entry: PlaceName | "new"): Draft =>
  entry === "new"
    ? { date: null, language: "", name: "" }
    : {
        date: entry.dateValue ? fromCanonical(entry.dateValue) : null,
        language: entry.language ?? "",
        name: entry.name,
      };

interface NameFormProps {
  placeId: string;
  entry: PlaceName | "new";
  onDone: () => void;
}

const NameForm = ({ placeId, entry, onDone }: NameFormProps) => {
  const { t } = useTranslation("places");
  const [draft, setDraft] = useState(() => draftOf(entry));
  const patch = (changes: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  };

  const save = async () => {
    const name = draft.name.trim();
    const language = draft.language.trim() || null;
    const saved = await run(async () => {
      await mutate((tx) => {
        if (entry === "new") {
          addPlaceName(tx, placeId, { date: draft.date, language, name });
        } else {
          tx.update(placeNames, entry.id, {
            language,
            name,
            ...dateToColumns(draft.date),
          });
        }
      });
      return true;
    });
    if (saved) {
      onDone();
    }
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <div>
        <DialogTitle>
          {entry === "new" ? t("names.add") : t("names.edit")}
        </DialogTitle>
        <DialogDescription>{t("names.description")}</DialogDescription>
      </div>
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <TextField
          autoFocus
          label={t("names.name")}
          onChange={(name) => {
            patch({ name });
          }}
          required
          value={draft.name}
        />
        <TextField
          label={t("names.language")}
          onChange={(language) => {
            patch({ language });
          }}
          value={draft.language}
        />
      </div>
      <DateField
        label={t("names.period")}
        onChange={(date) => {
          patch({ date });
        }}
        value={draft.date}
      />
      <div className="flex justify-end gap-2" data-slot="form-actions">
        <DialogClose>{t("common:actions.cancel")}</DialogClose>
        <Button
          data-variant="solid"
          disabled={draft.name.trim() === ""}
          type="submit"
        >
          {t("common:actions.save")}
        </Button>
      </div>
    </form>
  );
};

const removeName = async (nameId: string): Promise<void> => {
  await run(async () => {
    await mutate((tx) => {
      tx.remove(placeNames, nameId);
    });
  });
};

/** Historical and foreign-language names of a place with their validity. */
export const PlaceNames = ({ placeId }: { placeId: string }) => {
  const { t } = useTranslation("places");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const [editing, setEditing] = useState<Editing>(null);
  const names = snapshot.placeNamesByPlace.get(placeId) ?? [];

  return (
    <Section
      actions={
        <Button
          data-variant="ghost"
          onClick={() => {
            setEditing("new");
          }}
        >
          <PlusIcon aria-hidden="true" />
          {t("names.add")}
        </Button>
      }
      title={t("names.title")}
    >
      {names.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t("names.empty")}</p>
      ) : (
        <ul className="border-border bg-elevated divide-border flex flex-col divide-y rounded-lg border">
          {names.map((entry) => (
            <li
              className="flex items-center gap-2 py-1 ps-3 pe-1"
              key={entry.id}
            >
              <span className="min-w-0 flex-1 truncate">
                <span className="font-medium">{entry.name}</span>
                {entry.language ? (
                  <span className="text-muted-foreground ms-2 text-xs uppercase">
                    {entry.language}
                  </span>
                ) : null}
              </span>
              <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                {labels.date(entry.dateValue)}
              </span>
              <Button
                aria-label={t("names.editNamed", { name: entry.name })}
                data-variant="ghost"
                onClick={() => {
                  setEditing(entry);
                }}
              >
                <PencilIcon aria-hidden="true" />
              </Button>
              <Button
                aria-label={t("names.removeNamed", { name: entry.name })}
                data-variant="ghost"
                onClick={() => {
                  void removeName(entry.id);
                }}
              >
                <Trash2Icon aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Dialog
        onOpenChange={(open: boolean) => {
          if (!open) {
            setEditing(null);
          }
        }}
        open={editing !== null}
      >
        <DialogBackdrop />
        <DialogContent>
          {editing ? (
            <NameForm
              entry={editing}
              key={editing === "new" ? "new" : editing.id}
              onDone={() => {
                setEditing(null);
              }}
              placeId={placeId}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </Section>
  );
};
