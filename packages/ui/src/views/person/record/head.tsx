import { Collapsible, CollapsiblePanel } from "@ui-sdk/react/collapsible";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import {
  formatName,
  outdatedRecordYearOf,
  primaryName,
  referenceNumbersOf,
  SEXES,
} from "@urahn/core";
import { CameraIcon, CropIcon } from "lucide-react";
import { useId, useMemo, useState } from "react";

import { DateField } from "../../../components/date-field";
import type { NameDraft } from "../../../components/editors/name-draft";
import { FaceImage, PersonAvatar } from "../../../components/person-avatar";
import { SexDot } from "../../../components/person-text";
import { PlacePicker } from "../../../components/pickers";
import { PlaceLine } from "../../../components/place-link";
import {
  Add,
  ChoiceValue,
  Control,
  TextValue,
  Value,
} from "../../../components/record-field";
import {
  RecordBlock,
  RecordTitle,
  useEditing,
} from "../../../components/record-page";
import { useTranslation } from "../../../i18n";
import { faceFrame } from "../../../lib/face-frame";
import { useLabels } from "../../../lib/labels";
import { useSnapshot } from "../../../state/app";
import { useAgeLabel } from "../detail/age-label";
import {
  cropOf,
  isVitalEmpty,
  LIVING_VALUES,
  VITAL_TYPES,
} from "../edit/draft";
import type { DraftPatch, PersonDraft, VitalDraft } from "../edit/draft";
import { useAddMedia } from "../edit/media-section";
import { summarize } from "../summary";
import type { DraftProps } from "./kin";
import { Lineage } from "./lineage";
import { PersonNames } from "./names";
import { PortraitCrop } from "./portrait-crop";

interface Vital {
  glyph: string;
  label: string;
  /** Canonical date. */
  date: string | null;
  placeId: string | null;
  extra?: string;
}

const VitalLines = ({ vitals }: { vitals: readonly Vital[] }) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  if (vitals.length === 0) {
    return (
      <p className="record-label text-muted-foreground m-0">
        {t("header.noVitals")}
      </p>
    );
  }
  return (
    <dl className="m-0 flex flex-col text-sm leading-relaxed">
      {vitals.map((vital) => (
        <div className="flex gap-2" key={vital.label}>
          <dt className="text-muted-foreground w-3 shrink-0 text-center">
            <span aria-hidden="true">{vital.glyph}</span>
            <span className="sr-only">{vital.label}</span>
          </dt>
          <dd className="m-0 min-w-0">
            <PlaceLine
              fallback="–"
              parts={[
                labels.date(vital.date),
                { levels: 2, placeId: vital.placeId },
                vital.extra,
              ]}
              slot={`head:${vital.label}`}
            />
          </dd>
        </div>
      ))}
    </dl>
  );
};

/**
 * The numbers the person is known by in some list (a family book, an
 * ahnentafel), each with the name of its list. Kept from the GEDCOM file
 * and shown the same while reading and editing.
 */
const ReferenceNumbers = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const numbers = referenceNumbersOf(snapshot, personId);
  if (numbers.length === 0) {
    return null;
  }
  return (
    <ul
      aria-label={t("header.numbers")}
      className="text-muted-foreground m-0 flex list-none flex-col p-0 text-xs leading-relaxed"
    >
      {numbers.map(({ type, value }, index) => (
        // oxlint-disable-next-line react/no-array-index-key -- a file may give the same number twice
        <li key={index}>
          <span className="text-foreground tabular-nums">
            {t("header.numberShort")} {value}
          </span>
          {type ? ` · ${type}` : ""}
        </li>
      ))}
    </ul>
  );
};

/**
 * For a person who may still live, the year their sources end (a family
 * book "as of 2012"): what the tree says of them may be out of date.
 * Shown the same while editing, so nothing below it moves.
 */
const RecordedUntil = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const snapshot = useSnapshot();
  const year = useMemo(
    () => outdatedRecordYearOf(snapshot, personId),
    [snapshot, personId]
  );
  if (year === null) {
    return null;
  }
  return (
    <p className="text-muted-foreground m-0 text-xs">
      {t("header.recordedUntil", { year: labels.year(year) })}
    </p>
  );
};

const GLYPH = { birth: "*", death: "†" } as const;

/**
 * Birth and death as fields, where the page reads them: the two dates
 * nearly every person gets stand first, not at the two ends of the life
 * further down. They are the same draft as the rows there, which hold
 * what else belongs to them (citations, people, a cause).
 */
