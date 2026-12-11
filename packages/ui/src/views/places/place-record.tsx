import { PLACE_TYPES, placeLabel } from "@urahn/core";
import type { Place } from "@urahn/core";
import { useMemo } from "react";

import { mergeFields } from "../../components/edit-session";
import type { FieldDraft } from "../../components/edit-session";
import { coordinatesOf } from "../../components/map/geo";
import { Morph, MorphLink } from "../../components/morph";
import { ResearchLinks } from "../../components/outbound";
import {
  RecordCitations,
  RecordMedia,
  RecordNotes,
} from "../../components/panels/record-evidence";
import { PlacePicker } from "../../components/pickers";
import { deleteRecord } from "../../components/record-actions";
import {
  ChoiceValue,
  Control,
  Fact,
  Facts,
  TextValue,
} from "../../components/record-field";
import {
  RecordBlock,
  RecordPage,
  RecordSection,
  RecordTitle,
  SectionCrumb,
  useEditing,
} from "../../components/record-page";
import { useRowEdits } from "../../components/row-edits";
import { useLocale, useTranslation } from "../../i18n";
import { placeResearchLinks } from "../../lib/research-links";
import type { ResearchLink } from "../../lib/research-links";
import { useSnapshot } from "../../state/app";
import { CoordinateLookup } from "./coordinate-lookup";
import { usePlaceDraft } from "./place-draft";
import type { PlaceDraft } from "./place-draft";
import { PlaceEvents } from "./place-events";
import { PlaceMap } from "./place-map";
import { nameFieldsOf, nameRows, PlaceNames } from "./place-names";
import type { NameFields } from "./place-names";
import {
  buildPlaceTree,
  govUrl,
  openStreetMapUrl,
  parseCoordinate,
  placeAncestors,
  placeOrder,
  placeWithDescendants,
} from "./tree";

/** "Village, Saxony › Germany", every enclosing place a link. */
const Lies = ({ place }: { place: Place }) => {
  const { t } = useTranslation("places");
  const snapshot = useSnapshot();
  const ancestors = placeAncestors(snapshot, place.id);
  return (
    <p className="text-muted-foreground m-0 text-sm">
      {t(`domain:placeType.${place.type}`)}
      {ancestors.map((id, index) => (
        <span key={id}>
          {index === 0 ? ", " : " › "}
          <MorphLink
            className="hover:text-foreground inline-block underline-offset-2 hover:underline"
            id={id}
            section="places"
            slot="lies"
          >
            {snapshot.places.get(id)?.name}
          </MorphLink>
        </span>
      ))}
    </p>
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
    <RecordSection
      count={nodes.length}
      foreign
      note={t("page.withinNote")}
      title={t("page.within")}
    >
      <ul className="m-0 -mx-2 flex list-none flex-col p-0">
        {nodes.map((node) => (
          <li key={node.id}>
            <MorphLink
              className="hover:bg-muted text-foreground flex items-baseline gap-3 rounded-lg px-2 py-1.5 text-sm no-underline"
              id={node.id}
              section="places"
              slot="within"
            >
              <span className="flex min-w-0 flex-1">
                <Morph
                  at={{ id: node.id, section: "places", slot: "within" }}
                  part="title"
                >
                  <span className="min-w-0 truncate">{node.name}</span>
                </Morph>
              </span>
              <span className="text-muted-foreground shrink-0 text-xs">
                {t(`domain:placeType.${node.type}`)}
              </span>
            </MorphLink>
          </li>
        ))}
      </ul>
    </RecordSection>
  );
};

const COORDINATES = ["coordinates"] as const;
const GOV_ID = ["govId"] as const;

/** Where the draft puts the place, once both coordinates read. */
const locationOf = (draft: PlaceDraft): { lat: number; lng: number } | null => {
  const lat = parseCoordinate(draft.lat, "lat");
  const lng = parseCoordinate(draft.lng, "lng");
  return lat.ok && lng.ok && lat.value !== null && lng.value !== null
    ? { lat: lat.value, lng: lng.value }
    : null;
};

interface DetailsProps {
  draft: PlaceDraft;
  saved: PlaceDraft;
  patch: (changes: Partial<PlaceDraft>) => void;
}

/** Where the place lies on the globe and how registers know it. */
const Details = ({ draft, saved, patch }: DetailsProps) => {
  const { t } = useTranslation("places");
  const editing = useEditing();
  const snapshot = useSnapshot();
  const located = locationOf(draft);
  const govId = draft.govId.trim();
  if (!editing && !located && govId === "") {
    return null;
  }
  return (
    <RecordSection title={t("sections.details")}>
      <Facts>
        <Fact empty={draft.lat.trim() === ""} label={t("fields.lat")}>
          <TextValue
            className="max-w-48 tabular-nums"
            label={t("fields.lat")}
            onChange={(value) => {
              patch({ lat: value });
            }}
            saved={saved.lat}
            value={draft.lat}
          />
        </Fact>
        <Fact empty={draft.lng.trim() === ""} label={t("fields.lng")}>
          <TextValue
            className="max-w-48 tabular-nums"
            label={t("fields.lng")}
            onChange={(value) => {
              patch({ lng: value });
            }}
            saved={saved.lng}
            value={draft.lng}
          />
        </Fact>
        <Fact empty={govId === ""} label={t("fields.govId")}>
          <TextValue
            className="max-w-48"
            label={t("fields.govId")}
            onChange={(value) => {
              patch({ govId: value });
            }}
            saved={saved.govId}
            value={draft.govId}
          />
        </Fact>
      </Facts>
      {editing ? (
        <CoordinateLookup
          onPick={(hit) => {
            patch({ lat: String(hit.lat), lng: String(hit.lng) });
          }}
          query={[draft.name.trim(), placeLabel(snapshot, draft.parentId)]
            .filter(Boolean)
            .join(", ")}
        />
      ) : null}
    </RecordSection>
  );
};

