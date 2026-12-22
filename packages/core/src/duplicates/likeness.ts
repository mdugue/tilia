import { targetKey } from "../snapshot/types";
import type { Citation, Place, TreeSnapshot } from "../snapshot/types";
import { norm } from "../tree-merge/keys";
import { saysOf } from "./fields";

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

/** Both are known and not the same; for texts made comparable before. */
export const isAtOdds = (
  a: string | null | undefined,
  b: string | null | undefined
): boolean => Boolean(a && b) && a !== b;

/** What the two say about themselves cannot be one place. */
export const placesConflict = (a: Place, b: Place): boolean =>
  isAtOdds(norm(a.govId), norm(b.govId)) ||
  (a.type !== "other" && b.type !== "other" && a.type !== b.type) ||
  kilometresApart(a, b) > MAX_DISTANCE_KM;

/** The scans of a citation, with the part of each that shows it. */
const scansOfCitation = (snapshot: TreeSnapshot, citationId: string): string =>
  (snapshot.mediaLinksByTarget.get(targetKey("citation", citationId)) ?? [])
    .map(({ cropRect, mediaId }) => `${mediaId} ${JSON.stringify(cropRect)}`)
    .toSorted()
    .join("\n");

/** A citation as it is compared, read once. */
export interface CitationEntry {
  id: string;
  page: string;
  /** What is known of it once: two that say it differently are two. */
  telling: readonly string[];
  /** All it says; equal texts say the same. */
  all: string;
  /** Who knew each of the statements it stands at. */
  informants: ReadonlyMap<string, string | null>;
}

export const citationEntry = (
  snapshot: TreeSnapshot,
  citation: Citation
): CitationEntry => {
  const says = saysOf(snapshot, "citation", citation);
  const scans = scansOfCitation(snapshot, citation.id);
  return {
    all: JSON.stringify([...says.values(), norm(citation.note), scans]),
    id: citation.id,
    informants: new Map(
      (snapshot.citationLinksByCitation.get(citation.id) ?? []).map((link) => [
        targetKey(link.targetKind, link.targetId),
        link.informant,
      ])
    ),
    page: says.get("page") ?? "",
    telling: [
      says.get("date") ?? "",
      says.get("transcription") ?? "",
      says.get("url") ?? "",
      scans,
    ],
  };
};

/** They say something differently, or who knew the same statement. */
export const citationsConflict = (
  a: CitationEntry,
  b: CitationEntry
): boolean =>
  a.telling.some((said, index) => isAtOdds(said, b.telling[index])) ||
  [...b.informants].some(([target, informant]) =>
    isAtOdds(a.informants.get(target), informant)
  );

/** The two say where they are found, and everything they say is the same. */
export const isSameCitation = (a: CitationEntry, b: CitationEntry): boolean =>
  a.page !== "" && a.all === b.all && !citationsConflict(a, b);
