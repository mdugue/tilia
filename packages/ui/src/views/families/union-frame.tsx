import {
  addEvent,
  deathOf,
  UNION_END_TYPES,
  UNION_START_TYPES,
  unionTypesOf,
} from "@urahn/core";
import type { EventType, LifeEvent } from "@urahn/core";

import { FAMILY_EVENT_TYPES } from "../../components/editors/event-draft";
import { PlaceLine } from "../../components/place-link";
import { Add, Fact } from "../../components/record-field";
import { RecordSection } from "../../components/record-page";
import type { RowEdits } from "../../components/row-edits";
import {
  Timeline,
  TIMELINE_INDENT,
  TimelineList,
} from "../../components/timeline";
import { useTranslation } from "../../i18n";
import { eventTitle, useLabels } from "../../lib/labels";
import { change } from "../../lib/run";
import { useSnapshot } from "../../state/app";
import type { EventFields } from "../person/edit/draft";
import { UnionEventRow } from "../person/record/event-row";
import type { FamilyStory } from "./story";

/*
 * Start and end of a union (D-113): two fixed places on the family's
 * page. They hold events of the family as before, so a start or an end
 * keeps its sources, its people and the values that differ; here they are
 * found in the same place in every family.
 */

const othersThan = (kinds: readonly EventType[]): readonly EventType[] =>
  FAMILY_EVENT_TYPES.filter((type) => !kinds.includes(type));

const START_OMITS = othersThan(UNION_START_TYPES);
const END_OMITS = othersThan(UNION_END_TYPES);

/** The ids of the events the frame shows, which the time below leaves out. */
export const framedIds = (story: FamilyStory): ReadonlySet<string> =>
  new Set(
    [story.together?.id, story.start?.id, story.ending?.id].filter(
      (id) => id !== undefined
    )
  );

interface FactLineProps {
  event: LifeEvent;
  slot: string;
}

/** "Heirat, 12. Mai 1960, Bremen": what it was, when and where. */
const EventLine = ({ event, slot }: FactLineProps) => {
  const labels = useLabels();
  return (
    <PlaceLine
      parts={[
        labels.event(event),
        labels.date(event.dateValue),
        { levels: 2, placeId: event.placeId },
      ]}
      slot={slot}
    />
  );
};

/**
 * Reading: start and end as two facts of the couple. Where no end is
 * recorded but a partner died, that death ended the union.
 */
export const UnionFacts = ({ story }: { story: FamilyStory }) => {
  const { t } = useTranslation("families");
  const labels = useLabels();
  const snapshot = useSnapshot();
  const { ending, end, together } = story;
  // A union known only from its banns or engagement begins with them.
  const start = story.start ?? story.marriage;
  const deathId = end?.reason === "death" ? end.personId : null;
  const death = deathId ? deathOf(snapshot, deathId) : undefined;
  let endLine = null;
  if (ending) {
    endLine = <EventLine event={ending} slot="union-end" />;
  } else if (deathId) {
    endLine = (
      <PlaceLine
        parts={[
          t("detail.frame.death", { name: labels.person(deathId, "short") }),
          labels.date(death?.dateValue),
        ]}
        slot="union-end"
      />
    );
  }
  return (
    <>
      <Fact empty={!(start ?? together)} label={t("detail.frame.start")}>
        {together ? (
          <span className="block">
            <EventLine event={together} slot="union-together" />
          </span>
        ) : null}
        {start ? <EventLine event={start} slot="union-start" /> : null}
      </Fact>
      <Fact empty={!endLine} label={t("detail.frame.end")}>
        {endLine}
      </Fact>
    </>
  );
};

interface FrameSlot {
  key: "together" | "start" | "end";
  event: LifeEvent | undefined;
  /** The kind a new one gets. */
  kind: EventType;
  omit: readonly EventType[];
  add: string;
}

const isFilled = (slot: FrameSlot): slot is FrameSlot & { event: LifeEvent } =>
  slot.event !== undefined;

interface UnionFrameProps {
  familyId: string;
  story: FamilyStory;
  edits: RowEdits<EventFields>;
}

/**
 * Editing: the start and the end as rows of their own, edited in place.
 * One that is missing is added with one click, of the kind the union
 * suggests (a marriage, or the start of a partnership), which the row can
 * then change. A couple that may be married has a place for each of the
 * two: many live together for years before the wedding.
 */
export const UnionFrame = ({ familyId, story, edits }: UnionFrameProps) => {
  const { t } = useTranslation("families");
  const snapshot = useSnapshot();
  const familyType = snapshot.families.get(familyId)?.type ?? "unknown";
  const kinds = unionTypesOf(familyType);
  const named = (type: EventType): string =>
    eventTitle({ customLabel: null, type }, t, familyType);
  // One recorded start may be either of the two; the other is still open.
  const onlyTogether =
    kinds.start === "marriage" && story.start?.type === "partnership";
  const together = onlyTogether ? story.start : story.together;
  const start = onlyTogether ? undefined : story.start;
  const title = t("detail.frame.title");
  const slots: FrameSlot[] = [
    ...(kinds.start === "marriage" || start?.type === "marriage" || together
      ? [
          {
            add: named("partnership"),
            event: together,
            key: "together" as const,
            kind: "partnership" as const,
            omit: START_OMITS,
          },
        ]
      : []),
    {
      add: named(kinds.start),
      event: start,
      key: "start",
      kind: kinds.start,
      omit: START_OMITS,
    },
    {
      add: t("detail.frame.addEnd"),
      event: story.ending,
      key: "end",
      kind: kinds.end,
      omit: END_OMITS,
    },
  ];
  const shown = slots.filter(isFilled);
  const missing = slots.filter((slot) => !slot.event);
  return (
    <RecordSection title={title}>
      <Timeline>
        {shown.length > 0 ? (
          <TimelineList label={title}>
            {shown.map((slot) => (
              <UnionEventRow
                edits={edits}
                event={slot.event}
                key={slot.key}
                omit={slot.omit}
              />
            ))}
          </TimelineList>
        ) : null}
        {missing.length > 0 ? (
          <div className={`flex flex-wrap gap-x-4 ${TIMELINE_INDENT}`}>
            {missing.map((slot) => (
              <Add
                key={slot.key}
                label={slot.add}
                onAdd={() => {
                  void change((tx) =>
                    addEvent(tx, { familyId, type: slot.kind })
                  );
                }}
              />
            ))}
          </div>
        ) : null}
      </Timeline>
    </RecordSection>
  );
};
