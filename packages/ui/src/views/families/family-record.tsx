import type { TreeSnapshot } from "@urahn/core";
import { ChevronRightIcon, NetworkIcon } from "lucide-react";
import { useMemo } from "react";

import { useFamilyLabel } from "../../components/editors/family-label";
import { Figures } from "../../components/figures";
import type { Figure } from "../../components/figures";
import { MorphLink } from "../../components/morph";
import {
  RecordCitations,
  RecordMedia,
  RecordNotes,
} from "../../components/panels/record-evidence";
import { PersonChip } from "../../components/person-chip";
import { deleteRecord } from "../../components/record-actions";
import {
  RecordPage,
  RecordSection,
  SectionCrumb,
  RecordBlock,
} from "../../components/record-page";
import { useRowEdits } from "../../components/row-edits";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot, useStoredSnapshot } from "../../state/app";
import { EVENT_ROWS, hasUnnamedUnionEvent } from "../person/record/event-row";
import { WAY_ON } from "../person/record/kin";
import { parentFamiliesOf, unionsOf } from "../person/relatives";
import { showInTree } from "../tree/root";
import { FamilyChildren, FamilyHead } from "./family-head";
import { FamilyTime } from "./family-time";
import { familyOrder } from "./register";
import { buildFamilyStory } from "./story";
import type { FamilyStory } from "./story";
import { UnionFrame } from "./union-frame";
import { FamilyWays } from "./ways";

/** What one would otherwise work out in one's head, when the dates allow it. */
const useFigures = (story: FamilyStory): Figure[] => {
  const { t } = useTranslation("families");
  const labels = useLabels();
  const figures: Figure[] = [];
  if (story.years !== null && story.end) {
    const { end } = story;
    figures.push({
      key: "years",
      label: t(`page.figures.until.${story.bond}.${end.reason}`, {
        name:
          end.reason === "death" ? labels.person(end.personId, "short") : "",
      }),
      value: t("page.figures.years", { count: story.years }),
    });
  }
  const ages = story.agesAtMarriage.filter((age) => age !== null);
  if (ages.length > 0) {
    figures.push({
      key: "ages",
      label: t("page.figures.ages"),
      value: ages.join(` ${t("page.figures.and")} `),
    });
  }
  if (story.childIds.length > 0) {
    figures.push({
      key: "children",
      label:
        story.diedYoung > 0
          ? t("page.figures.diedYoung", { count: story.diedYoung })
          : t("page.figures.inFamily"),
      value: t("page.figures.children", { count: story.childIds.length }),
    });
  }
  if (story.childSpan !== null && story.childSpan > 0) {
    figures.push({
      key: "span",
      label: t("page.figures.span"),
      value: t("page.figures.years", { count: story.childSpan }),
    });
  }
  return figures;
};

const StoryFigures = ({ story }: { story: FamilyStory }) => {
  const figures = useFigures(story);
  return figures.length === 0 ? null : (
    <RecordBlock>
      <Figures figures={figures} />
    </RecordBlock>
  );
};

/** The parents of one partner, with the way to their family. */
const ParentsOfPartner = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("families");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const [family] = parentFamiliesOf(snapshot, personId);
  const known = family && family.parents.length > 0;
  return (
    <div className="flex min-w-0 flex-col">
      <h3 className="record-label text-muted-foreground m-0 font-normal">
        {labels.person(personId, "short")}
      </h3>
      {known ? (
        <>
          <ul className="m-0 flex list-none flex-col p-0">
            {family.parents.map((parent) => (
              <li className="-ms-2" key={parent.personId}>
                <PersonChip
                  className="w-full"
                  morphSlot={`grandparents:${personId}`}
                  personId={parent.personId}
                />
              </li>
            ))}
          </ul>
          <MorphLink
            className={WAY_ON}
            id={family.familyId}
            section="families"
            slot={`origin:${personId}`}
          >
            {t("page.generations.openFamily")}
            <ChevronRightIcon aria-hidden="true" className="size-3.5" />
          </MorphLink>
        </>
      ) : (
        <p className="record-label text-muted-foreground m-0">
          {t("page.generations.unknownParents")}
        </p>
      )}
    </div>
  );
};

