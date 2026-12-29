import { displayName } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { useMemo } from "react";

import { lifespanOf } from "../../lib/event-year";
import { searchEntry } from "../../lib/search";
import type { SearchEntry, SearchResult } from "../../lib/search";
import { personNames } from "../../lib/search-texts";
import { useRegisterSearch } from "../../lib/use-register-search";
import type { MergeModel } from "./model";

/**
 * Persons by what a row of the page shows of them: every name they go by,
 * and the years of their life, which read the same in every language.
 */
export const buildNameIndex = (snapshot: TreeSnapshot): SearchEntry[] =>
  [...snapshot.persons.keys()].map((id) =>
    searchEntry({
      id,
      names: personNames(snapshot, id),
      shown: lifespanOf(snapshot, id, "en"),
      shownName: displayName(snapshot, id),
      texts: [],
    })
  );

/** The lists of the page, each with the persons a search leaves in it. */
type Listed = Pick<
  MergeModel,
  | "assigned"
  | "branches"
  | "deletedIds"
  | "differing"
  | "known"
  | "questions"
  | "same"
>;

/** Narrows the lists to the persons found on either side. */
const listedIn = (
  model: Listed,
  here: SearchResult,
  incoming: SearchResult
): Listed => {
  const isFound = (
    incomingId: string | null,
    ...hereIds: readonly string[]
  ): boolean =>
    (incomingId !== null && incoming.finds.has(incomingId)) ||
    hereIds.some((id) => here.finds.has(id));
  return {
    assigned: model.assigned.filter(({ hereId, incomingId }) =>
      isFound(incomingId, hereId)
    ),
    branches: model.branches
      .map((branch) => ({
        ...branch,
        ids: branch.ids.filter((id) => isFound(id)),
      }))
      .filter(({ ids }) => ids.length > 0),
    deletedIds: model.deletedIds.filter((id) => isFound(null, id)),
    differing: model.differing.filter(({ personIds }) =>
      isFound(null, ...personIds)
    ),
    known: model.known.filter(({ pair }) =>
      isFound(pair.incomingId, pair.hereId)
    ),
    questions: model.questions.filter(({ hereIds, incomingId }) =>
      isFound(incomingId, ...hereIds)
    ),
    same: model.same.filter(({ pair }) =>
      isFound(pair.incomingId, pair.hereId)
    ),
  };
};

/** The lists as the search leaves them; `null` when nothing is searched. */
export const useMergeSearch = (
  model: Listed,
  query: string,
  here: TreeSnapshot,
  incoming: TreeSnapshot
): Listed | null => {
  const foundHere = useRegisterSearch(here, query, buildNameIndex);
  const foundThere = useRegisterSearch(incoming, query, buildNameIndex);
  return useMemo(
    () =>
      foundHere && foundThere ? listedIn(model, foundHere, foundThere) : null,
    [model, foundHere, foundThere]
  );
};
