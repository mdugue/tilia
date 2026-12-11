import { places } from "@urahn/core";
import type { Place, PlaceType, Tx } from "@urahn/core";

import { useDraft } from "../../components/edit-page";
import type { DraftState } from "../../components/edit-page";
import { parseCoordinate } from "./tree";

interface Draft {
  name: string;
  type: PlaceType;
  parentId: string | null;
  lat: string;
  lng: string;
  govId: string;
}

const coordinateText = (value: number | null): string =>
  value === null ? "" : String(value);

const draftOf = (place: Place): Draft => ({
  govId: place.govId ?? "",
  lat: coordinateText(place.lat),
  lng: coordinateText(place.lng),
  name: place.name,
  parentId: place.parentId,
  type: place.type,
});

const PLACE_DRAFT = {
  draftOf,
  write: (tx: Tx, place: Place, draft: Draft) => {
    const lat = parseCoordinate(draft.lat, "lat");
    const lng = parseCoordinate(draft.lng, "lng");
    if (!lat.ok) {
      // The page names the problem and does not save before it is fixed.
      throw new Error("Invalid latitude");
    }
    if (!lng.ok) {
      throw new Error("Invalid longitude");
    }
    tx.update(places, place.id, {
      govId: draft.govId.trim() || null,
      lat: lat.value,
      lng: lng.value,
      name: draft.name.trim(),
      parentId: draft.parentId,
      type: draft.type,
    });
  },
};

export type PlaceDraft = Draft;

/** The fields of a place while its page is being edited. */
export const usePlaceDraft = (
  place: Place,
  editing: boolean
): DraftState<Draft> => useDraft(place, PLACE_DRAFT, editing);
