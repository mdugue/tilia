import { targetKey } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { useMemo } from "react";

import { MorphLink } from "../../components/morph";
import { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { useClaimLabel } from "./claim-label";
import { claimsOfPerson } from "./claims";
import type { PersonClaim } from "./claims";

interface SourceUse {
  sourceId: string;
  uses: { linkId: string; claim: PersonClaim; page: string | null }[];
}

/** The sources a person's statements rest on, each with what it proves. */
const sourcesOf = (snapshot: TreeSnapshot, personId: string): SourceUse[] => {
  const bySource = new Map<string, SourceUse>();
  for (const claim of claimsOfPerson(snapshot, personId)) {
    for (const link of snapshot.citationLinksByTarget.get(
      targetKey(claim.target.kind, claim.target.id)
    ) ?? []) {
      const citation = snapshot.citations.get(link.citationId);
      if (citation) {
        const entry = bySource.get(citation.sourceId) ?? {
          sourceId: citation.sourceId,
          uses: [],
        };
        entry.uses.push({ claim, linkId: link.id, page: citation.page });
        bySource.set(citation.sourceId, entry);
      }
    }
  }
  return [...bySource.values()];
};

/**
 * The sources of a person at one glance (D-98): every source the profile's
 * statements are cited from, with what each one proves there. It only
 * reads; a citation is added and changed where its statement stands.
 */
export const SourcesSection = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const claimLabel = useClaimLabel();
  const sources = useMemo(
    () => sourcesOf(snapshot, personId),
    [snapshot, personId]
  );
  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0">
      {sources.map(({ sourceId, uses }) => (
        <li className="flex min-w-0 flex-col gap-0.5" key={sourceId}>
          <MorphLink
            className="text-primary min-w-0 truncate text-sm hover:underline"
            id={sourceId}
            section="sources"
            slot={`overview:${sourceId}`}
          >
            {snapshot.sources.get(sourceId)?.title ??
              t("evidence.unknownSource")}
          </MorphLink>
          <ul className="text-muted-foreground m-0 flex list-none flex-col p-0 text-xs">
            {uses.map(({ linkId, claim, page }) => (
              <li key={linkId}>
                {[claimLabel(claim), page].filter(Boolean).join(", ")}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
};
