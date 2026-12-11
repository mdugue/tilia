import { yearOf } from "@urahn/core";
import { useMemo } from "react";

import { ResearchLinks } from "../../../components/outbound";
import { RecordSection } from "../../../components/record-page";
import { useTranslation } from "../../../i18n";
import {
  personResearchLinks,
  searchOfFacts,
  townOf,
} from "../../../lib/research-links";
import { useSnapshot } from "../../../state/app";
import type { PersonDraft } from "../edit/draft";

/**
 * Searches for the person at other websites, filled with their name, year
 * and town of birth as the page shows them, a draft included (D-100):
 * what is found elsewhere is often what one is about to type in.
 */
export const PersonResearch = ({ draft }: { draft: PersonDraft }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const { birth } = draft.vitals;
  // A person kept private stays out of every search, as out of an export.
  const links = useMemo(
    () =>
      draft.isPrivate
        ? []
        : personResearchLinks(
            searchOfFacts({
              birthTown: birth.placeId ? townOf(snapshot, birth.placeId) : "",
              birthYear: birth.date ? yearOf(birth.date) : null,
              names: draft.names,
            })
          ),
    [snapshot, draft.isPrivate, draft.names, birth]
  );
  if (links.length === 0) {
    return null;
  }
  return (
    <RecordSection title={t("research.title")}>
      <ResearchLinks
        label={(link) => t(`research.sources.${link.id}`)}
        links={links}
      />
    </RecordSection>
  );
};
