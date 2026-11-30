import { formatName } from "@tilia/core";
import { useMemo } from "react";

import { CitationList } from "../../components/panels/citation-list";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { citedRecordsOf } from "./panel-counts";

/**
 * Evidence for a person: citations on the person itself, then those on
 * individual names and events, grouped by record.
 */
export const SourcesSection = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const cited = useMemo(
    () => citedRecordsOf(snapshot, personId),
    [snapshot, personId]
  );
  return (
    <div className="flex flex-col gap-4">
      <CitationList target={{ id: personId, kind: "person" }} />
      {cited.nameIds.map((nameId) => (
        <div className="flex flex-col gap-1.5" key={nameId}>
          <h3 className="text-muted-foreground text-xs font-medium">
            {t("sources.forName", {
              name: formatName(snapshot.names.get(nameId)),
            })}
          </h3>
          <CitationList target={{ id: nameId, kind: "name" }} />
        </div>
      ))}
      {cited.eventIds.map((eventId) => {
        const event = snapshot.events.get(eventId);
        return event ? (
          <div className="flex flex-col gap-1.5" key={eventId}>
            <h3 className="text-muted-foreground text-xs font-medium">
              {[labels.event(event), labels.date(event.dateValue, "short")]
                .filter(Boolean)
                .join(" · ")}
            </h3>
            <CitationList target={{ id: eventId, kind: "event" }} />
          </div>
        ) : null;
      })}
    </div>
  );
};
