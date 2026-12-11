import { useMemo } from "react";

import { OutboundLink } from "../../../components/outbound";
import { RecordSection, useEditing } from "../../../components/record-page";
import { useTranslation } from "../../../i18n";
import {
  personResearchLinks,
  personSearchOf,
} from "../../../lib/research-links";
import { useStoredSnapshot } from "../../../state/app";

/**
 * Searches for the person at other websites, filled with their name, year
 * and town of birth (D-93). Only while reading: what a search carries is
 * what is saved, never a draft.
 */
export const PersonResearch = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  const snapshot = useStoredSnapshot();
  // A person kept private stays out of every search, as out of an export.
  const links = useMemo(
    () =>
      snapshot.persons.get(personId)?.isPrivate
        ? []
        : personResearchLinks(personSearchOf(snapshot, personId)),
    [snapshot, personId]
  );
  if (editing || links.length === 0) {
    return null;
  }
  return (
    <RecordSection title={t("research.title")}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        {links.map((link) => (
          <OutboundLink
            host={link.host}
            href={link.href}
            key={link.id}
            sends={link.sends}
          >
            {t(`research.sources.${link.id}`)}
          </OutboundLink>
        ))}
      </div>
    </RecordSection>
  );
};
