import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/react/menu";
import {
  addEvent,
  UNION_END_TYPES,
  unionTypesOf,
  yearOf,
} from "@urahn/core";
import type { EventType, FamilyType } from "@urahn/core";
import { PlusIcon } from "lucide-react";

import { EventPeopleLine } from "../../components/editors/event-people";
import { MorphLink } from "../../components/morph";
import { PlaceLine } from "../../components/place-link";
import { useGone } from "../../components/record-field";
import { RecordSection, useEditing } from "../../components/record-page";
import type { RowEdits } from "../../components/row-edits";
import {
  Timeline,
  TIMELINE_INDENT,
  TIMELINE_ROW,
  TIMELINE_TEXT,
  TimelineGone,
  TimelineList,
  TimelineMark,
  yearsOnce,
} from "../../components/timeline";
import { useTranslation } from "../../i18n";
import { yearOfEvent } from "../../lib/event-year";
import { eventTitle, useLabels } from "../../lib/labels";
import { change } from "../../lib/run";
import { useSnapshot } from "../../state/app";
import { eventFieldsOf } from "../person/edit/draft";
import type { EventFields } from "../person/edit/draft";
import { UnionEventRow } from "../person/record/event-row";
import type { FamilyStory, StoryRow } from "./story";
import { framedIds } from "./union-frame";

const NONE: ReadonlySet<string> = new Set();

/**
 * What can be added to the time together. Start and end have their own
 * places while editing (`UnionFrame`), so no kind is offered in both: a
 * way a union ends stands here only once the end is recorded and this is
 * another one (the separation before a divorce).
 */
const quickTypes = (
  story: FamilyStory,
  present: ReadonlySet<EventType>,
  married: boolean
): readonly EventType[] => {
  const furtherEnds = story.ending
    ? UNION_END_TYPES.filter(
        (type) => !present.has(type) && (married || type === "separation")
      )
    : [];
  return ["engagement", "marriage_banns", ...furtherEnds, "custom"];
};

const useYearsIn = (): ((row: StoryRow) => string) => {
  const { t } = useTranslation("families");
  return (row) =>
    row.yearsIn !== null && row.yearsIn > 0
      ? t("page.story.yearsIn", { count: row.yearsIn })
      : "";
};

interface TimeRowProps {
  row: StoryRow;
  year: number | null;
}

/**
 * A row for reading. The union's own events lead; a birth or death among
 * them is context and links to the person it belongs to.
 */
const TimeRow = ({ row, year }: TimeRowProps) => {
  const { t } = useTranslation("families");
  const labels = useLabels();
  const yearsIn = useYearsIn()(row);
  const title =
    row.kind === "event"
      ? labels.event(row.event)
      : t(`page.story.${row.kind}`, { name: labels.person(row.personId) });
  return (
    <li
      className="timeline-row flex flex-col"
      data-kind={row.personId ? "context" : undefined}
    >
      <div className={TIMELINE_ROW}>
        <TimelineMark year={year} />
        <span
          className={`${TIMELINE_TEXT} pe-2 ${row.personId ? "text-[0.8125rem]" : ""}`}
        >
          {row.personId ? (
            <MorphLink
              className="text-foreground inline-block no-underline hover:underline"
              id={row.personId}
              section="persons"
              slot={`time:${row.key}`}
            >
              {title}
            </MorphLink>
          ) : (
            <span className="font-medium">{title}</span>
          )}
          <PlaceLine
            className="text-muted-foreground"
            parts={[
              labels.date(row.event.dateValue),
              { levels: 2, placeId: row.event.placeId },
            ]}
            slot={`time:${row.key}`}
          />
          {yearsIn ? (
            <span className="text-muted-foreground text-xs">{yearsIn}</span>
          ) : null}
        </span>
      </div>
      {/* Who stood there is read at once, not behind an unfolding. */}
      {row.personId ? null : (
        <EventPeopleLine
          className={`pe-2 pb-1.5 ${TIMELINE_INDENT}`}
          eventId={row.event.id}
          type={row.event.type}
        />
      )}
    </li>
  );
};

