import { formatName } from "@urahn/core";

import type { Suggestion } from "../../components/panels/evidence";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { citationLinksOfPerson } from "./claims";
import type { PersonClaim } from "./claims";

/** A statement of the profile in the words the profile uses for it. */
export const useClaimLabel = (): ((claim: PersonClaim) => string) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const labels = useLabels();
  return (claim) => {
    switch (claim.kind) {
      case "person": {
        return t("evidence.claim.general");
      }
      case "name": {
        const name = snapshot.names.get(claim.target.id);
        return claim.primary || !name
          ? t("evidence.claim.name")
          : formatName(name) || t("evidence.claim.name");
      }
      case "parents": {
        return t("evidence.claim.parents");
      }
      case "union": {
        return t("evidence.claim.union", {
          name: labels.person(claim.partnerId),
        });
      }
      case "event": {
        const event = snapshot.events.get(claim.eventId);
        return event ? labels.event(event) : "";
      }
      default: {
        return "";
      }
    }
  };
};

/**
 * The citations already used on a person's profile, offered again
 * wherever something else on it is cited ("Wie bei der Taufe").
 */
export const usePersonSuggestions = (personId: string): Suggestion[] => {
  const snapshot = useSnapshot();
  const claimLabel = useClaimLabel();
  return citationLinksOfPerson(snapshot, personId)
    .filter(({ claim }) => claim.kind !== "person")
    .map(({ claim, link }) => ({
      citationId: link.citationId,
      claim: claimLabel(claim),
    }));
};
