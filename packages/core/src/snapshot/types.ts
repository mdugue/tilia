import type {
  citationLinks,
  citations,
  eventParticipants,
  events,
  families,
  familyChildren,
  familyPartners,
  mediaItems,
  mediaLinks,
  personAssociations,
  personNames,
  persons,
  placeNames,
  places,
  posterDesigns,
  repositories,
  researchNotes,
  sources,
  TargetKind,
} from "../schema";
import type { NameScript } from "./name-order";

export type Person = typeof persons.$inferSelect;
export type PersonName = typeof personNames.$inferSelect;
export type Family = typeof families.$inferSelect;
export type FamilyPartner = typeof familyPartners.$inferSelect;
export type FamilyChild = typeof familyChildren.$inferSelect;
export type LifeEvent = typeof events.$inferSelect;
export type EventParticipant = typeof eventParticipants.$inferSelect;
export type PersonAssociation = typeof personAssociations.$inferSelect;
export type Place = typeof places.$inferSelect;
export type PlaceName = typeof placeNames.$inferSelect;
export type Repository = typeof repositories.$inferSelect;
export type Source = typeof sources.$inferSelect;
export type Citation = typeof citations.$inferSelect;
export type CitationLink = typeof citationLinks.$inferSelect;
export type ResearchNote = typeof researchNotes.$inferSelect;
export type MediaItem = typeof mediaItems.$inferSelect;
export type MediaLink = typeof mediaLinks.$inferSelect;
export type PosterDesign = typeof posterDesigns.$inferSelect;

/** Key for polymorphic lookups, e.g. `person:0190…`. */
export type TargetKey = `${TargetKind}:${string}`;
export const targetKey = (kind: TargetKind, id: string): TargetKey =>
  `${kind}:${id}`;

/**
 * Read-only, fully indexed in-memory view of one tree (non-deleted rows).
 * Engines (kinship, sanity, layout) and the UI read from it; SQLite stays the
 * source of truth and the snapshot is reloaded after every write.
 */
export interface TreeSnapshot {
  meta: ReadonlyMap<string, string>;
  /**
   * How `displayName` shows names: as entered or in Latin letters. A
   * setting of the viewer, not of the tree (`withNameScript`).
   */
  nameScript: NameScript;

  persons: ReadonlyMap<string, Person>;
  names: ReadonlyMap<string, PersonName>;
  /** Primary name first, then by `sortOrder`. */
  namesByPerson: ReadonlyMap<string, readonly PersonName[]>;

  families: ReadonlyMap<string, Family>;
  /** Sorted by slot (1, 2). */
  partnersByFamily: ReadonlyMap<string, readonly FamilyPartner[]>;
  /** Families in which the person is a partner. */
  familiesByPartner: ReadonlyMap<string, readonly string[]>;
  /** Sorted by `sortOrder`. */
  childrenByFamily: ReadonlyMap<string, readonly FamilyChild[]>;
  /** Families in which the person is a child (birth, adoptive, ...). */
  familiesByChild: ReadonlyMap<string, readonly FamilyChild[]>;

  events: ReadonlyMap<string, LifeEvent>;
  participantsByEvent: ReadonlyMap<string, readonly EventParticipant[]>;
  participationsByPerson: ReadonlyMap<string, readonly EventParticipant[]>;
  /** Ties a person holds to others (`ASSO`), by `personId`, in order. */
  associationsByPerson: ReadonlyMap<string, readonly PersonAssociation[]>;
  /** The same ties, seen from the person they name (`associateId`). */
  associationsByAssociate: ReadonlyMap<string, readonly PersonAssociation[]>;
  eventsByFamily: ReadonlyMap<string, readonly LifeEvent[]>;
  eventsByPlace: ReadonlyMap<string, readonly LifeEvent[]>;

  places: ReadonlyMap<string, Place>;
  placeChildren: ReadonlyMap<string, readonly Place[]>;
  placeNamesByPlace: ReadonlyMap<string, readonly PlaceName[]>;

  repositories: ReadonlyMap<string, Repository>;
  sources: ReadonlyMap<string, Source>;
  sourcesByRepository: ReadonlyMap<string, readonly Source[]>;
  citations: ReadonlyMap<string, Citation>;
  citationsBySource: ReadonlyMap<string, readonly Citation[]>;
  citationLinksByTarget: ReadonlyMap<TargetKey, readonly CitationLink[]>;
  citationLinksByCitation: ReadonlyMap<string, readonly CitationLink[]>;

  notes: ReadonlyMap<string, ResearchNote>;
  notesByTarget: ReadonlyMap<TargetKey, readonly ResearchNote[]>;

  media: ReadonlyMap<string, MediaItem>;
  mediaLinksByTarget: ReadonlyMap<TargetKey, readonly MediaLink[]>;
  mediaLinksByMedia: ReadonlyMap<string, readonly MediaLink[]>;

  /** Posters and cards kept in Gestalten. */
  posterDesigns: ReadonlyMap<string, PosterDesign>;
}

/** The raw rows a snapshot is built from; handy for tests and generators. */
export interface TreeRows {
  meta: { key: string; value: string }[];
  persons: Person[];
  names: PersonName[];
  families: Family[];
  familyPartners: FamilyPartner[];
  familyChildren: FamilyChild[];
  events: LifeEvent[];
  eventParticipants: EventParticipant[];
  associations: PersonAssociation[];
  places: Place[];
  placeNames: PlaceName[];
  repositories: Repository[];
  sources: Source[];
  citations: Citation[];
  citationLinks: CitationLink[];
  notes: ResearchNote[];
  media: MediaItem[];
  mediaLinks: MediaLink[];
  posterDesigns: PosterDesign[];
}
