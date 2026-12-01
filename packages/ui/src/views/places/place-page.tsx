import type { Place } from "@tilia/core";
import { useMemo } from "react";

import { ActionBar } from "../../components/action-bar";
import { Page } from "../../components/page";
import { RecordEvidence } from "../../components/panels/record-evidence";
import { askDeletePlace } from "../../components/record-actions";
import {
  Crumb,
  Fact,
  RecordHero,
  RecordLayout,
  RecordSection,
  useRecordActions,
} from "../../components/record-page";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { navigate } from "../../state/router";
import { PlaceEvents } from "./place-events";
import { ExternalLink } from "./place-form";
import { PlaceMap } from "./place-map";
import {
  buildPlaceTree,
  govUrl,
  openStreetMapUrl,
  placeAncestors,
} from "./tree";
import type { PlaceNode } from "./tree";

const COORDINATE_DIGITS = 4;

export const PlacesCrumb = () => {
  const { t } = useTranslation("places");
  return <Crumb href="#/places" label={t("title")} />;
};

const hrefOf = (placeId: string): string =>
  `#/places/${encodeURIComponent(placeId)}`;

const LINK_CLASS = "hover:text-foreground underline-offset-2 hover:underline";

const depthFirst = (nodes: readonly PlaceNode[], out: string[] = []) => {
  for (const node of nodes) {
    out.push(node.id);
    depthFirst(node.children, out);
  }
  return out;
};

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
const Within = ({ nodes }: { nodes: readonly PlaceNode[] }) => {
  const { t } = useTranslation("places");
  return (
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
  const tree = useMemo(
    () => buildPlaceTree(snapshot, locale),
    [snapshot, locale]
  );
  const children = tree.byId.get(place.id)?.children ?? [];
  const actions = useRecordActions({
    defaultOrder: () => depthFirst(tree.roots),
    id: place.id,
    onDelete: async () => {
      if (await askDeletePlace(place.id)) {
        navigate(
          place.parentId
            ? { id: place.parentId, view: "places" }
            : { view: "places" },
          { force: true, replace: true }
        );
      }
    },
    section: "places",
  });
  const hasCoordinates = place.lat !== null && place.lng !== null;

  return (
    <Page
      actions={<ActionBar actions={actions} label={place.name} />}
      breadcrumb={<PlacesCrumb />}
      subtitle={t(`domain:placeType.${place.type}`)}
      title={place.name}
      variant="flush"
    >
      <RecordLayout
        aside={
          <>
            {children.length > 0 ? <Within nodes={children} /> : null}
            <Names placeId={place.id} />
            {hasCoordinates || place.govId ? (
              <RecordSection title={t("sections.details")}>
                <dl className="m-0 flex flex-col gap-3">
                  <Fact label={t("page.coordinates")}>
                    {place.lat !== null && place.lng !== null
                      ? `${place.lat.toFixed(COORDINATE_DIGITS)}, ${place.lng.toFixed(COORDINATE_DIGITS)}`
                      : null}
                  </Fact>
                  <Fact label={t("fields.govId")}>{place.govId}</Fact>
                </dl>
                <div className="flex flex-col items-start gap-1.5">
                  {place.lat !== null && place.lng !== null ? (
                    <ExternalLink
                      href={openStreetMapUrl(place.lat, place.lng)}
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
        {hasCoordinates ? <PlaceMap place={place} /> : null}
        <PlaceEvents key={place.id} placeId={place.id} />
      </RecordLayout>
    </Page>
  );
};
