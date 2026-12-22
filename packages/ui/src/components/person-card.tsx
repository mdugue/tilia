import {
  createHoverCardController,
  HoverCard,
  HoverCardContent,
} from "@ui-sdk/react/hover-card";
import { birthOf, deathOf, parentsOf } from "@urahn/core";
import type { LifeEvent } from "@urahn/core";
import { ArrowRightIcon } from "lucide-react";
import type { MouseEvent } from "react";

import { useTranslation } from "../i18n";
import { useLabels, whenAndWhere } from "../lib/labels";
import { useSnapshot } from "../state/app";
import { currentRoute, formatRoute } from "../state/router";
import { markFollowed } from "./morph";
import { PersonAvatar } from "./person-avatar";
import { PersonDates } from "./person-text";

/**
 * Connects every person link to the one preview card; the payload is the
 * id of the person a link points to.
 */
export const personCard = createHoverCardController<string>();

/** Marks what stands for a person on a canvas, for `previewHeld`. */
export const PERSON_ATTRIBUTE = "data-person-id";

/**
 * `onHold` of a canvas: touch has no hover, so a finger resting on a
 * person opens their preview. Says whether it did: only then the hold
 * was the whole press.
 */
export const previewHeld = (target: Element): boolean => {
  const anchor = target.closest(`[${PERSON_ATTRIBUTE}]`);
  const personId = anchor?.getAttribute(PERSON_ATTRIBUTE);
  if (anchor && personId) {
    if (anchor instanceof HTMLElement || anchor instanceof SVGElement) {
      anchor.focus({ preventScroll: true });
    }
    void personCard.open({ anchor, payload: personId });
    return true;
  }
  return false;
};

/**
 * `onClick` of a person link: following it ends resting on it. Without
 * this the preview would still open after its delay, over the next page,
 * when the link is gone before the pointer could leave it.
 */
export const endPreview = (event: { currentTarget: Element }): void => {
  event.currentTarget.dispatchEvent(new PointerEvent("pointerleave"));
};

/** The place whose preview was asked for last, and the page it is on. */
let previewed = { address: "", personId: "", slot: "" };

/**
 * `onPointerEnter` and `onFocus` of a person link that is a place a
 * profile opens from (`Morph`): "Profil anzeigen" in its preview then
 * opens the profile out of that place, as a press on the link does.
 */
export const notePreview = (personId: string, slot: string): void => {
  previewed = { address: formatRoute(currentRoute()), personId, slot };
};

/** Follows the card's link: the card goes, and its place is the way. */
const leaveCard = (event: MouseEvent, personId: string): void => {
  const here = previewed.address === formatRoute(currentRoute());
  if (here && previewed.personId === personId) {
    markFollowed(event, {
      id: personId,
      section: "persons",
      slot: previewed.slot,
    });
  }
  // Gone before the page changes: a card left over would cut it short.
  personCard.close();
};

/** One fact; the labels of all rows share a column. */
const Row = ({ label, value }: { label: string; value: string }) => (
  <>
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="m-0 min-w-0">{value}</dd>
  </>
);

const Fact = ({ event }: { event: LifeEvent | undefined }) => {
  const labels = useLabels();
  const where = whenAndWhere(useSnapshot(), event, labels.locale);
  if (!event || !where) {
    return null;
  }
  return <Row label={labels.event(event)} value={where} />;
};

const PersonPreview = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const labels = useLabels();
  if (!snapshot.persons.has(personId)) {
    return null;
  }
  const parents = parentsOf(snapshot, personId).map((link) =>
    labels.person(link.parentId)
  );
  return (
    <>
      <div className="flex items-center gap-3">
        <PersonAvatar personId={personId} size="lg" />
        <div className="flex min-w-0 flex-col">
          <span className="text-base leading-snug font-medium text-balance">
            {labels.person(personId)}
          </span>
          <PersonDates personId={personId} />
        </div>
      </div>
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm empty:hidden">
        <Fact event={birthOf(snapshot, personId)} />
        <Fact event={deathOf(snapshot, personId)} />
        {parents.length > 0 ? (
          <Row label={t("card.parents")} value={parents.join(", ")} />
        ) : null}
      </dl>
      <a
        className="border-border flex items-center justify-between border-t text-sm"
        data-ring="inset"
        data-slot="person-card-footer"
        href={formatRoute({ id: personId, view: "person" })}
        onClick={(event) => {
          leaveCard(event, personId);
        }}
      >
        {t("detail.showProfile")}
        <ArrowRightIcon aria-hidden="true" className="size-4" />
      </a>
    </>
  );
};

/**
 * The preview that opens when the pointer rests on a person link: portrait,
 * vital dates, parents and the way to the profile. Mounted once; the links
 * share it. Everything in it is also on the person's page, so touch users
 * miss nothing.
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