const VitalFields = ({ draft, patch }: DraftProps) => {
  const { t } = useTranslation("persons");
  const types = VITAL_TYPES.filter(
    (type) =>
      type === "birth" ||
      draft.living !== "living" ||
      !isVitalEmpty(draft.vitals.death)
  );
  return (
    <div
      className="flex flex-col gap-1"
      data-quiet-labels
      data-slot="record-vitals"
    >
      {types.map((type) => {
        const vital = draft.vitals[type];
        const name = t(`domain:eventType.${type}`);
        const set = (changes: Partial<VitalDraft>) => {
          patch({
            vitals: { ...draft.vitals, [type]: { ...vital, ...changes } },
          });
        };
        return (
          <fieldset
            className="m-0 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 border-0 p-0"
            key={type}
          >
            <legend className="sr-only">{name}</legend>
            <span
              className="text-muted-foreground w-3 shrink-0 text-center text-sm"
              title={name}
            >
              <span aria-hidden="true">{GLYPH[type]}</span>
            </span>
            <span className="w-44 min-w-0 max-md:flex-[1_1_9.5rem]">
              <DateField
                className="w-full"
                label={t(`header.vitalDate.${type}`)}
                onChange={(date) => {
                  set({ date });
                }}
                value={vital.date}
                variant="inline"
              />
            </span>
            <span className="w-72 min-w-0 max-md:basis-full">
              <PlacePicker
                label={t(`header.vitalPlace.${type}`)}
                onChange={(placeId) => {
                  set({ placeId });
                }}
                placeholder={t("eventEditor.placePlaceholder")}
                value={vital.placeId}
              />
            </span>
          </fieldset>
        );
      })}
    </div>
  );
};

/** Birth and death as the page reads them. */
const useVitals = (personId: string): Vital[] => {
  const snapshot = useSnapshot();
  const labels = useLabels();
  const ageLabel = useAgeLabel();
  const summary = useMemo(
    () => summarize(snapshot, personId),
    [snapshot, personId]
  );
  const { birth, death } = summary;
  return [
    ...(birth
      ? [
          {
            date: birth.dateValue,
            glyph: birth.type === "birth" ? "*" : "~",
            label: labels.event(birth),
            placeId: birth.placeId,
          },
        ]
      : []),
    ...(death
      ? [
          {
            date: death.dateValue,
            extra: summary.ageAtDeath
              ? ageLabel(summary.ageAtDeath)
              : undefined,
            glyph: death.type === "death" ? "†" : "□",
            label: labels.event(death),
            placeId: death.placeId,
          },
        ]
      : []),
  ];
};

interface PortraitProps {
  personId: string;
  draft: PersonDraft;
  patch: (changes: DraftPatch) => void;
  /** The place to say where the face is, while it is unfolded. */
  cropId: string;
  cropOpen: boolean;
  onToggleCrop: () => void;
}

const FACE = "size-24 max-md:size-16";

/**
 * The portrait. Editing, it is a button: without a picture it opens the
 * file picker, with one it unfolds the place that says where the face is
 * and offers another picture.
 */
const Portrait = ({
  personId,
  draft,
  patch,
  cropId,
  cropOpen,
  onToggleCrop,
}: PortraitProps) => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  const { busy, pick } = useAddMedia(personId, patch);
  const snapshot = useSnapshot();
  const stored = snapshot.persons.get(personId)?.primaryMediaId ?? null;
  const item =
    editing && draft.portraitId
      ? snapshot.media.get(draft.portraitId)
      : undefined;
  // What the page holds may differ from what is stored: another picture,
  // or another part of it.
  const staged =
    item?.thumbnailDataUrl &&
    (item.id !== stored || draft.mediaCrops[item.id] !== undefined)
      ? item.thumbnailDataUrl
      : null;
  const face =
    staged && item ? (
      <span
        className={`${FACE} relative inline-flex overflow-hidden rounded-full`}
      >
        <FaceImage
          frame={faceFrame(cropOf(snapshot, personId, draft, item.id), item)}
          source={staged}
        />
      </span>
    ) : (
      <PersonAvatar
        className="max-md:size-16 max-md:text-xl"
        morph={{ hero: true }}
        personId={personId}
        size="xl"
      />
    );
  if (!editing) {
    return face;
  }
  const Badge = item ? CropIcon : CameraIcon;
  return (
    <button
      aria-controls={item ? cropId : undefined}
      aria-expanded={item ? cropOpen : undefined}
      aria-label={t(item ? "edit.portrait.crop" : "edit.portrait.change")}
      className="group relative shrink-0 rounded-full"
      disabled={busy}
      onClick={() => {
        if (item) {
          onToggleCrop();
        } else {
          pick({ portrait: true });
        }
      }}
      title={t(item ? "edit.portrait.crop" : "edit.portrait.change")}
      type="button"
    >
      {face}
      <span className="bg-elevated border-border text-muted-foreground group-hover:text-foreground absolute end-0 bottom-0 flex size-7 items-center justify-center rounded-full border">
        <Badge aria-hidden="true" className="size-4" />
      </span>
    </button>
  );
};

