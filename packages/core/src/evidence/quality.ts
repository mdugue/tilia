import type { CitationSourceKind, InformantKind } from "../schema/evidence";

/** GEDCOM QUAY: 0 unreliable or estimated .. 3 direct and primary. */
const QUAYS = [0, 1, 2, 3] as const;
export type Quay = (typeof QUAYS)[number];

interface Assessment {
  /** QUAY a file brought, kept until someone answers the questions. */
  quality: number | null;
  sourceKind: CitationSourceKind | null;
  informant: InformantKind | null;
}

/**
 * GEDCOM QUAY for one use of a citation. GEDCOM prescribes no mapping from
 * the questions of Evidence Explained; this is Urahn's, in one place:
 * an original told first-hand is 3, a derivative told first-hand 2,
 * hearsay, an unknown informant or an authored work 1. With no answer the
 * QUAY of the file stays; with neither there is none.
 */
export const quayOf = ({
  quality,
  sourceKind,
  informant,
}: Assessment): Quay | null => {
  if (sourceKind === null && informant === null) {
    return quality === null
      ? null
      : (QUAYS[Math.min(3, Math.max(0, Math.round(quality)))] ?? null);
  }
  if (
    sourceKind === "authored" ||
    informant === "secondary" ||
    informant === "unknown"
  ) {
    return 1;
  }
  if (sourceKind === "derivative") {
    return 2;
  }
  if (sourceKind === "original" && informant === "primary") {
    return 3;
  }
  // An original with the informant open, or first-hand with the kind
  // open: good, but not proven to be both.
  return 2;
};
