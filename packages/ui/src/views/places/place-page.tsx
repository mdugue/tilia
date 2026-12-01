import type { Place } from "@tilia/core";
import { useMemo } from "react";

import { ActionBar } from "../../components/action-bar";
import { coordinatesOf } from "../../components/map/geo";
import { Page } from "../../components/page";
import { RecordEvidence } from "../../components/panels/record-evidence";
import { deleteRecord } from "../../components/record-actions";
import {
  Fact,
  RecordHero,
  RecordLayout,
  RecordSection,
  SectionCrumb,
  useRecordActions,
} from "../../components/record-page";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { formatRoute } from "../../state/router";
import { PlaceEvents } from "./place-events";
import { ExternalLink } from "./place-form";
import { PlaceMap } from "./place-map";
import {
  buildPlaceTree,
  govUrl,
  openStreetMapUrl,
  placeAncestors,
  placeOrder,
} from "./tree";

/** Enough to find the place on a map; the edit page shows every digit. */
const DISPLAY_DIGITS = 4;

const hrefOf = (placeId: string): string =>
  formatRoute({ id: placeId, view: "places" });

const LINK_CLASS = "hover:text-foreground underline-offset-2 hover:underline";

/** "Village · Saxony › Germany", every enclosing place a link. */
const Lies = ({ place }: { place: Place }) => {
  const { t } = useTranslation("places");
  const snapshot = useSnapshot();
  const ancestors = placeAncestors(snapshot, place.id);
  return (
    <>
      {t(`domain:placeType.${place.type}`)}
      {ancestors.map((id, index) => (
        <span key={id}>
          {index === 0 ? " · " : " › "}
          <a className={LINK_CLASS} href={hrefOf(id)}>
            {snapshot.places.get(id)?.name}
          </a>
        </span>
      ))}
    </>
  );
};

/** The places that lie inside this one. */
const Within = ({ placeId }: { placeId: string }) => {
  const { t } = useTranslation("places");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const nodes = useMemo(
    () =>
      (snapshot.placeChildren.get(placeId) ?? []).toSorted((a, b) =>
        a.name.localeCompare(b.name, locale, {
          numeric: true,
          sensitivity: "base",
        })
      ),
    [snapshot, placeId, locale]
  );
  return nodes.length === 0 ? null : (
    <RecordSection title={t("page.within")}>
      <ul className="-mx-2 flex flex-col">
        {nodes.map((node) => (
          <li key={node.id}>
            <a
              className="hover:bg-muted flex items-baseline gap-3 rounded-lg px-2 py-1.5 no-underline"
              href={hrefOf(node.id)}
            >
              <span className="min-w-0 flex-1 truncate">{node.name}</span>
              <span className="text-muted-foreground shrink-0 text-xs">
                {t(`domain:placeType.${node.type}`)}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </RecordSection>
  );
};

/** Historical and foreign names, for reading. */
const Names = ({ placeId }: { placeId: string }) => {
  const { t } = useTranslation("places");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const names = snapshot.placeNamesByPlace.get(placeId) ?? [];
  return names.length === 0 ? null : (
    <RecordSection title={t("names.title")}>
      <ul className="flex flex-col gap-1.5">
        {names.map((entry) => (
          <li className="flex items-baseline gap-2" key={entry.id}>
            <span className="min-w-0 flex-1">
              {entry.name}
              {entry.language ? (
                <span className="text-muted-foreground ms-2 text-xs uppercase">
                  {entry.language}
                </span>
              ) : null}
            </span>
            <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
              {labels.date(entry.dateValue)}
            </span>
          </li>
        ))}
      </ul>
    </RecordSection>
  );
};

/** A place for reading: where it lies, what happened there, what is in it. */
export const PlacePage = ({ place }: { place: Place }) => {
  const { t } = useTranslation("places");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const actions = useRecordActions({
    defaultOrder: () => placeOrder(buildPlaceTree(snapshot, locale).roots),
    id: place.id,
    onDelete: async () => {
      await deleteRecord("place", place.id);
    },
    section: "places",
  });
  const coordinates =
    place.lat !== null && place.lng !== null
      ? { lat: place.lat, lng: place.lng }
      : null;
  // A place without coordinates of its own is shown where the place around
  // it lies; the map says that the position is approximate.
  const onMap = coordinatesOf(snapshot, place.id) !== null;

  return (
    <Page
      actions={<ActionBar actions={actions} label={place.name} />}
      breadcrumb={<SectionCrumb section="places" />}
      subtitle={t(`domain:placeType.${place.type}`)}
      title={place.name}
      variant="flush"
    >
      <RecordLayout
        aside={
          <>
            <Within placeId={place.id} />
            <Names placeId={place.id} />
            {coordinates || place.govId ? (
              <RecordSection title={t("sections.details")}>
                <dl className="m-0 flex flex-col gap-3">
                  <Fact label={t("page.coordinates")}>
                    {coordinates
                      ? `${coordinates.lat.toFixed(DISPLAY_DIGITS)}, ${coordinates.lng.toFixed(DISPLAY_DIGITS)}`
                      : null}
                  </Fact>
                  <Fact label={t("fields.govId")}>{place.govId}</Fact>
                </dl>
                <div className="flex flex-col items-start gap-1.5">
                  {coordinates ? (
                    <ExternalLink
                      href={openStreetMapUrl(coordinates.lat, coordinates.lng)}
                      label={t("links.osm")}
                    />
                  ) : null}
                  {place.govId ? (
                    <ExternalLink
                      href={govUrl(place.govId)}
                      label={t("links.gov")}
                    />
                  ) : null}
                </div>
              </RecordSection>
            ) : null}
            <RecordEvidence target={{ id: place.id, kind: "place" }} />
          </>
        }
      >
        <RecordHero subtitle={<Lies place={place} />} title={place.name} />
        {onMap ? <PlaceMap place={place} /> : null}
        <PlaceEvents placeId={place.id} />
      </RecordLayout>
    </Page>
  );
};
