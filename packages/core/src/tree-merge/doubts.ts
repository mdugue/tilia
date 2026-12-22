import {
  isCloselyDated,
  livedApart,
  sexesConflict,
  shares,
  yearsConflict,
} from "../sanity/likeness";
import type { YearRange } from "../sanity/likeness";
import { relativesOf } from "../snapshot/selectors";
import type { KinRelation } from "../snapshot/selectors";
import type { TreeSnapshot } from "../snapshot/types";
import type { PersonPair } from "./match";
import { datedAlike, Sketches } from "./sketch";
import type { Sketch } from "./sketch";

/**
 * Why a person of the file is not simply taken for the one here who comes
 * to mind:
 * - `several`: more than one person here fits;
 * - `rival`: a second person of the file fits the one here as well;
 * - `birth` / `death`: the two are alike, but this date differs;
 * - `name`: only the name says so.
 */
export type DoubtReason = "several" | "rival" | "birth" | "death" | "name";

/** A person of the file who may be someone here; only the user can tell. */
export interface PairingDoubt {
  incomingId: string;
  /** Who they may be, the likeliest first. */
  hereIds: string[];
  reason: DoubtReason;
}

/** More persons than this to choose from are no help. */
const MOST_CANDIDATES = 3;
/** Dates further apart than this are no slip of the pen. */
const MAX_SLIP_YEARS = 10;

const RELATIONS_THAT_TELL: readonly KinRelation[] = ["parent", "partner"];

const yearsApart = (a: YearRange | null, b: YearRange | null): number =>
  a && b ? Math.max(a[0], b[0]) - Math.min(a[1], b[1]) : 0;

interface Candidate {
  hereId: string;
  reason: "fits" | "birth" | "death" | "name";
  /** How much says that the two are one person. */
  support: number;
}

/** A birth is missing or wide open: the dates could not say more. */
const sayTooLittle = (a: Sketch, b: Sketch): boolean =>
  !(isCloselyDated(a.birth) && isCloselyDated(b.birth));

class Doubts {
  private readonly sketches: Sketches;
  private readonly here: TreeSnapshot;
  private readonly incoming: TreeSnapshot;
  /** Persons here who have their pair in the file. */
  private readonly taken: ReadonlySet<string>;

  constructor(
    here: TreeSnapshot,
    incoming: TreeSnapshot,
    taken: ReadonlySet<string>
  ) {
    this.here = here;
    this.incoming = incoming;
    this.taken = taken;
    this.sketches = new Sketches(here, incoming);
  }

  /** Relatives of a pair by the same relation and given name, both left. */
  nearPairs(
    pairs: readonly PersonPair[],
    isOpen: (incomingId: string) => boolean
  ): Map<string, Set<string>> {
    const near = new Map<string, Set<string>>();
    for (const pair of pairs) {
      const theirs = relativesOf(this.incoming, pair.incomingId).filter(
        ([, id]) => isOpen(id)
      );
      if (theirs.length === 0) {
        continue;
      }
      const ours = relativesOf(this.here, pair.hereId).filter(
        ([, id]) => !this.taken.has(id)
      );
      for (const [relation, incomingId] of theirs) {
        const sketch = this.sketches.of("incoming", incomingId);
        for (const [kind, hereId] of ours) {
          if (
            kind === relation &&
            !sketch.isUnnamed &&
            shares(sketch.given, this.sketches.of("here", hereId).given)
          ) {
            const found = near.get(incomingId) ?? new Set();
            near.set(incomingId, found.add(hereId));
          }
        }
      }
    }
    return near;
  }

  /** Both have parents, or both a partner, and none of them has one name. */
  private familiesDiffer(incomingId: string, hereId: string): boolean {
    const namesOf = (side: "here" | "incoming", id: string) =>
      relativesOf(this[side], id).map(([relation, relativeId]) => ({
        given: this.sketches.of(side, relativeId).given,
        relation,
      }));
    const theirs = namesOf("incoming", incomingId);
    const ours = namesOf("here", hereId);
    return RELATIONS_THAT_TELL.some((relation) => {
      const a = theirs.filter((entry) => entry.relation === relation);
      const b = ours.filter((entry) => entry.relation === relation);
      return (
        a.length > 0 &&
        b.length > 0 &&
        !a.some((one) => b.some((other) => shares(one.given, other.given)))
      );
    });
  }

