import { Button } from "@ui-sdk/react/button";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { likelyCalendar } from "@urahn/core";
import type { FeastCalendar, MediaItem, Sex } from "@urahn/core";
import {
  CalendarCheckIcon,
  ImageOffIcon,
  ScanTextIcon,
  UserCheckIcon,
  UserPlusIcon,
} from "lucide-react";
import { useMemo, useState } from "react";

import { ActionBar } from "../../components/action-bar";
import { useChangesLine, useEditSession } from "../../components/edit-session";
import type { FieldDraft } from "../../components/edit-session";
import {
  OptionSelect,
  TextAreaField,
  TextField,
} from "../../components/editors/form-parts";
import { Page } from "../../components/page";
import { PersonText } from "../../components/person-text";
import { PlacePicker } from "../../components/pickers";
import { RecordMissing } from "../../components/record-page";
import { useLocale, useTranslation } from "../../i18n";
import { useDraftDiff, useSnapshot } from "../../state/app";
import { useRoute } from "../../state/router";
import { EmptyState } from "../empty-state";
import { isImage, effectiveMimeType } from "../media/logic";
import { RegionCropper } from "../media/region-cropper";
import { mediaTitleOf } from "../media/thumb";
import { useOriginal } from "../media/use-original";
import {
  candidatesFor,
  countChanges,
  emptyEntry,
  knownBaptism,
  problemOf,
  readEntryDate,
  shownDate,
  writeEntry,
} from "./entry";
import type { BaptismEntry, NamedPerson } from "./entry";

const YEAR = /\b(?<year>1[0-9]{3})\b/u;

type Who = "child" | "father" | "mother";

const SEX_OF: Record<Who, Sex | null> = {
  child: null,
  father: "M",
  mother: "F",
};

interface PersonFieldsProps {
  who: Who;
  person: NamedPerson;
  sex: Sex | null;
  onChange: (person: NamedPerson) => void;
}

/** Given name and surname as written, and the persons of the tree they may mean. */
const PersonFields = ({ who, person, sex, onChange }: PersonFieldsProps) => {
  const { t } = useTranslation("workbench");
  const snapshot = useSnapshot();
  const candidates = useMemo(
    () => candidatesFor(snapshot, person, sex),
    [snapshot, person, sex]
  );
  return (
    <fieldset className="border-border flex min-w-0 flex-col gap-2 rounded-xl border p-3">
      <legend className="px-1 text-xs font-medium">{t(`who.${who}`)}</legend>
      <div className="grid grid-cols-2 gap-2">
        <TextField
          label={t("given")}
          onChange={(given) => {
            onChange({ ...person, given, matchId: null });
          }}
          value={person.given}
        />
        <TextField
          label={t("surname")}
          onChange={(surname) => {
            onChange({ ...person, matchId: null, surname });
          }}
          value={person.surname}
        />
      </div>
      {candidates.length > 0 ? (
        <div className="flex flex-col gap-1">
          <p className="text-muted-foreground m-0 text-xs">{t("maybe")}</p>
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {candidates.map((candidate) => {
              const chosen = person.matchId === candidate.personId;
              return (
                <li key={candidate.personId}>
                  <Button
                    aria-pressed={chosen}
                    className="w-full justify-start"
                    data-variant={chosen ? "solid" : "ghost"}
                    onClick={() => {
                      onChange({
                        ...person,
                        matchId: chosen ? null : candidate.personId,
                      });
                    }}
                  >
                    {chosen ? <UserCheckIcon aria-hidden="true" /> : null}
                    <PersonText
                      detail={t(`reason.${candidate.reason}`)}
                      personId={candidate.personId}
                    />
                  </Button>
                </li>
              );
            })}
          </ul>
          <p className="text-muted-foreground m-0 flex items-center gap-1 text-xs">
            {person.matchId ? null : (
              <UserPlusIcon aria-hidden="true" className="size-3.5" />
            )}
            {person.matchId ? t("linked") : t("newPerson")}
          </p>
        </div>
      ) : null}
    </fieldset>
  );
};

interface ScanProps {
  item: MediaItem;
  region: BaptismEntry["region"];
  onRegion: (region: BaptismEntry["region"]) => void;
}

