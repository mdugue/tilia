import type { TargetKind } from "../schema";
import { relativesOf } from "../snapshot/selectors";
import type { TreeSnapshot } from "../snapshot/types";
import type { MergePlan } from "./plan";

/** What a person here gets from a file. */
export interface PersonGains {
  /** Names and events the file adds, by their row id in it. */
  names: string[];
  events: string[];
  /** Persons here who become their relatives by it. */
  relatives: string[];
  /** Citations, notes and media at what is here already. */
  citations: number;
  notes: number;
  media: number;
  /** Something of the person itself: sex, portrait, forms of a name, ties. */
  isPatched: boolean;
}

/** Of a person's own columns, what a reader sees change. */
const SHOWN_COLUMNS = ["sex", "isLiving", "lineage", "primaryMediaId"] as const;

const noGains = (): PersonGains => ({
  citations: 0,
  events: [],
  isPatched: false,
  media: 0,
  names: [],
  notes: 0,
  relatives: [],
});

const isEmpty = (gains: PersonGains): boolean =>
  !gains.isPatched &&
  gains.citations + gains.notes + gains.media === 0 &&
  gains.names.length + gains.events.length + gains.relatives.length === 0;

/** The rows a patch gives more than the place of the first of its kind. */
const rowsWithDetails = (
  kind: TargetKind,
  patches: ReadonlyMap<string, object>
): { kind: TargetKind; id: string }[] =>
  [...patches].flatMap(([id, patch]) =>
    Object.keys(patch).some((column) => column !== "isPrimary")
      ? [{ id, kind }]
      : []
  );

/** The members of a family, those here to begin with. */
const membersOf = (
  index: Map<string, Set<string>>,
  familyId: string,
  here: readonly string[]
): Set<string> => {
  const members = index.get(familyId) ?? new Set(here);
  index.set(familyId, members);
  return members;
};

class Gains {
  readonly byPerson = new Map<string, PersonGains>();
  private readonly here: TreeSnapshot;
  private readonly plan: MergePlan;
  /** The child of each link to a family here. */
  private readonly childOf: ReadonlyMap<string, string>;

  constructor(here: TreeSnapshot, plan: MergePlan) {
    this.here = here;
    this.plan = plan;
    this.childOf = new Map(
      [...here.childrenByFamily.values()]
        .flat()
        .map((link) => [link.id, link.childId])
    );
  }

  private of(personId: string): PersonGains {
    const known = this.byPerson.get(personId) ?? noGains();
    this.byPerson.set(personId, known);
    return known;
  }

  private partnersIn(familyId: string | null | undefined): string[] {
    return (this.here.partnersByFamily.get(familyId ?? "") ?? []).map(
      (link) => link.personId
    );
  }

  /** The persons here a citation, note or picture is at. */
  private personsAt(kind: TargetKind, id: string): string[] {
    if (kind === "person") {
      return this.here.persons.has(id) ? [id] : [];
    }
    if (kind === "name") {
      const personId = this.here.names.get(id)?.personId;
      return personId ? [personId] : [];
    }
    if (kind === "family") {
      return this.partnersIn(id);
    }
    if (kind === "family_child") {
      const childId = this.childOf.get(id);
      return childId ? [childId] : [];
    }
    if (kind === "event") {
      const principals = (this.here.participantsByEvent.get(id) ?? []).flatMap(
        (link) =>
          link.role === "principal" && link.personId ? [link.personId] : []
      );
      const partners = this.partnersIn(this.here.events.get(id)?.familyId);
      return [...new Set([...principals, ...partners])];
    }
    return [];
  }

  namesAndEvents(): void {
    const { rows } = this.plan;
    for (const name of rows.names) {
      if (this.here.persons.has(name.personId)) {
        this.of(name.personId).names.push(name.id);
      }
    }
    const principals = new Map<string, Set<string>>();
    for (const link of rows.participants) {
      if (
        link.personId &&
        (link.role ?? "principal") === "principal" &&
        this.here.persons.has(link.personId)
      ) {
        const known = principals.get(link.eventId) ?? new Set();
        principals.set(link.eventId, known.add(link.personId));
      }
    }
    for (const event of rows.events) {
      for (const personId of new Set([
        ...(principals.get(event.id) ?? []),
        ...this.partnersIn(event.familyId),
      ])) {
        this.of(personId).events.push(event.id);
      }
    }
  }

