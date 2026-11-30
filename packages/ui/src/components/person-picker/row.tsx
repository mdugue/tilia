import { birthOf, parentsOf, partnersOf } from "@tilia/core";
import type { TreeSnapshot } from "@tilia/core";

import { useTranslation } from "../../i18n";
import { lifespanOf, useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { PersonAvatar } from "../person-avatar";
import { highlightParts } from "./search";

const MAX_RELATIVES = 2;

type Labels = ReturnType<typeof useLabels>;

const unique = (ids: readonly (string | null)[]): string[] => [
  ...new Set(ids.filter((id): id is string => id !== null)),
];

/**
 * What tells namesakes apart: where someone was born and whose child or
 * partner they are.
 */
const contextOf = (
  snapshot: TreeSnapshot,
  labels: Labels,
  personId: string,
  words: { parents: string; partner: string }
): string => {
  const parts: string[] = [];
  const birthPlace = birthOf(snapshot, personId)?.placeId;
  if (birthPlace) {
    parts.push(labels.place(birthPlace, 1));
  }
  const parents = unique(
    parentsOf(snapshot, personId).map((link) => link.parentId)
  ).slice(0, MAX_RELATIVES);
  const partners = unique(
    partnersOf(snapshot, personId).map((link) => link.partnerId)
  ).slice(0, MAX_RELATIVES);
  if (parents.length > 0) {
    const names = parents.map((id) => labels.person(id, "short")).join(" & ");
    parts.push(`${words.parents} ${names}`);
  } else if (partners.length > 0) {
    const names = partners.map((id) => labels.person(id, "short")).join(", ");
    parts.push(`${words.partner} ${names}`);
  }
  return parts.join(" · ");
};

interface PersonResultProps {
  personId: string;
  /** Typed text whose matches are emphasised in the name. */
  query?: string;
  /** Small note at the end, e.g. "sounds alike" or "home person". */
  badge?: string;
}

/** A person as a generous result row: face, name, life dates and context. */
export const PersonResult = ({
  personId,
  query = "",
  badge,
}: PersonResultProps) => {
  const { t } = useTranslation();
  const snapshot = useSnapshot();
  const labels = useLabels();
  const name = labels.person(personId, "surname-first");
  const lifespan = lifespanOf(snapshot, personId);
  const context = contextOf(snapshot, labels, personId, {
    parents: t("personPicker.childOf"),
    partner: t("personPicker.partnerOf"),
  });
  return (
    <span className="flex min-w-0 flex-1 items-center gap-3">
      <PersonAvatar personId={personId} size="md" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-baseline gap-2">
          <span className="min-w-0 truncate font-medium">
            {highlightParts(name, query).map((part, position) =>
              part.hit ? (
                // oxlint-disable-next-line react/no-array-index-key -- parts have no identity beyond their position
                <mark className="text-accent bg-transparent" key={position}>
                  {part.text}
                </mark>
              ) : (
                part.text
              )
            )}
          </span>
          {lifespan ? (
            <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
              {lifespan}
            </span>
          ) : null}
        </span>
        {context ? (
          <span className="text-muted-foreground truncate text-xs">
            {context}
          </span>
        ) : null}
      </span>
      {badge ? (
        <span className="bg-muted text-muted-foreground shrink-0 rounded-full px-2 py-0.5 text-[0.6875rem]">
          {badge}
        </span>
      ) : null}
    </span>
  );
};
