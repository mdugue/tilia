import type { TreeSnapshot } from "@tilia/core";
import { MapPinIcon, NetworkIcon } from "lucide-react";
import { useMemo } from "react";

import { ActionBar } from "../../components/action-bar";
import { useFamilyLabel } from "../../components/editors/family-label";
import { Page } from "../../components/page";
import { RecordEvidence } from "../../components/panels/record-evidence";
import { PersonAvatar } from "../../components/person-avatar";
import { PersonChip } from "../../components/person-chip";
import { askDeleteFamily } from "../../components/record-actions";
import {
  Crumb,
  RecordLayout,
  RecordSection,
  useRecordActions,
} from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { formatRoute, navigate } from "../../state/router";
import { parentFamiliesOf, unionsOf } from "../person/relatives";
import { showInTree } from "../tree/root";
import { buildFamilyStory } from "./story";
import type { FamilyStory, StoryRow } from "./story";

export const FamiliesCrumb = () => {
  const { t } = useTranslation("families");
  return <Crumb href="#/families" label={t("title")} />;
};

const familyHref = (familyId: string): string =>
  formatRoute({ id: familyId, view: "families" });

interface StoryProps {
  familyId: string;
  story: FamilyStory;
}

/** Both faces and both names: the couple is the title of the page. */
const Couple = ({ familyId, story }: StoryProps) => {
  const { t } = useTranslation("families");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const { marriage } = story;
  const type = snapshot.families.get(familyId)?.type ?? "unknown";
  const facts = [
    t(`domain:familyType.${type}`),
    labels.date(marriage?.dateValue),
    labels.place(marriage?.placeId, 2),
  ].filter(Boolean);
  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-4">
      <div className="flex shrink-0 -space-x-5">
        {story.partnerIds.map((personId, slot) =>
          personId ? (
            <PersonAvatar
              className="ring-background ring-4"
              key={personId}
              personId={personId}
              size="xl"
            />
          ) : (
            <span
              aria-hidden="true"
              className="bg-muted text-muted-foreground ring-background font-display inline-flex size-24 items-center justify-center rounded-full text-3xl ring-4"
              // oxlint-disable-next-line react/no-array-index-key -- the two partner slots are positional
              key={slot}
            >
              ?
            </span>
          )
        )}
      </div>
      <div className="flex min-w-0 flex-1 basis-72 flex-col gap-1.5">
        <h2 className="font-display flex flex-col text-3xl leading-tight font-semibold tracking-tight md:text-4xl">
          {story.partnerIds.map((personId, slot) => (
            // oxlint-disable-next-line react/no-array-index-key -- the two partner slots are positional
            <span className="break-words" key={slot}>
              {slot === 1 ? (
                <span aria-hidden="true" className="text-muted-foreground">
                  ∞{" "}
                </span>
              ) : null}
              {personId ? (
                <a
                  className="text-foreground no-underline hover:underline"
                  href={formatRoute({ id: personId, view: "person" })}
                >
                  {labels.person(personId)}
                </a>
              ) : (
                <span className="text-muted-foreground">
                  {t("unknownPartner")}
                </span>
              )}
            </span>
          ))}
        </h2>
        <p className="text-muted-foreground text-sm">{facts.join(" · ")}</p>
      </div>
    </header>
  );
};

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
    <dl className="border-border m-0 grid grid-cols-2 gap-x-6 gap-y-4 border-y py-5 sm:grid-cols-4">
      {figures.map((figure) => (
        <div className="flex flex-col-reverse gap-0.5" key={figure.key}>
          <dt className="text-muted-foreground text-xs text-pretty">
            {figure.label}
          </dt>
          <dd className="font-display m-0 text-xl leading-tight font-semibold tracking-tight tabular-nums">
            {figure.value}
          </dd>
        </div>
      ))}
    </dl>
  );
};

const TimeRow = ({ row }: { row: StoryRow }) => {
  const { t } = useTranslation("families");
  const labels = useLabels();
  const place = labels.place(row.event.placeId, 2);
  const title =
    row.kind === "event"
      ? labels.event(row.event)
      : t(`page.story.${row.kind}`, { name: labels.person(row.personId) });
  return (
    <li className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3 py-1.5 sm:grid-cols-[6.5rem_7.5rem_minmax(0,1fr)]">
      <span className="text-muted-foreground tabular-nums">
        {labels.date(row.event.dateValue, "short") || "–"}
      </span>
      <span className="text-muted-foreground tabular-nums max-sm:hidden">
        {row.yearsIn !== null && row.yearsIn > 0
          ? t("page.story.yearsIn", { count: row.yearsIn })
          : ""}
      </span>
      <span className="min-w-0">
        {row.personId ? (
          <a
            className="text-foreground no-underline hover:underline"
            href={formatRoute({ id: row.personId, view: "person" })}
          >
            {title}
          </a>
        ) : (
          <span className="font-medium">{title}</span>
        )}
        {place ? (
          <span className="text-muted-foreground ms-2 inline-flex items-center gap-1 text-xs">
            <MapPinIcon aria-hidden="true" className="size-3 shrink-0" />
            {place}
          </span>
        ) : null}
      </span>
    </li>
  );
};