/** The unfolded place under the head that says where the face is. */
const PortraitCropPanel = ({
  personId,
  draft,
  patch,
  id,
  open,
}: {
  personId: string;
  draft: PersonDraft;
  patch: (changes: DraftPatch) => void;
  id: string;
  open: boolean;
}) => {
  const snapshot = useSnapshot();
  const { busy, pick } = useAddMedia(personId, patch);
  const item = draft.portraitId
    ? snapshot.media.get(draft.portraitId)
    : undefined;
  return (
    <Collapsible open={open && item !== undefined}>
      <CollapsiblePanel id={id}>
        {item ? (
          <PortraitCrop
            busy={busy}
            item={item}
            key={item.id}
            onChange={(region) => {
              patch({
                mediaCrops: { ...draft.mediaCrops, [item.id]: region },
              });
            }}
            onPick={() => {
              pick({ portrait: true });
            }}
            region={cropOf(snapshot, personId, draft, item.id)}
          />
        ) : null}
      </CollapsiblePanel>
    </Collapsible>
  );
};

interface IdentityProps extends DraftProps {
  stored: PersonDraft;
}

/**
 * Sex, whether the person lives, and the private mark. Reading: one quiet
 * line. Editing: small controls on that same line.
 */
const Identity = ({ draft, patch, stored }: IdentityProps) => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  if (!editing) {
    // What is not known is not said: "Unbekannt" alone tells nobody what.
    const facts = [
      stored.sex === "U" ? "" : t(`domain:sex.${stored.sex}`),
      stored.living === "living" ? t("basics.living.living") : "",
      stored.isPrivate ? t("basics.privateBadge") : "",
    ].filter(Boolean);
    if (facts.length === 0) {
      return null;
    }
    return (
      <p
        className="text-muted-foreground m-0 text-xs"
        data-slot="record-inline"
      >
        <SexDot sex={stored.sex} />
        {facts.join(", ")}
      </p>
    );
  }
  return (
    <div data-slot="record-inline">
      <SexDot sex={draft.sex} />
      <ChoiceValue
        label={t("sex")}
        onChange={(sex) => {
          patch({ sex });
        }}
        open
        options={SEXES.map((sex) => ({
          // Each control says what it is about when it is not known.
          label: sex === "U" ? t("basics.sexUnknown") : t(`domain:sex.${sex}`),
          value: sex,
        }))}
        saved={stored.sex}
        value={draft.sex}
      />
      <ChoiceValue
        label={t("basics.living.label")}
        onChange={(living) => {
          patch({ living });
        }}
        open
        options={LIVING_VALUES.map((value) => ({
          label: t(`basics.livingChoice.${value}`),
          value,
        }))}
        saved={stored.living}
        value={draft.living}
      />
      <Control changed={draft.isPrivate !== stored.isPrivate}>
        <label
          className="text-muted-foreground flex items-center gap-2 ps-1 text-xs"
          title={t("basics.privateHint")}
        >
          <Switch
            aria-label={t("basics.private")}
            checked={draft.isPrivate}
            onCheckedChange={(isPrivate: boolean) => {
              patch({ isPrivate });
            }}
          >
            <SwitchThumb />
          </Switch>
          {t("basics.private")}
        </label>
      </Control>
    </div>
  );
};

interface NameProps {
  personId: string;
  /** The name as typed so far, and as stored. */
  draft: NameDraft | undefined;
  saved: NameDraft | undefined;
  onChange: (changes: Partial<NameDraft>) => void;
}

/**
 * The name that leads the page. Editing: given names and surname as two
 * fields on one line. Reading: the same two boxes without their edges, so
 * no letter moves between the states; a name that has more to it (a
 * title, a name at birth) is set as one text.
 */
