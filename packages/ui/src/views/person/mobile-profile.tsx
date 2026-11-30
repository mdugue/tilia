import { childrenOf } from "@tilia/core";
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@ui-sdk/react/accordion";
import { ArrowLeftIcon } from "lucide-react";
import { useMemo } from "react";
import type { ReactNode } from "react";

import { PersonChip } from "../../components/person-chip";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { FamilySection } from "./family-section";
import { PersonActions, PersonHero } from "./header";
import { NamesSection } from "./names-section";
import { PANEL_IDS, panelCounts } from "./panel-counts";
import { renderPanel } from "./record-panels";
import { parentFamiliesOf, unionsOf } from "./relatives";
import { SanityHints } from "./sanity-hints";
import { TimelineSection } from "./timeline-section";

interface RelativeCardsProps {
  title: string;
  personIds: readonly string[];
}

/** Large tap targets that lead to a relative's profile. */
const RelativeCards = ({ title, personIds }: RelativeCardsProps) => {
  if (personIds.length === 0) {
    return null;
  }
  return (
    <section aria-label={title} className="flex flex-col gap-1.5">
      <h2 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
        {title}
      </h2>
      <ul className="flex flex-col gap-1.5">
        {personIds.map((personId) => (
          <li key={personId}>
            <PersonChip
              className="border-border bg-elevated min-h-12 w-full rounded-lg border px-3"
              personId={personId}
            />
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
      <div className="flex flex-col gap-4 pt-1 pb-4">{children}</div>
    </AccordionPanel>
  </AccordionItem>
);

const goBack = (): void => {
  if (globalThis.history.length > 1) {
    globalThis.history.back();
  } else {
    globalThis.location.hash = "#/persons";
  }
};

/**
 * Phone layout ("Steckbrief"): one thumb-friendly column from the parents
 * down to the children, so the tree can be walked by tapping relatives.
 */
export const MobileProfile = ({ personId }: { personId: string }) => {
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
  const name = labels.person(personId);

  return (
    <section aria-label={name} className="flex h-full min-h-0 flex-col">
      <header className="border-border bg-background sticky top-0 z-10 flex shrink-0 items-center gap-1 border-b px-2 py-1.5">
        <button
          aria-label={t("common:actions.back")}
          className="hover:bg-muted flex size-11 shrink-0 items-center justify-center rounded-lg"
          onClick={goBack}
          type="button"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-5" />
        </button>
        <h1 className="min-w-0 flex-1 truncate text-base font-semibold tracking-tight">
          {name}
        </h1>
        <PersonActions compact personId={personId} />
      </header>
      <div className="tilia-scroll flex min-h-0 flex-1 flex-col gap-5 px-4 py-4">
        <RelativeCards
          personIds={relatives.parents}
          title={t("family.parents")}
        />
        <PersonHero personId={personId} />
        <RelativeCards
          personIds={relatives.partners}
          title={t("family.partners")}
        />
        <SanityHints personId={personId} />
        <TimelineSection personId={personId} />
        <RelativeCards
          personIds={relatives.children}
          title={t("family.children")}
        />
        <Accordion className="w-full max-w-none" multiple>
          <Fold title={t("family.edit")} value="family">
            <FamilySection personId={personId} />
          </Fold>
          <Fold title={t("names.title")} value="names">
            <NamesSection personId={personId} />
          </Fold>
          {PANEL_IDS.map((panel) => (
            <Fold
              count={counts[panel]}
              key={panel}
              title={t(`panels.tab.${panel}`)}
              value={panel}
            >
              {renderPanel(panel, personId)}
            </Fold>
          ))}
        </Accordion>
      </div>
    </section>
  );
};
