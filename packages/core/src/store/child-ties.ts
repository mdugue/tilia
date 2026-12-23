import type { ParentRelation } from "../schema";

/** Two records of a child that name a different tie to the same parent. */
export interface TieClash {
  childId: string;
  parentId: string;
  /** What the records say; without an answer the first one holds. */
  relations: readonly ParentRelation[];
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
 * given, else the one of the record that is kept.
 */
export class ChildTies {
  private readonly answers: ReadonlyMap<string, ParentRelation>;
  private readonly found = new Map<string, TieClash>();

  constructor(answers: readonly TieAnswer[] = []) {
    this.answers = new Map(
      answers.map((answer) => [tieKey(answer), answer.relation])
    );
  }

  get clashes(): TieClash[] {
    return [...this.found.values()];
  }

  settle(
    childId: string,
    parentId: string,
    kept: ParentRelation,
    other: ParentRelation
  ): ParentRelation {
    const key = tieKey({ childId, parentId });
    const said = this.found.get(key)?.relations ?? [];
    this.found.set(key, {
      childId,
      parentId,
      relations: [...new Set([...said, kept, other])],
    });
    return this.answers.get(key) ?? kept;
  }
}