interface AddEventProps {
  types: readonly EventType[];
  familyType: FamilyType;
  onAdd: (type: EventType) => void;
}

const AddEvent = ({ types, familyType, onAdd }: AddEventProps) => {
  const { t } = useTranslation("families");
  return (
    <div className="-ms-2">
      <Menu>
        <MenuTrigger data-variant="ghost">
          <PlusIcon aria-hidden="true" />
          {t("detail.addEvent")}
        </MenuTrigger>
        <MenuContent>
          {types.map((type) => (
            <MenuItem
              key={type}
              onSelect={() => {
                onAdd(type);
              }}
              value={type}
            >
              {eventTitle({ customLabel: null, type }, t, familyType)}
            </MenuItem>
          ))}
        </MenuContent>
      </Menu>
    </div>
  );
};

interface FamilyTimeProps {
  familyId: string;
  story: FamilyStory;
  edits: RowEdits<EventFields>;
}

/**
 * What the family lived through, in order. Reading: the union's events
 * among the births and deaths around them. Editing: the union's own events
 * are fields in the same rows; what belongs to a person steps back.
 */
export const FamilyTime = ({ familyId, story, edits }: FamilyTimeProps) => {
  const { t } = useTranslation("families");
  const editing = useEditing();
  const labels = useLabels();
  const gone = useGone("events", (row) => row.familyId === familyId);
  const snapshot = useSnapshot();
  const familyType = snapshot.families.get(familyId)?.type ?? "unknown";
  const married = unionTypesOf(familyType).end === "divorce";
  const present = new Set(
    (snapshot.eventsByFamily.get(familyId) ?? []).map((event) => event.type)
  );
  const title = t("page.story.title");
  // While editing, start and end stand above in their own places.
  const framed = editing ? framedIds(story) : NONE;
  const rows = story.rows.filter((row) => !framed.has(row.event.id));
  const isEmpty = rows.length === 0 && gone.length === 0;
  const foreign = rows.some((row) => row.kind !== "event");
  const years = yearsOnce(
    rows.map((row) =>
      editing && row.kind === "event"
        ? yearOf(edits.of(row.event.id, eventFieldsOf(row.event)).date)
        : yearOfEvent(row.event)
    )
  );
  return (
    <RecordSection title={title}>
      {isEmpty && !editing ? (
        <p className="text-muted-foreground m-0 text-sm leading-7 text-pretty">
          {t("page.story.empty")}
        </p>
      ) : (
        <Timeline>
          {isEmpty ? null : (
            <TimelineList label={title}>
              {rows.map((row, index) =>
                editing && row.kind === "event" ? (
                  <UnionEventRow
                    edits={edits}
                    event={row.event}
                    key={row.key}
                    year={years[index] ?? null}
                  />
                ) : (
                  <TimeRow
                    key={row.key}
                    row={row}
                    year={years[index] ?? null}
                  />
                )
              )}
              {gone.map(({ row, restore }) => (
                <TimelineGone key={row.id} restore={restore}>
                  {[labels.event(row), labels.date(row.dateValue, "short")]
                    .filter(Boolean)
                    .join(", ")}
                </TimelineGone>
              ))}
            </TimelineList>
          )}
          {editing ? (
            <div className={`flex flex-col gap-3 ${TIMELINE_INDENT}`}>
              <AddEvent
                familyType={familyType}
                onAdd={(type) => {
                  void change((tx) => addEvent(tx, { familyId, type }));
                }}
                types={quickTypes(story, present, married)}
              />
              {foreign ? (
                <p className="text-muted-foreground m-0 text-xs">
                  {t("page.story.foreign")}
                </p>
              ) : null}
            </div>
          ) : null}
        </Timeline>
      )}
    </RecordSection>
  );
};
