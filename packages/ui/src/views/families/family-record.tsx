import type { TreeSnapshot } from "@tilia/core";
import { ChevronRightIcon, NetworkIcon } from "lucide-react";
import { useMemo } from "react";

import { useFamilyLabel } from "../../components/editors/family-label";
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
import { useSnapshot } from "../../state/app";
import { parentFamiliesOf, unionsOf } from "../person/relatives";
import { showInTree } from "../tree/root";
import { FamilyChildren, FamilyHead } from "./family-head";
import { EVENT_ROWS, FamilyTime } from "./family-time";
import { familyOrder } from "./register";
import { buildFamilyStory } from "./story";
import type { FamilyStory } from "./story";

interface Figure {
  key: string;
  value: string;
  label: string;
}

/** What one would otherwise work out in one's head, when the dates allow it. */
const useFigures = (story: FamilyStory): Figure[] => {
  const { t } = useTranslation("families");
  const labels = useLabels();
  const figures: Figure[] = [];
  if (story.years !== null && story.end) {
    figures.push({
      key: "years",
      label:
        story.end.reason === "divorce"
          ? t("page.figures.untilDivorce")
          : t("page.figures.untilDeath", {
              name: labels.person(story.end.personId, "short"),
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

const Figures = ({ story }: { story: FamilyStory }) => {
  const figures = useFigures(story);
  return figures.length === 0 ? null : (
    <RecordBlock>
      <dl className="border-border m-0 grid grid-cols-2 gap-x-6 gap-y-4 border-y py-5 sm:grid-cols-4">
        {figures.map((figure) => (
          <div
            className="flex flex-col-reverse justify-end gap-0.5"
            key={figure.key}
          >
            <dt className="text-muted-foreground text-xs text-pretty">
              {figure.label}
            </dt>
            <dd className="font-display m-0 text-xl leading-tight font-semibold tracking-tight tabular-nums">
              {figure.value}
            </dd>
          </div>
        ))}
      </dl>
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
            className="text-muted-foreground hover:text-foreground flex items-center gap-0.5 self-start py-1 text-xs no-underline hover:underline"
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
  const snapshot = useSnapshot();
  const locale = useLocale();
  const familyLabel = useFamilyLabel();
  const eventEdits = useRowEdits(EVENT_ROWS, editing);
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
                icon: NetworkIcon,
                id: "graph",
                label: t("page.showInTree"),
                priority: "plain",
                withIcon: true,
                run: () => {
                  showInTree(anchor, "graph");
                },
              },
            ]
          : []
      }
      fields={eventEdits}
      id={familyId}
      onDelete={async () => {
        await deleteRecord("family", familyId);
      }}
      section="families"
      title={familyLabel(familyId)}
    >
      <FamilyHead familyId={familyId} story={story} />
      <Figures story={story} />
      <FamilyChildren familyId={familyId} />
      <FamilyTime edits={eventEdits} familyId={familyId} story={story} />
      <Parents story={story} />
      <OtherUnions familyId={familyId} story={story} />
      <RecordMedia target={target} />
      <RecordCitations target={target} />
      <RecordNotes target={target} />
    </RecordPage>
  );
};
