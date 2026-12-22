import { targetKey } from "../snapshot/types";
import type { Citation, Place, TreeSnapshot } from "../snapshot/types";
import { norm } from "../tree-merge/keys";
import { compareRecords } from "./fields";

/** Two places further apart than this are two. */
const MAX_DISTANCE_KM = 10;
const EARTH_RADIUS_KM = 6371;
const DEGREES = 180;

type Position = Pick<Place, "lat" | "lng">;

const radians = (degrees: number): number => (degrees * Math.PI) / DEGREES;

const kilometresApart = (a: Position, b: Position): number => {
  if (a.lat === null || a.lng === null || b.lat === null || b.lng === null) {
    return 0;
  }
  const north = Math.sin(radians(b.lat - a.lat) / 2);
  const east = Math.sin(radians(b.lng - a.lng) / 2);
  const chord =
    north * north +
    Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * east * east;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(chord)));
};

/** Both are known and not the same. */
export const conflict = (
  a: string | null | undefined,
  b: string | null | undefined
): boolean => Boolean(a && b) && norm(a) !== norm(b);

/** What the two say about themselves cannot be one place. */
export const placesConflict = (a: Place, b: Place): boolean =>
  conflict(a.govId, b.govId) ||
  (a.type !== "other" && b.type !== "other" && a.type !== b.type) ||
  kilometresApart(a, b) > MAX_DISTANCE_KM;

/** The scans of a citation, with the part of each that shows it. */
export const scansOfCitation = (
  snapshot: TreeSnapshot,
  citationId: string
): string =>
  (snapshot.mediaLinksByTarget.get(targetKey("citation", citationId)) ?? [])
    .map(({ cropRect, mediaId }) => `${mediaId} ${JSON.stringify(cropRect)}`)
    .toSorted()
    .join("\n");

/** They judge the same statement differently: who knew it. */
export const informantsConflict = (
  snapshot: TreeSnapshot,
  a: Citation,
  b: Citation
): boolean => {
  const said = new Map(
    (snapshot.citationLinksByCitation.get(a.id) ?? []).map((link) => [
      targetKey(link.targetKind, link.targetId),
      link.informant,
    ])
  );
  return (snapshot.citationLinksByCitation.get(b.id) ?? []).some((link) =>
    conflict(
      said.get(targetKey(link.targetKind, link.targetId)),
      link.informant
    )
  );
};

/** The two say where they are found, and everything they say is the same. */
export const isSameCitation = (
  snapshot: TreeSnapshot,
  a: Citation,
  b: Citation
): boolean =>
  norm(a.page) !== "" &&
  norm(a.note) === norm(b.note) &&
  scansOfCitation(snapshot, a.id) === scansOfCitation(snapshot, b.id) &&
  !informantsConflict(snapshot, a, b) &&
  compareRecords(snapshot, "citation", [a.id, b.id]).every(
    ({ says: [first, second] }) => first === second
  );
