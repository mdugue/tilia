import { normalizeName } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemText,
  ComboboxLabel,
  ComboboxList,
} from "@ui-sdk/react/combobox";
import { BookPlusIcon, XIcon } from "lucide-react";
import { useMemo } from "react";

import { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { TextField } from "./form-parts";

const MAX_VISIBLE = 60;

interface SourcePickerProps {
  sourceId: string | null;
  /** Title of a source to create on save; `null` while picking. */
  newTitle: string | null;
  onChange: (next: {
    sourceId: string | null;
    newTitle: string | null;
  }) => void;
}

const ExistingSource = ({ sourceId, onChange }: SourcePickerProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const { options, details } = useMemo(() => {
    const list = [...snapshot.sources.values()]
      .map((source) => ({
        detail: source.abbreviation ?? t(`domain:sourceType.${source.type}`),
        keywords: [
          normalizeName(
            [source.title, source.abbreviation, source.author]
              .filter(Boolean)
              .join(" ")
          ),
        ],
        label: source.title,
        value: source.id,
      }))
      .toSorted((a, b) => a.label.localeCompare(b.label));
    return {
      details: new Map(list.map((option) => [option.value, option.detail])),
      options: list,
    };
  }, [snapshot, t]);

  return (
    <div className="flex flex-col gap-1">
      <Combobox
        autoHighlight
        filter="contains"
        items={options}
        onValueChange={(next: string | string[] | null) => {
          onChange({
            newTitle: null,
            sourceId: typeof next === "string" ? next : null,
          });
        }}
        required
        value={sourceId}
      >
        <ComboboxLabel>{t("citationEditor.source")}</ComboboxLabel>
        <ComboboxInput
          className="w-full"
          placeholder={t("citationEditor.sourcePlaceholder")}
        />
        <ComboboxContent>
          <ComboboxEmpty>{t("citationEditor.noSources")}</ComboboxEmpty>
          <ComboboxList>
            {(state) =>
              state.items.slice(0, MAX_VISIBLE).map((entry) =>
                typeof entry === "object" &&
                "value" in entry &&
                typeof entry.value === "string" ? (
                  <ComboboxItem
                    key={entry.value}
                    label={entry.label}
                    value={entry.value}
                  >
                    <ComboboxItemText className="min-w-0 flex-1 truncate" />
                    <span className="text-muted-foreground shrink-0 text-xs">
                      {details.get(entry.value)}
                    </span>
                  </ComboboxItem>
                ) : null
              )
            }
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <div>
        <Button
          data-variant="ghost"
          onClick={() => {
            onChange({ newTitle: "", sourceId });
          }}
          type="button"
        >
          <BookPlusIcon aria-hidden="true" />
          {t("citationEditor.newSource")}
        </Button>
      </div>
    </div>
  );
};

/**
 * Source of a citation: search the existing ones, or name a new source
 * that is created together with the citation.
 */
export const SourcePicker = (props: SourcePickerProps) => {
  const { t } = useTranslation("persons");
  const { sourceId, newTitle, onChange } = props;
  if (newTitle === null) {
    return <ExistingSource {...props} />;
  }
  return (
    <div className="flex items-end gap-2">
      <TextField
        autoFocus
        className="min-w-0 flex-1"
        description={t("citationEditor.newSourceHint")}
        label={t("citationEditor.newSourceTitle")}
        onChange={(title) => {
          onChange({ newTitle: title, sourceId });
        }}
        value={newTitle}
      />
      <Button
        aria-label={t("citationEditor.cancelNewSource")}
        className="mb-6"
        data-variant="ghost"
        onClick={() => {
          onChange({ newTitle: null, sourceId });
        }}
        type="button"
      >
        <XIcon aria-hidden="true" />
      </Button>
    </div>
  );
};
