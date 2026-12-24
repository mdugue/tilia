import { useEffect, useMemo } from "react";
import { create } from "zustand";

import { usePlayheadValue } from "../../lib/playhead";
import { useSnapshot } from "../../state/app";
import { useTreeEditing } from "../tree/root";
import { useFamilyClock } from "./clock";
import { useFamilyFilter } from "./filter";
import { allYearsOf } from "./rows";
import { livedIn } from "./years";

/*
 * Who stands out in a picture around a person: those the shared filter and
 * the year let through. Everybody else stays where they are and turns pale.
 * A store, so that while the years play only who changes is drawn anew.
 */
const useLit = create<{ hits: ReadonlySet<string> | null }>(() => ({
  hits: null,
}));

/** Who matches; `null` while nothing is asked for. */
export const useHits = (): ReadonlySet<string> | null =>
  useLit((state) => state.hits);

/** The mark of a person who does not match, for the element that shows them. */
export const usePale = (
  personId: string | null | undefined
): { "data-pale"?: "" } => {
  const pale = useLit(
    ({ hits }) =>
      hits !== null && Boolean(personId) && !hits.has(personId ?? "")
  );
  return pale ? { "data-pale": "" } : {};
};

/** Works out who is lit, for every picture; none while the tree is edited. */
export const LitPersons = () => {
  const snapshot = useSnapshot();
  const editing = useTreeEditing();
  const { matching, rows } = useFamilyFilter();
  const { playhead, timed } = useFamilyClock();
  const now = usePlayheadValue(playhead, (head) => Math.floor(head.now()));
  const year = timed ? now : null;
  const hits = useMemo(() => {
    if (editing || (matching.length === rows.length && year === null)) {
      return null;
    }
    const years = allYearsOf(snapshot);
    return new Set(
      matching.flatMap(({ id }) =>
        year === null || livedIn(years.get(id), year) ? [id] : []
      )
    );
  }, [editing, matching, rows, year, snapshot]);
  useEffect(() => {
    useLit.setState({ hits });
  }, [hits]);
  useEffect(
    () => () => {
      useLit.setState({ hits: null });
    },
    []
  );
  return null;
};
