import {
  Combobox,
  ComboboxClear,
  ComboboxContent,
  ComboboxCreate,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemText,
  ComboboxLabel,
  ComboboxList,
} from "@ui-sdk/react/combobox";
import { collatorFor, normalizeName, placeLabel } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { MapPinPlusIcon, XIcon } from "lucide-react";
import { useMemo } from "react";
import type { ReactElement } from "react";

import { useLocale, useTranslation } from "../i18n";
import { addNewPlace, newPlaceOf } from "../lib/new-place";
import { change } from "../lib/run";
import { useSnapshot } from "../state/app";

interface Option {
  value: string;
  label: string;
  keywords: string[];
  detail: string;
}

export interface PickerProps {
  label: string;
  value: string | null;
  onChange: (id: string | null) => void;
  placeholder?: string;
  /** Ids that must not be offered (e.g. the person being edited). */
  exclude?: readonly string[];
}

/**
 * The last entry of a picker, which makes a record from what was typed and
 * chooses it: Enter takes it when nothing in the list matches.
 */
interface CreateOffer {
  /** What the entry says for the text typed so far. */
  render: (query: string) => ReactElement | null;
  /** Makes the record; its id, or undefined when nothing was made. */
  create: (query: string) => Promise<string | undefined>;
}

const MAX_VISIBLE = 60;

const byLabel = (locale: string) => {
  const collator = collatorFor(locale);
  return (a: Option, b: Option): number => collator.compare(a.label, b.label);
};

const OptionPicker = ({
  label,
  value,
  onChange,
  placeholder,
  options,
  offer,
}: Omit<PickerProps, "exclude"> & {
  options: Option[];
  offer?: CreateOffer;
}) => {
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
      onValueChange={(next: string | string[] | null) => {
        onChange(typeof next === "string" ? next : null);
      }}
      value={value}
    >
      <div className="flex min-w-0 flex-col gap-1.5">
        <ComboboxLabel>{label}</ComboboxLabel>
        <div className="relative">
          <ComboboxInput
            className={value ? "w-full pe-8" : "w-full"}
            placeholder={placeholder}
          />
          {value ? (
            <ComboboxClear aria-label={t("actions.remove")}>
              <XIcon aria-hidden="true" />
            </ComboboxClear>
          ) : null}
        </div>
      </div>
      <ComboboxContent>
        {/* With an offer to make the record, the list is never empty. */}
        {offer ? null : (
          <ComboboxEmpty>{t("shell:palette.empty")}</ComboboxEmpty>
        )}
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
        {offer ? (
          <ComboboxCreate
            onCreate={async (query: string) => {
              const id = await offer.create(query);
              if (id) {
                onChange(id);
              }
            }}
          >
            {(state: { query: string }) => offer.render(state.query)}
          </ComboboxCreate>
        ) : null}
      </ComboboxContent>
    </Combobox>
  );
};

const NewPlaceEntry = ({ query }: { query: string }) => {
  const { t } = useTranslation("places");
  const snapshot = useSnapshot();
  const plan = newPlaceOf(snapshot, query);
  if (!plan) {
    return null;
  }
  return (
    <>
      <MapPinPlusIcon aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">
        {t("picker.create", { name: plan.name })}
      </span>
      {plan.within ? (
        <span className="text-muted-foreground shrink-0 truncate text-xs">
          {t("picker.within", { place: plan.within })}
        </span>
      ) : null}
    </>
  );
};

const placesByTree = new WeakMap<TreeSnapshot, Map<string, Option[]>>();

/**
 * Every place with its whole chain, sorted: made once for a tree, since the
 * edit page of a long life holds a picker for each of its events.
 */
const placeOptions = (snapshot: TreeSnapshot, locale: string): Option[] => {
  const known = placesByTree.get(snapshot) ?? new Map<string, Option[]>();
  placesByTree.set(snapshot, known);
  const options =
    known.get(locale) ??
    [...snapshot.places.values()]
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
      .toSorted(byLabel(locale));
  known.set(locale, options);
  return options;
};

/**
 * Searchable place selector showing the full hierarchy. A place the tree
 * does not know yet is made from what was typed ("Neustadt, Bayern" inside
 * the Bayern it knows) and chosen at once; on an edit page it joins the
 * draft like every other change.
 */
export const PlacePicker = ({
  exclude,
  canCreate = true,
  ...props
}: PickerProps & {
  /** False where a new place would be stored at once (a dialog). */
  canCreate?: boolean;
}) => {
  const locale = useLocale();
  const snapshot = useSnapshot();
  const options = useMemo(() => {
    const all = placeOptions(snapshot, locale);
    const hidden = new Set(exclude);
    return hidden.size === 0
      ? all
      : all.filter((option) => !hidden.has(option.value));
  }, [snapshot, exclude, locale]);
  const offer: CreateOffer | undefined = canCreate
    ? {
        create: async (query) => {
          const plan = newPlaceOf(snapshot, query);
          return plan ? await change((tx) => addNewPlace(tx, plan)) : undefined;
        },
        render: (query) => <NewPlaceEntry query={query} />,
      }
    : undefined;
  return <OptionPicker {...props} offer={offer} options={options} />;
};

/** Searchable selector of a source, by title, author and call number. */
export const SourcePicker = ({ exclude, ...props }: PickerProps) => {
  const { sources } = useSnapshot();
  const locale = useLocale();
  const options = useMemo(() => {
    const hidden = new Set(exclude);
    return [...sources.values()]
      .filter(({ id }) => !hidden.has(id))
      .map((source) => ({
        detail: source.callNumber ?? "",
        keywords: [
          normalizeName(
            [
              source.title,
              source.author,
              source.callNumber,
              source.abbreviation,
            ]
              .filter(Boolean)
              .join(" ")
          ),
        ],
        label: source.title,
        value: source.id,
      }))
      .toSorted(byLabel(locale));
  }, [sources, exclude, locale]);
  return <OptionPicker {...props} options={options} />;
};

/** Searchable selector of an archive. */
export const RepositoryPicker = ({ exclude, ...props }: PickerProps) => {
  const { repositories } = useSnapshot();
  const locale = useLocale();
  const options = useMemo(() => {
    const hidden = new Set(exclude);
    return [...repositories.values()]
      .filter(({ id }) => !hidden.has(id))
      .map(({ address, id, name }) => ({
        detail: "",
        keywords: [normalizeName(`${name} ${address ?? ""}`)],
        label: name,
        value: id,
      }))
      .toSorted(byLabel(locale));
  }, [repositories, exclude, locale]);
  return <OptionPicker {...props} options={options} />;
};