const Name = ({ personId, draft, saved, onChange }: NameProps) => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  const labels = useLabels();
  const snapshot = useSnapshot();
  // The page shows the name as entered; its other scripts stand under it.
  const full =
    formatName(primaryName(snapshot, personId)) || labels.person(personId);
  if (editing && draft) {
    const given = (
      <TextValue
        key="given"
        label={t("name.given")}
        look="title"
        onChange={(next) => {
          onChange({ given: next });
        }}
        saved={saved?.given}
        value={draft.given}
      />
    );
    const surname = (
      <TextValue
        key="surname"
        label={t("name.surname")}
        look="title"
        onChange={(next) => {
          onChange({ surname: next });
        }}
        saved={saved?.surname}
        value={draft.surname}
      />
    );
    return (
      <span data-slot="record-name">
        {draft.surnameFirst ? [surname, given] : [given, surname]}
      </span>
    );
  }
  const given = saved?.given.trim() ?? "";
  const surname = saved?.surname.trim() ?? "";
  const parts = saved?.surnameFirst ? [surname, given] : [given, surname];
  if (given && surname && full === parts.join(" ")) {
    return (
      <span data-slot="record-name">
        {parts.map((part, index) => (
          // oxlint-disable-next-line react/no-array-index-key -- two fixed places
          <Value key={index} look="title">
            {part}
          </Value>
        ))}
      </span>
    );
  }
  return <Value look="title">{full}</Value>;
};

interface PersonHeadProps extends IdentityProps {
  personId: string;
  /** Takes a function too, so a picture that arrives late sees the draft. */
  patch: (changes: DraftPatch) => void;
}

/**
 * Who the page is about: portrait, name and vital facts. While editing,
 * the name and the facts about the person are fields in the same places.
 */
export const PersonHead = ({
  personId,
  draft,
  patch,
  stored,
}: PersonHeadProps) => {
  const vitals = useVitals(personId);
  const [primary] = draft.names;
  const [saved] = stored.names;
  const { t } = useTranslation("persons");
  const editing = useEditing();
  const cropId = useId();
  const [cropOpen, setCropOpen] = useState(false);
  if (!editing && cropOpen) {
    setCropOpen(false);
  }
  const [lineageAsked, setLineageAsked] = useState(false);
  if (!editing && lineageAsked) {
    // The page is read again: an empty field is not kept for the next time.
    setLineageAsked(false);
  }
  const hasLineage = editing
    ? lineageAsked || stored.lineage !== "" || draft.lineage !== ""
    : stored.lineage !== "";
  const patchName = (changes: Partial<NameDraft>) => {
    patch({
      names: draft.names.map((entry, index) =>
        index === 0 ? { ...entry, ...changes } : entry
      ),
    });
  };
  return (
    <RecordBlock>
      <div className="flex min-w-0 items-start gap-6 pb-4 max-md:gap-4">
        <Portrait
          cropId={cropId}
          cropOpen={cropOpen}
          draft={draft}
          onToggleCrop={() => {
            setCropOpen((open) => !open);
          }}
          patch={patch}
          personId={personId}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <RecordTitle id={personId} section="persons">
            <Name
              draft={primary}
              onChange={patchName}
              personId={personId}
              saved={saved}
            />
          </RecordTitle>
          <PersonNames
            adds={
              hasLineage ? null : (
                <Add
                  label={t("lineage.add")}
                  onAdd={() => {
                    setLineageAsked(true);
                  }}
                  short={t("lineage.short")}
                />
              )
            }
            draft={draft}
            patch={patch}
            stored={stored}
          >
            <Identity draft={draft} patch={patch} stored={stored} />
            {editing ? (
              <VitalFields draft={draft} patch={patch} />
            ) : (
              <VitalLines vitals={vitals} />
            )}
            <RecordedUntil personId={personId} />
            <ReferenceNumbers personId={personId} />
            <Lineage
              autoFocus={lineageAsked && draft.lineage === ""}
              draft={draft}
              open={hasLineage}
              patch={patch}
              stored={stored}
            />
          </PersonNames>
        </div>
      </div>
      {editing ? (
        <PortraitCropPanel
          draft={draft}
          id={cropId}
          open={cropOpen}
          patch={patch}
          personId={personId}
        />
      ) : null}
    </RecordBlock>
  );
};