  /** Links between two persons who are both here already. */
  relatives(): void {
    const { rows } = this.plan;
    const partners = new Map<string, Set<string>>();
    const children = new Map<string, Set<string>>();
    const partnersOf = (familyId: string) =>
      membersOf(partners, familyId, this.partnersIn(familyId));
    const childrenOf = (familyId: string) =>
      membersOf(
        children,
        familyId,
        (this.here.childrenByFamily.get(familyId) ?? []).map(
          (link) => link.childId
        )
      );
    for (const link of rows.partners) {
      partnersOf(link.familyId).add(link.personId);
    }
    for (const link of rows.children) {
      childrenOf(link.familyId).add(link.childId);
    }
    // A second family of the same couple makes nobody a new relative.
    const areRelated = (one: string, other: string): boolean =>
      relativesOf(this.here, one).some(([, id]) => id === other);
    const join = (a: string, b: string): void => {
      if (
        a === b ||
        !(this.here.persons.has(a) && this.here.persons.has(b)) ||
        areRelated(a, b)
      ) {
        return;
      }
      for (const [one, other] of [
        [a, b],
        [b, a],
      ] as const) {
        const { relatives } = this.of(one);
        if (!relatives.includes(other)) {
          relatives.push(other);
        }
      }
    };
    for (const { childId, familyId } of rows.children) {
      for (const parentId of partnersOf(familyId)) {
        join(childId, parentId);
      }
    }
    for (const { familyId, personId } of rows.partners) {
      for (const otherId of [
        ...partnersOf(familyId),
        ...childrenOf(familyId),
      ]) {
        join(personId, otherId);
      }
    }
  }

  citationsNotesAndMedia(): void {
    const { fileSourceId, rows } = this.plan;
    // The file's own source only says where a value came from.
    const byFile = new Set(
      rows.citations
        .filter((row) => row.sourceId === fileSourceId)
        .map((row) => row.id)
    );
    for (const link of rows.citationLinks) {
      if (!byFile.has(link.citationId)) {
        for (const id of this.personsAt(link.targetKind, link.targetId)) {
          this.of(id).citations += 1;
        }
      }
    }
    for (const note of rows.notes) {
      for (const id of this.personsAt(note.targetKind, note.targetId)) {
        this.of(id).notes += 1;
      }
    }
    for (const link of rows.mediaLinks) {
      for (const id of this.personsAt(link.targetKind, link.targetId)) {
        this.of(id).media += 1;
      }
    }
  }

  /** Godparents, witnesses and the like, between persons who are here. */
  ties(): void {
    const { associations, participants } = this.plan.rows;
    for (const { associateId, personId } of associations) {
      if (
        this.here.persons.has(personId) &&
        this.here.persons.has(associateId)
      ) {
        this.of(personId).isPatched = true;
        this.of(associateId).isPatched = true;
      }
    }
    for (const { eventId, personId, role } of participants) {
      // The principal of a new event has the event itself.
      const isTie =
        this.here.events.has(eventId) || (role ?? "principal") !== "principal";
      if (isTie && personId && this.here.persons.has(personId)) {
        this.of(personId).isPatched = true;
      }
    }
  }

  patches(): void {
    for (const [personId, patch] of this.plan.personPatches) {
      if (SHOWN_COLUMNS.some((column) => column in patch)) {
        this.of(personId).isPatched = true;
      }
    }
    const detailed = [
      ...this.plan.fillings.flatMap(({ at }) => at),
      ...rowsWithDetails("name", this.plan.namePatches),
      ...rowsWithDetails("event", this.plan.eventPatches),
      ...rowsWithDetails("family_child", this.plan.childPatches),
    ];
    for (const { id, kind } of detailed) {
      for (const personId of this.personsAt(kind, id)) {
        this.of(personId).isPatched = true;
      }
    }
    for (const [familyId, patch] of this.plan.familyPatches) {
      for (const personId of "type" in patch ? this.partnersIn(familyId) : []) {
        this.of(personId).isPatched = true;
      }
    }
  }
}

/**
 * What a merge adds to each person here, by person. What it adds to a
 * couple (a wedding, a citation of their marriage) counts for both. New
 * persons are none of it: they are listed as such.
 */
export const gainsOf = (
  here: TreeSnapshot,
  plan: MergePlan
): Map<string, PersonGains> => {
  const gains = new Gains(here, plan);
  gains.namesAndEvents();
  gains.relatives();
  gains.citationsNotesAndMedia();
  gains.ties();
  gains.patches();
  return new Map([...gains.byPerson].filter(([, entry]) => !isEmpty(entry)));
};
