import type { ParentRelation } from "../schema";

/** Two records of a child that name a different tie to the same parent. */
export interface TieClash {
  childId: string;
  parentId: string;
  /** What the records say; without an answer the first one holds. */
  relations: readonly [ParentRelation, ...ParentRelation[]];
}

/** The tie that is right, as the user says. */
export interface TieAnswer {
  childId: string;
  parentId: string;
  relation: ParentRelation;
}

/** One child and one parent, as a key. */
export const tieKey = ({
  childId,
  parentId,
}: Pick<TieClash, "childId" | "parentId">): string => `${childId}:${parentId}`;

/**
 * The ties of children that a merge finds told in two ways. A child has one
 * tie to each parent of a family, so only one of them can stay: the answer
 * given, else the one of the record that is kept. A merge in several steps
 * only collects here and writes the answers last (`mergeDuplicate`), to the
 * rows that spoke for two and no others: what another family says of the
 * child is a statement of its own.
 */
export class ChildTies {
  private readonly answers: ReadonlyMap<string, ParentRelation>;
  private readonly became: ReadonlyMap<string, string>;
  private readonly found = new Map<string, TieClash>();
  private readonly settledAt = new Map<string, Set<string>>();
  private readonly foldedInto = new Map<string, string>();

  /**
   * `became` names the persons who become one with another in this merge: a
   * tie can be found told in two ways before its parent does.
   */
  constructor(
    answers: readonly TieAnswer[] = [],
    became: ReadonlyMap<string, string> = new Map()
  ) {
    this.answers = new Map(
      answers.map((answer) => [tieKey(answer), answer.relation])
    );
    this.became = became;
  }

  get clashes(): TieClash[] {
    return [...this.found.values()];
  }

  /** The rows a clash was settled at, as they are called now. */
  rowsOf(clash: TieClash): Set<string> {
    const rowNow = (id: string): string => {
      const next = this.foldedInto.get(id);
      return next === undefined ? id : rowNow(next);
    };
    return new Set([...(this.settledAt.get(tieKey(clash)) ?? [])].map(rowNow));
  }

  /** The child's row that goes, and the one that speaks for it from now on. */
  fold(goneId: string, keptId: string): void {
    this.foldedInto.set(goneId, keptId);
  }

  /** Which of two ties holds; at a place without a parent nobody is asked. */
  settle(
    row: { id: string; childId: string },
    parentId: string | undefined,
    kept: ParentRelation,
    other: ParentRelation
  ): ParentRelation {
    if (!parentId) {
      return kept;
    }
    const pair = {
      childId: this.became.get(row.childId) ?? row.childId,
      parentId: this.became.get(parentId) ?? parentId,
    };
    const key = tieKey(pair);
    const [first, ...said] = this.found.get(key)?.relations ?? [kept];
    const further = new Set([...said, kept, other]);
    further.delete(first);
    this.found.set(key, { ...pair, relations: [first, ...further] });
    this.settledAt.set(key, (this.settledAt.get(key) ?? new Set()).add(row.id));
    return this.answers.get(key) ?? kept;
  }
}
