import type { HistoricalDate } from "../dates";
import type { SourceType } from "../schema";
import type { CitationTarget } from "../store/commands";
import type { Rng } from "./kit/prng";
import {
  certificateOf,
  documentSlug,
  letterOf,
  passengerListOf,
  registerCardPng,
  registerFacsimile,
  transcriptPdf,
} from "./media/documents";
import type { DocumentSubject } from "./media/documents";
import { planMedia } from "./media/plan";
import type { PlacePicture } from "./media/plan";
import type { MediaDraft } from "./media/types";
import type { DemoCatalog } from "./model";
import type { PortraitAsset } from "./options";

/*
 * Media of the small demo: a portrait for everyone who grew up, wedding and
 * family photos, a few gravestones, views of the places, and a facsimile
 * for every citation the demo already has.
 */

export interface SmallCitation {
  citationId: string;
  sourceId: string;
  sourceTitle: string;
  sourceType: SourceType;
  page: string;
  date: HistoricalDate | null;
  transcription: string | null;
  targets: CitationTarget[];
}

export interface SmallMediaInput {
  catalog: DemoCatalog;
  citations: readonly SmallCitation[];
  places: readonly PlacePicture[];
  rng: Rng;
  portraits?: readonly PortraitAsset[];
}

const SHARES = {
  document: 1,
  gravestone: 0.3,
  group: 1,
  portrait: 1,
  showcaseGravestone: 0,
  wedding: 1,
} as const;

const subjectOf = (citation: SmallCitation): DocumentSubject => ({
  date: citation.date,
  heading: citation.sourceTitle,
  page: citation.page,
  slug: documentSlug(citation.sourceTitle, citation.page),
  status: citation.transcription === null ? "manual" : "verified",
  targets: [
    { id: citation.citationId, kind: "citation" },
    ...citation.targets,
    { id: citation.sourceId, kind: "source" },
  ],
  text: citation.transcription,
  title: `${citation.sourceTitle}, ${citation.page}`,
});

const facsimileOf = (citation: SmallCitation, rng: Rng): MediaDraft => {
  const subject = subjectOf(citation);
  if (citation.sourceType === "civil_register") {
    return certificateOf(
      { ...subject, text: `Geburtseintrag ${citation.page}.` },
      rng
    );
  }
  if (citation.sourceType === "letter") {
    return letterOf(subject);
  }
  if (citation.sourceType === "other") {
    return passengerListOf(
      subject,
      {
        age: "25",
        destination: "New York",
        name: "Lindner, Emilie Auguste",
        origin: "Sachsen",
      },
      rng
    );
  }
  return registerFacsimile(subject, rng);
};

/** All media drafts of the small demo. */
export const planSmallMedia = (input: SmallMediaInput): MediaDraft[] => {
  const drafts = planMedia({
    catalog: input.catalog,
    cited: [],
    distinctPortraits: true,
    places: input.places,
    portraits: input.portraits,
    rng: input.rng.fork("media"),
    shares: SHARES,
  });
  const transcribed = input.citations.filter(
    (citation) => citation.transcription !== null
  );
  for (const citation of input.citations) {
    const rng = input.rng.fork(`document:${citation.citationId}`);
    drafts.push(facsimileOf(citation, rng));
  }
  const [first, second] = transcribed;
  if (first) {
    drafts.push(
      registerCardPng(subjectOf(first), input.rng.fork("card")),
      transcriptPdf({ ...subjectOf(first), status: "ai_draft" })
    );
  }
  if (second) {
    drafts.push(registerCardPng(subjectOf(second), input.rng.fork("card2")));
  }
  return drafts;
};