  /** What speaks for the two being one person, and what against. */
  weigh(incomingId: string, hereId: string, isNear: boolean): Candidate | null {
    const theirs = this.sketches.of("incoming", incomingId);
    const ours = this.sketches.of("here", hereId);
    if (sexesConflict(theirs.sex, ours.sex) || livedApart(theirs, ours)) {
      return null;
    }
    const support =
      Number(isNear) +
      Number(datedAlike(theirs, ours)) +
      Number(this.sketches.shareRelative(incomingId, hereId));
    const birth = yearsConflict(theirs.birth, ours.birth);
    const death = yearsConflict(theirs.death, ours.death);
    if (birth || death) {
      const slip = Math.max(
        yearsApart(theirs.birth, ours.birth),
        yearsApart(theirs.death, ours.death)
      );
      return (birth && death) || support === 0 || slip > MAX_SLIP_YEARS
        ? null
        : { hereId, reason: birth ? "birth" : "death", support };
    }
    if (support > 0) {
      return { hereId, reason: "fits", support: support + 1 };
    }
    return sayTooLittle(theirs, ours) &&
      !this.familiesDiffer(incomingId, hereId)
      ? { hereId, reason: "name", support: 0 }
      : null;
  }

  all(
    pairs: readonly PersonPair[],
    apart: ReadonlySet<string>
  ): PairingDoubt[] {
    const paired = new Set(pairs.map((pair) => pair.incomingId));
    const isOpen = (id: string) => !(paired.has(id) || apart.has(id));
    const near = this.nearPairs(pairs, isOpen);
    const hereByName = this.sketches.byName("here", "named");
    const incomingByName = this.sketches.byName("incoming", "named");
    /** Nobody else on either side has one of these names. */
    const isOnlyNamesake = (names: ReadonlySet<string>): boolean =>
      [...names].every(
        (key) =>
          (hereByName.get(key)?.length ?? 0) <= 1 &&
          (incomingByName.get(key)?.length ?? 0) <= 1
      );
    const doubts: PairingDoubt[] = [];
    for (const incomingId of this.incoming.persons.keys()) {
      if (!isOpen(incomingId)) {
        continue;
      }
      const { named } = this.sketches.of("incoming", incomingId);
      const nearby = near.get(incomingId) ?? new Set<string>();
      const ids = new Set([
        ...nearby,
        ...[...named].flatMap((key) => hereByName.get(key) ?? []),
      ]);
      const candidates = [...ids]
        .filter((hereId) => !this.taken.has(hereId))
        .flatMap(
          (hereId) => this.weigh(incomingId, hereId, nearby.has(hereId)) ?? []
        )
        .filter(
          (candidate) => candidate.reason !== "name" || isOnlyNamesake(named)
        )
        .toSorted((a, b) => b.support - a.support)
        .slice(0, MOST_CANDIDATES);
      const [first] = candidates;
      if (first) {
        const fitting = candidates.filter(({ reason }) => reason === "fits");
        const single = first.reason === "fits" ? "rival" : first.reason;
        doubts.push({
          hereIds: candidates.map(({ hereId }) => hereId),
          incomingId,
          reason: fitting.length > 1 ? "several" : single,
        });
      }
    }
    return doubts;
  }
}

/**
 * The persons of the file that no pair was found for although someone here
 * comes to mind. Each is a question for the user; left open, the person
 * comes in as one of their own. A person here who has their pair, and a
 * person of the file in `apart`, is in no question.
 */
export const pairingDoubts = (
  here: TreeSnapshot,
  incoming: TreeSnapshot,
  pairs: readonly PersonPair[],
  apart: ReadonlySet<string> = new Set()
): PairingDoubt[] =>
  new Doubts(here, incoming, new Set(pairs.map((pair) => pair.hereId))).all(
    pairs,
    apart
  );
