import { places } from "@urahn/core";
import type { Place, PlaceType, Tx } from "@urahn/core";

import { useDraft } from "../../components/edit-page";
import type { DraftState } from "../../components/edit-page";
import { parsePosition, positionText } from "./position";

interface Draft {
  name: string;
  type: PlaceType;
  parentId: string | null;
  /** Latitude and longitude as one text, see `parsePosition`. */
  position: string;
  govId: string;
}

const draftOf = (place: Place): Draft => ({
  govId: place.govId ?? "",
  name: place.name,
  parentId: place.parentId,
  position: positionText(place.lat, place.lng),
  type: place.type,
});

const PLACE_DRAFT = {
  draftOf,
  write: (tx: Tx, place: Place, draft: Draft) => {
    const position = parsePosition(draft.position);
    if (!position.ok) {
      // The page names the problem and does not save before it is fixed.
      throw new Error("Invalid coordinates");
    }
    // Text nobody touched is not written back.
    const isMoved = draft.position !== positionText(place.lat, place.lng);
    tx.update(places, place.id, {
      govId: draft.govId.trim() || null,
      name: draft.name.trim(),
      parentId: draft.parentId,
      type: draft.type,
      ...(isMoved
        ? {
            lat: position.value?.lat ?? null,
            lng: position.value?.lng ?? null,
          }
        : {}),
    });
  },
};

export type PlaceDraft = Draft;

/** The fields of a place while its page is being edited. */
export const usePlaceDraft = (
  place: Place,
  editing: boolean
): DraftState<Draft> => useDraft(place, PLACE_DRAFT, editing);
