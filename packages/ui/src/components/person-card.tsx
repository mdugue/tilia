import { birthOf, deathOf, parentsOf } from "@tilia/core";
import type { LifeEvent } from "@tilia/core";
import {
  createHoverCardController,
  HoverCard,
  HoverCardContent,
} from "@ui-sdk/react/hover-card";

import { useTranslation } from "../i18n";
import { useLabels } from "../lib/labels";
import { useSnapshot } from "../state/app";
import { PersonAvatar } from "./person-avatar";

/**
 * Connects every person link to the one preview card; the payload is the
 * id of the person a link points to.
 */
export const personCard = createHoverCardController<string>();

const Fact = ({ event }: { event: LifeEvent | undefined }) => {
  const labels = useLabels();
  if (!event) {
    return null;
  }
  const where = [
    labels.date(event.dateValue, "short"),
    labels.place(event.placeId, 2),
  ]
    .filter(Boolean)
    .join(", ");
  if (!where) {
    return null;
  }
  return (
    <div className="flex gap-2">
      <dt className="text-muted-foreground shrink-0">{labels.event(event)}</dt>
      <dd className="m-0 min-w-0">{where}</dd>
    </div>
  );
};

const PersonPreview = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const labels = useLabels();
  if (!snapshot.persons.has(personId)) {
    return null;
  }
  const lifespan = labels.lifespan(personId);
  const parents = parentsOf(snapshot, personId).map((link) =>
    labels.person(link.parentId)
  );
  return (
    <>
      <div className="flex items-center gap-3">
        <PersonAvatar personId={personId} size="lg" />
        <div className="flex min-w-0 flex-col">
          <span className="font-medium">{labels.person(personId)}</span>
          {lifespan ? (
            <span className="text-muted-foreground text-xs tabular-nums">
              {lifespan}
            </span>
          ) : null}
        </div>
      </div>
      <dl className="m-0 flex flex-col gap-1 text-sm empty:hidden">
        <Fact event={birthOf(snapshot, personId)} />
        <Fact event={deathOf(snapshot, personId)} />
        {parents.length > 0 ? (
          <div className="flex gap-2">
            <dt className="text-muted-foreground shrink-0">
              {t("card.parents")}
            </dt>
            <dd className="m-0 min-w-0">{parents.join(", ")}</dd>
          </div>
        ) : null}
      </dl>
    </>
  );
};

/**
 * The preview that opens when the pointer rests on a person link: portrait,
 * vital dates and parents. Mounted once; the links share it. Everything in
 * it is also on the person's page, so touch users miss nothing.
 */
export const PersonCard = () => (
  <HoverCard controller={personCard}>
    <HoverCardContent<string> align="start">
      {(state) =>
        state.payload ? <PersonPreview personId={state.payload} /> : null
      }
    </HoverCardContent>
  </HoverCard>
);