/** The scan, with the frame around the entry. */
const Scan = ({ item, region, onRegion }: ScanProps) => {
  const { t } = useTranslation("workbench");
  const { original } = useOriginal(item, true);
  const [failed, setFailed] = useState(false);
  if (failed || original.status === "missing") {
    return <EmptyState icon={<ImageOffIcon />} title={t("noScan")} />;
  }
  if (original.status !== "ready") {
    return null;
  }
  return (
    <div className="flex flex-col gap-2">
      <RegionCropper
        alt={mediaTitleOf(item)}
        region={region}
        label={t("frame")}
        onCommit={onRegion}
        onError={() => {
          setFailed(true);
        }}
        source={original.url}
      />
      <p className="text-muted-foreground m-0 text-xs">{t("frameHint")}</p>
    </div>
  );
};

const CALENDARS: readonly FeastCalendar[] = ["GREGORIAN", "JULIAN"];

const isCalendar = (value: string | null): value is FeastCalendar =>
  value === "GREGORIAN" || value === "JULIAN";

interface DateBlockProps {
  entry: BaptismEntry;
  onChange: (patch: Partial<BaptismEntry>) => void;
  chosen: FeastCalendar | null;
  onCalendar: (calendar: FeastCalendar) => void;
}

/** The date as written, the calendar, and the day it comes to. */
const DateBlock = ({ entry, onChange, chosen, onCalendar }: DateBlockProps) => {
  const { t } = useTranslation("workbench");
  const locale = useLocale();
  const year = Number(YEAR.exec(entry.dateText)?.groups?.year ?? 0);
  const likely = year ? likelyCalendar(year) : null;
  const date = readEntryDate(entry.dateText, entry.calendar, locale);
  const resultLine = (() => {
    if (date.kind === "feast") {
      return t("feastResult", {
        date: shownDate(date.date, locale),
        how: date.reading.explanation,
        weekday: date.reading.weekday,
        context: date.reading.explanation.startsWith(date.reading.weekday)
          ? "same"
          : undefined,
      });
    }
    if (date.kind === "plain") {
      return shownDate(date.date, locale);
    }
    return null;
  })();
  return (
    <fieldset className="border-border flex min-w-0 flex-col gap-2 rounded-xl border p-3">
      <legend className="px-1 text-xs font-medium">{t("dateLegend")}</legend>
      <TextField
        description={t("dateHint")}
        label={t("dateText")}
        onChange={(dateText) => {
          onChange({ dateText });
        }}
        placeholder={t("datePlaceholder")}
        value={entry.dateText}
      />
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl
          aria-label={t("calendar")}
          onValueChange={(next: string | null) => {
            if (isCalendar(next)) {
              onCalendar(next);
            }
          }}
          value={entry.calendar}
        >
          <SegmentedControlIndicator />
          {CALENDARS.map((calendar) => (
            <SegmentedControlItem key={calendar} value={calendar}>
              {t(`calendars.${calendar}`)}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        {year && likely === null && chosen === null ? (
          <span className="text-warning text-xs">{t("calendarOpen")}</span>
        ) : null}
      </div>
      {resultLine ? (
        <p className="bg-accent-soft m-0 flex items-start gap-2 rounded-lg px-3 py-2 text-sm">
          <CalendarCheckIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0"
          />
          {resultLine}
        </p>
      ) : null}
      <TextField
        label={t("birthText")}
        onChange={(birthText) => {
          onChange({ birthText });
        }}
        placeholder={t("birthPlaceholder")}
        value={entry.birthText}
      />
    </fieldset>
  );
};

const SEXES: readonly Sex[] = ["M", "F", "U"];

/** The entry form beside the scan. */
const Workbench = ({ item }: { item: MediaItem }) => {
  const { t } = useTranslation("workbench");
  const snapshot = useSnapshot();
  const route = useRoute();
  const editing = route.view === "workbench" && route.edit === true;
  const [entry, setEntry] = useState(emptyEntry);
  const [chosen, setChosen] = useState<FeastCalendar | null>(null);
  const locale = useLocale();

  const patch = (next: Partial<BaptismEntry>) => {
    setEntry((current) => {
      const merged = { ...current, ...next };
      if (chosen === null && next.dateText !== undefined) {
        const year = Number(YEAR.exec(next.dateText)?.groups?.year ?? 0);
        merged.calendar = (year && likelyCalendar(year)) || "GREGORIAN";
      }
      // The child takes the father's surname until it is typed itself.
      if (next.father && current.child.surname === current.father.surname) {
        merged.child = { ...merged.child, surname: next.father.surname };
      }
      return merged;
    });
  };

  const date = readEntryDate(entry.dateText, entry.calendar, locale);
  const known = knownBaptism(snapshot, entry);
  const problem = problemOf(entry, date);
  const title = mediaTitleOf(item);
  const fields: FieldDraft = {
    changes: countChanges(entry),
    problem: problem ? t(`problem.${problem}`) : null,
    write: (tx) => {
      writeEntry(tx, {
        date,
        entry,
        locale,
        mediaId: item.id,
        mediaTitle: title,
        snapshot,
      });
    },
  };
  const changes = useDraftDiff().size + fields.changes;
  const actions = useEditSession({
    active: editing,
    back: () => ({ id: item.id, view: "media" }),
    changes,
    fields,
  });
  const status = useChangesLine(changes);

  return (
    <Page
      actions={<ActionBar actions={actions} label={t("title")} />}
      subtitle={changes > 0 ? status : title}
      title={t("title")}
      variant="flush"
    >
      <div className="grid h-full min-h-0 md:grid-cols-[minmax(0,1.2fr)_minmax(22rem,1fr)]">
        <div className="urahn-scroll bg-muted min-h-0 overflow-y-auto p-4">
          <Scan
            item={item}
            onRegion={(region) => {
              patch({ region });
            }}
            region={entry.region}
          />
        </div>
        <div className="urahn-scroll border-border flex min-h-0 flex-col gap-3 overflow-y-auto p-4 md:border-s">
          <p className="text-muted-foreground m-0 flex items-center gap-2 text-sm">
            <ScanTextIcon aria-hidden="true" className="size-4 shrink-0" />
            {t("lead")}
          </p>
          <DateBlock
            chosen={chosen}
            entry={entry}
            onCalendar={(calendar) => {
              setChosen(calendar);
              setEntry((current) => ({ ...current, calendar }));
            }}
            onChange={patch}
          />
          {known ? (
            <p className="bg-accent-soft m-0 rounded-lg px-3 py-2 text-sm">
              {t("knownBaptism")}
            </p>
          ) : null}
          <PlacePicker
            label={t("parish")}
            onChange={(placeId) => {
              patch({ placeId });
            }}
            value={entry.placeId}
          />
          <PersonFields
            onChange={(child) => {
              patch({ child });
            }}
            person={entry.child}
            sex={entry.sex === "U" ? null : entry.sex}
            who="child"
          />
          <OptionSelect
            label={t("sex")}
            onChange={(sex) => {
              patch({ sex });
            }}
            options={SEXES.map((sex) => ({
              label: t(`sexes.${sex}`),
              value: sex,
            }))}
            value={entry.sex}
          />
          {(["father", "mother"] as const).map((who) => (
            <PersonFields
              key={who}
              onChange={(person) => {
                patch({ [who]: person });
              }}
              person={entry[who]}
              sex={SEX_OF[who]}
              who={who}
            />
          ))}
          <TextAreaField
            label={t("godparents")}
            onChange={(godparents) => {
              patch({ godparents });
            }}
            placeholder={t("godparentsPlaceholder")}
            value={entry.godparents}
          />
          <TextField
            label={t("page")}
            onChange={(page) => {
              patch({ page });
            }}
            value={entry.page}
          />
          <TextAreaField
            label={t("transcription")}
            onChange={(transcription) => {
              patch({ transcription });
            }}
            rows={4}
            value={entry.transcription}
          />
          <p className="text-muted-foreground m-0 text-xs">{t("saveHint")}</p>
        </div>
      </div>
    </Page>
  );
};

/**
 * The church-book workbench (`#/workbench/<mediaId>/edit`): frame one entry
 * on a scan, fill in what it says, and Save turns it into persons, a
 * baptism and a citation that shows the framed part of the page.
 */
export const WorkbenchView = () => {
  const route = useRoute();
  const snapshot = useSnapshot();
  const id = route.view === "workbench" ? route.id : "";
  const item = snapshot.media.get(id);
  if (!item) {
    return <RecordMissing icon={<ImageOffIcon />} section="media" />;
  }
  if (!isImage(effectiveMimeType(item))) {
    return <RecordMissing icon={<ImageOffIcon />} section="media" />;
  }
  return <Workbench item={item} />;
};
