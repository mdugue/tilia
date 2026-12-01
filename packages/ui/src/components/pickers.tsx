import { normalizeName, placeLabel } from "@tilia/core";
import {
  Combobox,
  ComboboxClear,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemText,
  ComboboxLabel,
  ComboboxList,
} from "@ui-sdk/react/combobox";
import { XIcon } from "lucide-react";
import { useMemo } from "react";

import { useTranslation } from "../i18n";
import { useSnapshot } from "../state/app";

interface Option {
  value: string;
  label: string;
  keywords: string[];
  detail: string;
}

interface PickerProps {
  label: string;
  value: string | null;
  onChange: (id: string | null) => void;
  placeholder?: string;
  /** Ids that must not be offered (e.g. the person being edited). */
  exclude?: readonly string[];
  required?: boolean;
  /**
   * `false` when the owner never accepts an empty value (it would keep the
   * old one): the picker then refuses to be cleared instead of drifting
   * away from the state it shows.
   */
  clearable?: boolean;
}

const MAX_VISIBLE = 60;

const OptionPicker = ({
  label,
  value,
  onChange,
  placeholder,
  options,
  required,
  clearable = true,
}: Omit<PickerProps, "exclude"> & { options: Option[] }) => {
  const { t } = useTranslation();
  const details = useMemo(
    () => new Map(options.map((option) => [option.value, option.detail])),
    [options]
  );
  return (
    <Combobox
      autoHighlight
      filter="contains"
      items={options}
      onValueChange={(next: string | string[] | null, change) => {
        const id = typeof next === "string" ? next : null;
        if (id === null && !clearable) {
          change.cancel();
          return;
        }
        onChange(id);
      }}
      required={required}
      value={value}
    >
      <div className="flex min-w-0 flex-col gap-1.5">
        <ComboboxLabel>{label}</ComboboxLabel>
        <div className="relative">
          <ComboboxInput
            className={value && clearable ? "w-full pe-8" : "w-full"}
            placeholder={placeholder}
          />
          {value && clearable ? (
            <ComboboxClear
              aria-label={t("actions.remove")}
              className="absolute inset-y-0 end-1 my-auto"
            >
              <XIcon aria-hidden="true" />
            </ComboboxClear>
          ) : null}
        </div>
      </div>
      <ComboboxContent>
        <ComboboxEmpty>{t("shell:palette.empty")}</ComboboxEmpty>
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
                  <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                    {details.get(entry.value)}
                  </span>
                </ComboboxItem>
              ) : null
            )
          }
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
};

/** Searchable place selector showing the full hierarchy. */
export const PlacePicker = ({ exclude, ...props }: PickerProps) => {
  const snapshot = useSnapshot();
  const options = useMemo(() => {
    const hidden = new Set(exclude);
    return [...snapshot.places.values()]
      .filter((place) => !hidden.has(place.id))
      .map((place) => {
        const label = placeLabel(snapshot, place.id);
        const alternative = (snapshot.placeNamesByPlace.get(place.id) ?? [])
          .map((name) => name.name)
          .join(" ");
        return {
          detail: "",
          keywords: [normalizeName(`${label} ${alternative}`)],
          label,
          value: place.id,
        };
      })
      .toSorted((a, b) => a.label.localeCompare(b.label));
  }, [snapshot, exclude]);
  return <OptionPicker {...props} options={options} />;
};
