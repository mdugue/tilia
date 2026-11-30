import { childrenOf } from "@tilia/core";
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@ui-sdk/react/accordion";
import { useMemo } from "react";
import type { ReactNode } from "react";

import { Page } from "../../../components/page";
import { PersonChip } from "../../../components/person-chip";
import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { useSnapshot } from "../../../state/app";
import { PersonsCrumb } from "../breadcrumb";
import { panelCounts } from "../panel-counts";
import { parentFamiliesOf, unionsOf } from "../relatives";
import { DetailActions } from "./actions";
import { FamilyOverview } from "./family";
import { MediaGallery } from "./gallery";
import { PersonHero } from "./hero";
import { PlausibilityHints } from "./hints";
import { NamesOverview } from "./names";
import { PlacesSection } from "./places-section";
import { RECORD_IDS, RecordPanel } from "./record-tabs";
import { TimelineSection } from "./timeline-section";

interface RelativeCardsProps {
  title: string;
  personIds: readonly string[];
}

/** Large tap targets that lead to a relative's page. */
const RelativeCards = ({ title, personIds }: RelativeCardsProps) => {
  if (personIds.length === 0) {
    return null;
  }
  return (
    <section aria-label={title} className="flex flex-col gap-1">
      <h2 className="font-display text-lg leading-tight font-semibold tracking-tight">
        {title}
      </h2>
      <ul className="-mx-2 flex flex-col">
        {personIds.map((personId) => (
          <li key={personId}>
            <PersonChip className="min-h-12 w-full" personId={personId} />
          </li>
        ))}
      </ul>
    </section>
  );
};

interface FoldProps {
  value: string;
  title: string;
  count?: number;
  children: ReactNode;
}

const Fold = ({ value, title, count = 0, children }: FoldProps) => (
  <AccordionItem value={value}>
    <AccordionHeader>
      <AccordionTrigger className="min-h-11 w-full">
        <span className="flex-1 text-start">{title}</span>
        {count > 0 ? (
          <span className="text-muted-foreground text-xs tabular-nums">
            {count}
          </span>
        ) : null}
      </AccordionTrigger>
    </AccordionHeader>
    <AccordionPanel>
      <div className="text-foreground flex flex-col gap-5 pt-1 pb-4">
        {children}
      </div>
    </AccordionPanel>
  </AccordionItem>
);

/**
 * The person on a phone: one thumb-friendly column, the person first, then
 * parents, partners and children, so the tree can be walked by tapping.
 */
export const MobileDetail = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const relatives = useMemo(
    () => ({
      children: [
        ...new Set(
          childrenOf(snapshot, personId).map((child) => child.childId)
        ),
      ],
      parents: [
        ...new Set(
          parentFamiliesOf(snapshot, personId).flatMap((family) =>
            family.parents.map((parent) => parent.personId)
          )
        ),
      ],
      partners: unionsOf(snapshot, personId).flatMap((union) =>
        union.partnerId ? [union.partnerId] : []
      ),
    }),
    [snapshot, personId]
  );
  const counts = useMemo(
    () => panelCounts(snapshot, personId),
    [snapshot, personId]
  );

  return (
    <Page
      actions={<DetailActions personId={personId} />}
      breadcrumb={<PersonsCrumb />}
      title={labels.person(personId)}
      variant="flush"
    >
      <div className="tilia-scroll absolute inset-0 flex flex-col gap-8 px-4 py-6">
        <PersonHero personId={personId} />
        <MediaGallery personId={personId} />
        <RelativeCards
          personIds={relatives.parents}
          title={t("family.parents")}
        />
        <RelativeCards
          personIds={relatives.partners}
          title={t("family.partners")}
        />
        <PlausibilityHints personId={personId} />
        <TimelineSection personId={personId} />
        <PlacesSection personId={personId} />
        <RelativeCards
          personIds={relatives.children}
          title={t("family.children")}
        />
        <Accordion className="w-full max-w-none" multiple>
          <Fold title={t("detail.family")} value="family">
            <FamilyOverview personId={personId} />
          </Fold>
          <Fold title={t("names.title")} value="names">
            <NamesOverview personId={personId} />
          </Fold>
          {RECORD_IDS.map((record) => (
            <Fold
              count={counts[record]}
              key={record}
              title={t(`panels.tab.${record}`)}
              value={record}
            >
              <RecordPanel
                count={counts[record]}
                personId={personId}
                record={record}
              />
            </Fold>
          ))}
        </Accordion>
      </div>
    </Page>
  );
};
