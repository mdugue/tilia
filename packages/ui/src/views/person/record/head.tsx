import { SEXES, toCanonical } from "@tilia/core";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { CameraIcon } from "lucide-react";
import { useMemo, useState } from "react";

import type { NameDraft } from "../../../components/editors/name-draft";
import { PersonAvatar } from "../../../components/person-avatar";
import { SexDot } from "../../../components/person-text";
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
import { useLabels } from "../../../lib/labels";
import { useSnapshot } from "../../../state/app";
import { useAgeLabel } from "../detail/age-label";
import { LIVING_VALUES, VITAL_TYPES } from "../edit/draft";
import type { PersonDraft } from "../edit/draft";
import { MEDIA_SECTION_ID } from "../edit/media-section";
import { summarize } from "../summary";
import { PersonKin } from "./kin";
import type { DraftProps } from "./kin";
import { Lineage } from "./lineage";
import { PersonNames } from "./names";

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
            {[
              labels.date(vital.date),
              labels.place(vital.placeId, 2),
              vital.extra,
            ]
              .filter(Boolean)
              .join(", ") || "–"}
          </dd>
        </div>
      ))}
    </dl>
  );
};

const GLYPH = { birth: "*", death: "†" } as const;

/** Birth and death as the page shows them: stored, or as typed so far. */
const useVitals = (personId: string, draft: PersonDraft): Vital[] => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  const snapshot = useSnapshot();
  const labels = useLabels();
  const ageLabel = useAgeLabel();
  const summary = useMemo(
    () => summarize(snapshot, personId),
    [snapshot, personId]
  );
  if (editing) {
    return VITAL_TYPES.flatMap((type) => {
      const { date, placeId } = draft.vitals[type];
      return date || placeId
        ? [
            {
              date: date ? toCanonical(date) : null,
              glyph: GLYPH[type],
              label: t(`domain:eventType.${type}`),
              placeId,
            },
          ]
        : [];
    });
  }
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
  /** The portrait chosen on this page, which may not be saved yet. */
  portraitId: string | null;
}

const FACE = "size-24 max-md:size-16";

const Portrait = ({ personId, portraitId }: PortraitProps) => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  const snapshot = useSnapshot();
  const stored = snapshot.persons.get(personId)?.primaryMediaId ?? null;
  const staged =
    editing && portraitId && portraitId !== stored
      ? snapshot.media.get(portraitId)?.thumbnailDataUrl
      : null;
  const face = staged ? (
    <img
      alt=""
      className={`${FACE} rounded-full object-cover`}
      draggable={false}
      src={staged}
    />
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
  return (
    <button
      aria-label={t("edit.portrait.change")}
      className="group relative shrink-0 rounded-full"
      onClick={() => {
        const section = document.querySelector(`#${MEDIA_SECTION_ID}`);
        section?.scrollIntoView({ behavior: "smooth", block: "center" });
        section?.querySelector("button")?.focus({ preventScroll: true });
      }}
      type="button"
    >
      {face}
      <span className="bg-elevated border-border text-muted-foreground group-hover:text-foreground absolute end-0 bottom-0 flex size-7 items-center justify-center rounded-full border">
        <CameraIcon aria-hidden="true" className="size-4" />
      </span>
    </button>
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
    const facts = [
      t(`domain:sex.${stored.sex}`),
      stored.living === "living" ? t("basics.living.living") : "",
      stored.isPrivate ? t("basics.privateBadge") : "",
    ].filter(Boolean);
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
          label: t(`domain:sex.${sex}`),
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
          label: t(`basics.living.${value}`),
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
  const full = labels.person(personId);
  if (editing && draft) {
    return (
      <span data-slot="record-name">
        <TextValue
          label={t("name.given")}
          look="title"
          onChange={(given) => {
            onChange({ given });
          }}
          saved={saved?.given}
          value={draft.given}
        />
        <TextValue
          label={t("name.surname")}
          look="title"
          onChange={(surname) => {
            onChange({ surname });
          }}
          saved={saved?.surname}
          value={draft.surname}
        />
      </span>
    );
  }
  const given = saved?.given.trim() ?? "";
  const surname = saved?.surname.trim() ?? "";
  if (given && surname && full === `${given} ${surname}`) {
    return (
      <span data-slot="record-name">
        <Value look="title">{given}</Value>
        <Value look="title">{surname}</Value>
      </span>
    );
  }
  return <Value look="title">{full}</Value>;
};

interface PersonHeadProps extends IdentityProps {
  personId: string;
}

/**
 * Who the page is about: portrait, name and vital facts, with the nearest
 * relatives beside them. While editing, the name and the facts about the
 * person are fields in the same places.
 */
export const PersonHead = ({
  personId,
  draft,
  patch,
  stored,
}: PersonHeadProps) => {
  const vitals = useVitals(personId, draft);
  const [primary] = draft.names;
  const [saved] = stored.names;
  const { t } = useTranslation("persons");
  const editing = useEditing();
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
      <div className="grid items-start gap-x-10 gap-y-6 pb-4 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,21rem)]">
        <div className="flex min-w-0 items-start gap-6 max-md:gap-4">
          <Portrait personId={personId} portraitId={draft.portraitId} />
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
              <VitalLines vitals={vitals} />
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
        <PersonKin draft={draft} patch={patch} personId={personId} />
      </div>
    </RecordBlock>
  );
};