/**
 * Searches for the place at other websites, filled with its name as the
 * page shows it, a draft included (D-100).
 */
const PlaceResearch = ({ draft }: { draft: PlaceDraft }) => {
  const { t } = useTranslation("places");
  const located = locationOf(draft);
  const govId = draft.govId.trim();
  const labels = new Map<string, string>();
  const links: ResearchLink[] = [];
  if (located) {
    links.push({
      host: "openstreetmap.org",
      href: openStreetMapUrl(located.lat, located.lng),
      id: "osm",
      sends: COORDINATES,
    });
    labels.set("osm", t("links.osm"));
  }
  if (govId !== "") {
    links.push({
      host: "gov.genealogy.net",
      href: govUrl(govId),
      id: "govEntry",
      sends: GOV_ID,
    });
    labels.set("govEntry", t("links.gov"));
  }
  links.push(...placeResearchLinks(draft.name, { hasGovId: govId !== "" }));
  if (links.length === 0) {
    return null;
  }
  return (
    <RecordSection title={t("research.title")}>
      <ResearchLinks
        label={(link) => labels.get(link.id) ?? t(`research.${link.id}`)}
        links={links}
      />
    </RecordSection>
  );
};

const problemOf = (
  draft: PlaceDraft,
  names: readonly NameFields[],
  t: (key: string) => string
): string | null => {
  if (draft.name.trim() === "") {
    return t("problems.name");
  }
  if (!parseCoordinate(draft.lat, "lat").ok) {
    return `${t("fields.lat")}: ${t("fields.latInvalid")}`;
  }
  if (!parseCoordinate(draft.lng, "lng").ok) {
    return `${t("fields.lng")}: ${t("fields.lngInvalid")}`;
  }
  return names.some((name) => name.name.trim() === "")
    ? t("problems.emptyName")
    : null;
};

interface PlaceRecordProps {
  place: Place;
  editing: boolean;
}

/**
 * A place, for reading and for editing. Its name and the map lead the page
 * in both states; while editing, name, kind, position and the further
 * names are fields in the places where they are read.
 */
export const PlaceRecord = ({ place, editing }: PlaceRecordProps) => {
  const { t } = useTranslation("places");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const form = usePlaceDraft(place, editing);
  const rows = useMemo(() => nameRows(place.id), [place.id]);
  const nameEdits = useRowEdits(rows, editing);
  const { draft, patch, saved } = form;
  const excluded = useMemo(
    () => [...placeWithDescendants(snapshot, place.id)],
    [snapshot, place.id]
  );
  const shownNames = (snapshot.placeNamesByPlace.get(place.id) ?? []).map(
    (entry) => nameEdits.of(entry.id, nameFieldsOf(entry))
  );
  const fields: FieldDraft = {
    ...mergeFields(form, nameEdits),
    problem: problemOf(draft, shownNames, t),
  };
  // A place without coordinates of its own is shown where the place around
  // it lies; the map says that the position is approximate.
  const onMap = coordinatesOf(snapshot, place.id) !== null;
  const target = { id: place.id, kind: "place" } as const;

  return (
    <RecordPage
      crumb={<SectionCrumb section="places" />}
      defaultOrder={() => placeOrder(buildPlaceTree(snapshot, locale).roots)}
      editing={editing}
      fields={fields}
      id={place.id}
      onDelete={async () => {
        await deleteRecord("place", place.id);
      }}
      section="places"
      subtitle={t(`domain:placeType.${place.type}`)}
      title={draft.name.trim() || place.name}
    >
      <RecordBlock>
        <header className="flex flex-col gap-1 pb-4">
          <RecordTitle id={place.id} section="places">
            <TextValue
              label={t("fields.name")}
              look="title"
              onChange={(name) => {
                patch({ name });
              }}
              required
              saved={saved.name}
              value={draft.name}
            />
          </RecordTitle>
          {editing ? (
            <Facts>
              <Fact label={t("fields.type")}>
                <ChoiceValue
                  label={t("fields.type")}
                  onChange={(type) => {
                    patch({ type });
                  }}
                  options={PLACE_TYPES.map((type) => ({
                    label: t(`domain:placeType.${type}`),
                    value: type,
                  }))}
                  saved={saved.type}
                  value={draft.type}
                />
              </Fact>
              <Fact label={t("fields.parent")}>
                <span className="block max-w-96" data-quiet-labels="">
                  <Control changed={draft.parentId !== saved.parentId}>
                    <PlacePicker
                      exclude={excluded}
                      label={t("fields.parent")}
                      onChange={(parentId) => {
                        patch({ parentId });
                      }}
                      placeholder={t("fields.parentNone")}
                      value={draft.parentId}
                    />
                  </Control>
                </span>
              </Fact>
            </Facts>
          ) : (
            <Lies place={place} />
          )}
        </header>
      </RecordBlock>
      {onMap || editing ? <PlaceMap place={place} /> : null}
      <Details draft={draft} patch={patch} saved={saved} />
      <PlaceNames edits={nameEdits} placeId={place.id} />
      <PlaceEvents placeId={place.id} />
      <Within placeId={place.id} />
      <RecordMedia target={target} />
      <RecordCitations target={target} />
      <RecordNotes target={target} />
      <PlaceResearch draft={draft} />
    </RecordPage>
  );
};