/** Where both partners come from: the generation before the couple. */
const Parents = ({ story }: { story: FamilyStory }) => {
  const { t } = useTranslation("families");
  const partnerIds = story.partnerIds.filter((personId) => personId !== null);
  return partnerIds.length === 0 ? null : (
    <RecordSection
      foreign
      note={t("page.elsewhere")}
      title={t("page.generations.title")}
    >
      <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {partnerIds.map((personId) => (
          <ParentsOfPartner key={personId} personId={personId} />
        ))}
      </div>
    </RecordSection>
  );
};

const otherUnionsOf = (
  snapshot: TreeSnapshot,
  familyId: string,
  partnerIds: readonly (string | null)[]
): string[] => [
  ...new Set(
    partnerIds.flatMap((personId) =>
      personId
        ? unionsOf(snapshot, personId)
            .map((union) => union.familyId)
            .filter((id) => id !== familyId)
        : []
    )
  ),
];

interface StoryProps {
  familyId: string;
  story: FamilyStory;
}

/** The partners' other unions, each a way to that family's page. */
const OtherUnions = ({ familyId, story }: StoryProps) => {
  const { t } = useTranslation("families");
  const snapshot = useSnapshot();
  const familyLabel = useFamilyLabel();
  const others = otherUnionsOf(snapshot, familyId, story.partnerIds);
  return others.length === 0 ? null : (
    <RecordSection
      foreign
      note={t("page.elsewhere")}
      title={t("page.otherUnions")}
    >
      <ul className="m-0 -mx-2 flex list-none flex-col p-0">
        {others.map((id) => (
          <li key={id}>
            <MorphLink
              className="hover:bg-muted text-foreground block rounded-lg px-2 py-1.5 text-sm no-underline"
              id={id}
              section="families"
              slot="other-unions"
            >
              {familyLabel(id)}
            </MorphLink>
          </li>
        ))}
      </ul>
    </RecordSection>
  );
};

interface FamilyRecordProps {
  familyId: string;
  editing: boolean;
}

/**
 * A family, for reading and for editing. The couple and their children
 * lead the page in both states; below them the time they shared, where
 * both come from, and what is attached to the family.
 */
export const FamilyRecord = ({ familyId, editing }: FamilyRecordProps) => {
  const { t } = useTranslation("families");
  const { t: tPersons } = useTranslation("persons");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const familyLabel = useFamilyLabel();
  const eventEdits = useRowEdits(EVENT_ROWS, editing);
  const storedSnapshot = useStoredSnapshot();
  const unnamed = hasUnnamedUnionEvent(
    snapshot.eventsByFamily.get(familyId) ?? [],
    eventEdits,
    storedSnapshot
  );
  const story = useMemo(
    () => buildFamilyStory(snapshot, familyId),
    [snapshot, familyId]
  );
  const anchor = story.partnerIds[0] ?? story.partnerIds[1];
  const target = { id: familyId, kind: "family" } as const;

  return (
    <RecordPage
      crumb={<SectionCrumb section="families" />}
      defaultOrder={() => familyOrder(snapshot, locale)}
      editing={editing}
      extra={
        anchor
          ? [
              {
                command: "record.tree",
                icon: NetworkIcon,
                id: "graph",
                label: t("page.showInTree"),
                priority: "aside",
                run: () => {
                  showInTree(anchor, "graph");
                },
              },
            ]
          : []
      }
      fields={{
        ...eventEdits,
        problem: unnamed ? tPersons("edit.events.labelMissing") : null,
      }}
      id={familyId}
      onDelete={async () => {
        await deleteRecord("family", familyId);
      }}
      section="families"
      title={familyLabel(familyId)}
    >
      <FamilyHead familyId={familyId} story={story} />
      {editing ? (
        <UnionFrame edits={eventEdits} familyId={familyId} story={story} />
      ) : (
        <StoryFigures story={story} />
      )}
      <FamilyChildren familyId={familyId} />
      <FamilyTime edits={eventEdits} familyId={familyId} story={story} />
      {editing ? null : (
        <FamilyWays familyId={familyId} partnerIds={story.partnerIds} />
      )}
      <Parents story={story} />
      <OtherUnions familyId={familyId} story={story} />
      <RecordMedia target={target} />
      <RecordCitations target={target} />
      <RecordNotes target={target} />
    </RecordPage>
  );
};
