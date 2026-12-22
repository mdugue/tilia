import {
  isCloselyDated,
  livedApart,
  sexesConflict,
  shares,
  yearsConflict,
} from "../sanity/likeness";
import type { YearRange } from "../sanity/likeness";
import { relativesOf } from "../snapshot/selectors";
import type { TreeSnapshot } from "../snapshot/types";
import type { PersonPair } from "./match";
import { datedAlike, isPartOfName, Sketches } from "./sketch";
import type { Sketch } from "./sketch";

/**
 * Why a person of the file is not simply taken for the one here who comes
 * to mind:
 * - `several`: more than one person here fits;
 * - `rival`: a second person of the file fits the one here as well;
 * - `birth` / `death`: the two are alike, but this date differs;
 * - `givenName`: the two are alike, but one has more given names;
 * - `surname`: given name and birthday are one, the surname is not;
 * - `name`: only the name says so.
 */
export type DoubtReason =
  | "several"
  | "rival"
  | "birth"
  | "death"
  | "givenName"
  | "surname"
  | "name";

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

const yearsApart = (a: YearRange | null, b: YearRange | null): number =>
  a && b ? Math.max(a[0], b[0]) - Math.min(a[1], b[1]) : 0;

interface Candidate {
  hereId: string;
  reason: "fits" | "birth" | "death" | "givenName" | "surname" | "name";
  /** How much says that the two are one person. */
  support: number;
}

/** How far the names are one; `null` where a given name contradicts. */
const nameTie = (
  a: Sketch,
  b: Sketch
): "fits" | "givenName" | "surname" | null => {
  if (shares(a.named, b.named)) {
    return "fits";
  }
  if (!isPartOfName(a, b)) {
    return null;
  }
  return shares(a.short, b.short) ? "givenName" : "surname";
};

/** The one date that differs by a slip of the pen; `far` for more than one. */
const slipOf = (a: Sketch, b: Sketch): "birth" | "death" | "far" | null => {
  const birth = yearsConflict(a.birth, b.birth);
  const death = yearsConflict(a.death, b.death);
  if (!(birth || death)) {
    return null;
  }
  const years = Math.max(
    yearsApart(a.birth, b.birth),
    yearsApart(a.death, b.death)
  );
  if ((birth && death) || years > MAX_SLIP_YEARS) {
    return "far";
  }
  return birth ? "birth" : "death";
};

const cannotBeOne = (a: Sketch, b: Sketch): boolean =>
  sexesConflict(a.sex, b.sex) || livedApart(a, b);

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

  /**
   * Both have parents, and none of them has one name. A partner of another
   * name says nothing: there can be several in a life, and each of two
   * families writes down its own.
   */
  private parentsDiffer(incomingId: string, hereId: string): boolean {
    const parentsOf = (side: "here" | "incoming", id: string) =>
      relativesOf(this[side], id)
        .filter(([relation]) => relation === "parent")
        .map(([, parentId]) => this.sketches.of(side, parentId).given);
    const theirs = parentsOf("incoming", incomingId);
    const ours = parentsOf("here", hereId);
    return (
      theirs.length > 0 &&
      ours.length > 0 &&
      !theirs.some((one) => ours.some((other) => shares(one, other)))
    );
  }

  /** What speaks for the two being one person, and what against. */
  weigh(
    incomingId: string,
    hereId: string,
    { isNear, isOnlyNamesake }: { isNear: boolean; isOnlyNamesake: boolean }
  ): Candidate | null {
    const theirs = this.sketches.of("incoming", incomingId);
    const ours = this.sketches.of("here", hereId);
    const tie = nameTie(theirs, ours);
    if (cannotBeOne(theirs, ours) || (!isNear && tie === null)) {
      return null;
    }
    const isWhole = isNear || tie === "fits";
    /** Not found through the family, and the parents are other people. */
    const parentsObject = !isNear && this.parentsDiffer(incomingId, hereId);
    const support =
      Number(isNear) +
      Number(datedAlike(theirs, ours)) +
      Number(this.sketches.shareRelative(incomingId, hereId));
    /** The name alone is enough: nobody else has it. */
    const nameTells = tie === "fits" && isOnlyNamesake && !parentsObject;
    const slip = slipOf(theirs, ours);
    if (slip) {
      const isAlike = isWhole && !parentsObject && (support > 0 || nameTells);
      return slip !== "far" && isAlike
        ? { hereId, reason: slip, support }
        : null;
    }
    if (support > 0 && (isWhole || !parentsObject)) {
      return {
        hereId,
        reason: tie ?? "fits",
        support: support + Number(tie === "fits"),
      };
    }
    return nameTells && sayTooLittle(theirs, ours)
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
    const hereByName = this.sketches.by("here", "named");
    const incomingByName = this.sketches.by("incoming", "named");
    const hereByShort = this.sketches.by("here", "short");
    const hereByBirthday = this.sketches.by("here", "bornOn");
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
      const { bornOn, named, short } = this.sketches.of("incoming", incomingId);
      const nearby = near.get(incomingId) ?? new Set<string>();
      const onlyNamesake = isOnlyNamesake(named);
      const ids = new Set([
        ...nearby,
        ...[...named].flatMap((key) => hereByName.get(key) ?? []),
        ...[...short].flatMap((key) => hereByShort.get(key) ?? []),
        ...[...bornOn].flatMap((key) => hereByBirthday.get(key) ?? []),
      ]);
      const candidates = [...ids]
        .filter((hereId) => !this.taken.has(hereId))
        .flatMap(
          (hereId) =>
            this.weigh(incomingId, hereId, {
              isNear: nearby.has(hereId),
              isOnlyNamesake: onlyNamesake,
            }) ?? []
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