/** The parents of one partner, or the gap where they are still unknown. */
const Grandparents = ({ personId }: { personId: string | null }) => {
  const { t } = useTranslation("families");
  const snapshot = useSnapshot();
  const [family] = personId ? parentFamiliesOf(snapshot, personId) : [];
  if (!family || family.parents.length === 0) {
    return (
      <p className="border-border text-muted-foreground m-0 flex min-h-16 flex-1 items-center justify-center rounded-lg border border-dashed px-3 text-center text-xs text-pretty">
        {personId ? t("page.generations.unknownParents") : ""}
      </p>
    );
  }
  return (
    <div className="border-border flex min-w-0 flex-1 flex-col rounded-lg border p-1">
      {family.parents.map((parent) => (
        <PersonChip
          className="w-full"
          key={parent.personId}
          morphSlot={`grandparents:${family.familyId}`}
          personId={parent.personId}
        />
      ))}
      <a
        className="text-muted-foreground hover:text-foreground px-2 py-1 text-xs no-underline hover:underline"
        href={familyHref(family.familyId)}
      >
        {t("page.generations.openFamily")}
      </a>
    </div>
  );
};

/** Parents of both partners, the couple, the children: one glance. */
const Generations = ({ story }: { story: FamilyStory }) => {
  const { t } = useTranslation("families");
  const labels = useLabels();
  const rule = (
    <span aria-hidden="true" className="bg-border mx-auto block h-4 w-px" />
  );
  return (
    <RecordSection title={t("page.generations.title")}>
      <div className="flex flex-col">
        <div className="flex gap-2">
          {story.partnerIds.map((personId, slot) => (
            // oxlint-disable-next-line react/no-array-index-key -- the two partner slots are positional
            <Grandparents key={slot} personId={personId} />
          ))}
        </div>
        {rule}
        <p className="bg-accent-soft m-0 rounded-lg px-3 py-2 text-center text-sm font-medium text-balance">
          {story.partnerIds
            .map((personId) =>
              personId ? labels.person(personId, "short") : t("unknownPartner")
            )
            .join(" ∞ ")}
        </p>
        {story.childIds.length > 0 ? (
          <>
            {rule}
            <ul className="border-border m-0 flex list-none flex-col rounded-lg border p-1">
              {story.childIds.map((personId) => (
                <li key={personId}>
                  <PersonChip
                    className="w-full"
                    morphSlot="family-children"
                    personId={personId}
                  />
                </li>
              ))}
            </ul>
          </>
        ) : null}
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

/** The partners' other unions, each a way to that family's page. */
const OtherUnions = ({ familyId, story }: StoryProps) => {
  const { t } = useTranslation("families");
  const snapshot = useSnapshot();
  const familyLabel = useFamilyLabel();
  const others = otherUnionsOf(snapshot, familyId, story.partnerIds);
  return others.length === 0 ? null : (
    <RecordSection title={t("page.otherUnions")}>
      <ul className="m-0 -mx-2 flex list-none flex-col p-0">
        {others.map((id) => (
          <li key={id}>
            <a
              className="hover:bg-muted text-foreground block rounded-lg px-2 py-1.5 text-sm no-underline"
              href={familyHref(id)}
            >
              {familyLabel(id)}
            </a>
          </li>
        ))}
      </ul>
    </RecordSection>
  );
};

const defaultOrder = (snapshot: TreeSnapshot): string[] => [
  ...snapshot.families.keys(),
];

/**
 * A family for reading: the couple, a few figures, the time they shared,
 * and three generations beside it. Nothing can be changed here.
 */
export const FamilyPage = ({ familyId }: { familyId: string }) => {
  const { t } = useTranslation("families");
  const snapshot = useSnapshot();
  const familyLabel = useFamilyLabel();
  const story = useMemo(
    () => buildFamilyStory(snapshot, familyId),
    [snapshot, familyId]
  );
  const anchor = story.partnerIds[0] ?? story.partnerIds[1];
  const actions = useRecordActions({
    defaultOrder: () => defaultOrder(snapshot),
    extra: anchor
      ? [
          {
            icon: NetworkIcon,
            id: "graph",
            label: t("page.showInTree"),
            priority: "secondary",
            run: () => {
              showInTree(anchor, "graph");
            },
          },
        ]
      : [],
    id: familyId,
    onDelete: async () => {
      if (await askDeleteFamily(familyId)) {
        navigate({ view: "families" }, { force: true, replace: true });
      }
    },
    section: "families",
  });
  const title = familyLabel(familyId);

  return (
    <Page
      actions={<ActionBar actions={actions} label={title} />}
      breadcrumb={<FamiliesCrumb />}
      title={title}
      variant="flush"
    >
      <RecordLayout
        aside={
          <>
            <Generations story={story} />
            <OtherUnions familyId={familyId} story={story} />
            <RecordEvidence target={{ id: familyId, kind: "family" }} />
          </>
        }
      >
        <Couple familyId={familyId} story={story} />
        <Figures story={story} />
        <RecordSection title={t("page.story.title")}>
          {story.rows.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {t("page.story.empty")}
            </p>
          ) : (
            <ol className="m-0 flex list-none flex-col p-0 text-sm">
              {story.rows.map((row) => (
                <TimeRow key={row.key} row={row} />
              ))}
            </ol>
          )}
        </RecordSection>
      </RecordLayout>
    </Page>
  );
};
