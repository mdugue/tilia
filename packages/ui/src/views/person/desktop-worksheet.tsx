import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import { useMemo } from "react";

import { Page } from "../../components/page";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { FamilySection } from "./family-section";
import { PersonActions, PersonHero } from "./header";
import { NamesSection } from "./names-section";
import { PANEL_IDS, panelCounts } from "./panel-counts";
import { renderPanel } from "./record-panels";
import { SanityHints } from "./sanity-hints";
import { TimelineSection } from "./timeline-section";

const RecordTabs = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const counts = useMemo(
    () => panelCounts(snapshot, personId),
    [snapshot, personId]
  );
  return (
    <Tabs className="flex flex-col gap-3" defaultValue="media">
      <TabsList aria-label={t("panels.label")}>
        {PANEL_IDS.map((panel) => (
          <TabsTab key={panel} value={panel}>
            {t(`panels.tab.${panel}`)}
            {counts[panel] > 0 ? (
              <span className="text-muted-foreground ms-1 text-xs tabular-nums">
                {counts[panel]}
              </span>
            ) : null}
          </TabsTab>
        ))}
      </TabsList>
      {PANEL_IDS.map((panel) => (
        <TabsPanel key={panel} value={panel}>
          {renderPanel(panel, personId)}
        </TabsPanel>
      ))}
    </Tabs>
  );
};

/**
 * Two independently scrolling columns: the life timeline, and beside it
 * family, names and the record panels. Stacks below the `lg` breakpoint.
 */
export const DesktopWorksheet = ({ personId }: { personId: string }) => {
  const labels = useLabels();
  return (
    <Page
      actions={<PersonActions personId={personId} />}
      subtitle={labels.lifespan(personId)}
      title={labels.person(personId)}
      variant="flush"
    >
      <div className="absolute inset-0 [scrollbar-width:thin] overflow-auto xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)] xl:overflow-hidden">
        <div className="[scrollbar-width:thin] px-6 py-5 xl:min-h-0 xl:overflow-auto">
          <div className="mx-auto flex max-w-3xl flex-col gap-5">
            <PersonHero personId={personId} />
            <SanityHints personId={personId} />
            <TimelineSection personId={personId} />
          </div>
        </div>
        <aside className="border-border flex [scrollbar-width:thin] flex-col gap-6 border-t px-6 py-5 xl:min-h-0 xl:overflow-auto xl:border-s xl:border-t-0">
          <FamilySection personId={personId} />
          <NamesSection personId={personId} />
          <RecordTabs personId={personId} />
        </aside>
      </div>
    </Page>
  );
};
