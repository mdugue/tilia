import {
  birthOf,
  createVariety,
  deathOf,
  marriagesToldBy,
  displayName,
  isTreatedAsLiving,
  tellLife,
  targetKey,
  yearOf,
  fromCanonical,
} from "@urahn/core";
import type { BookEntry, BookPlan, TreeSnapshot } from "@urahn/core";
import { useMemo } from "react";

import { faceOf } from "../../components/person-avatar";
import { useTranslation } from "../../i18n";
import type { Locale } from "../../i18n";
import { formatDateValue } from "../../lib/labels";

export type BookFont = "serif" | "sans";

const NOTE_LIMIT = 700;

const placeOf = (
  snapshot: TreeSnapshot,
  placeId: string | null | undefined
): string => {
  let place = placeId ? snapshot.places.get(placeId) : undefined;
  while (place?.type === "building" && place.parentId) {
    place = snapshot.places.get(place.parentId);
  }
  return place?.name ?? "";
};

/** "* 12. März 1851 Lindenthal · † 3. Januar 1919 Dresden". */
const lifeLine = (
  snapshot: TreeSnapshot,
  personId: string,
  locale: Locale,
  living: boolean
): string => {
  const birth = birthOf(snapshot, personId);
  const death = deathOf(snapshot, personId);
  if (living) {
    const year = birth?.dateValue
      ? yearOf(fromCanonical(birth.dateValue))
      : null;
    return year === null ? "" : `* ${year}`;
  }
  const part = (sign: string, event: typeof birth) =>
    event
      ? [
          sign,
          formatDateValue(event.dateValue, locale),
          placeOf(snapshot, event.placeId),
        ]
          .filter(Boolean)
          .join(" ")
      : "";
  return [part("*", birth), part("†", death)]
    .filter((text) => text.length > 1)
    .join(" · ");
};

const noteOf = (snapshot: TreeSnapshot, personId: string): string | null => {
  const body = snapshot.notesByTarget
    .get(targetKey("person", personId))?.[0]
    ?.body?.trim();
  if (!body) {
    return null;
  }
  return body.length > NOTE_LIMIT
    ? `${body.slice(0, NOTE_LIMIT).trimEnd()} …`
    : body;
};

interface Told {
  entry: BookEntry;
  name: string;
  line: string;
  portrait: string | null;
  story: ReturnType<typeof tellLife> | null;
  note: string | null;
}

/** The person of the book who lived longest, by the dates the tree has. */
const oldestIn = (snapshot: TreeSnapshot, plan: BookPlan): string | null => {
  let oldest: string | null = null;
  let longest = 0;
  for (const chapter of plan.chapters) {
    for (const entry of chapter.entries) {
      const born = birthOf(snapshot, entry.personId)?.dateSortMin;
      const died = deathOf(snapshot, entry.personId)?.dateSortMax;
      if (born && died && died - born > longest) {
        longest = died - born;
        oldest = entry.personId;
      }
    }
  }
  return oldest;
};

/** Tells every life of the book once, in the order the book is read. */
const useToldLives = (
  snapshot: TreeSnapshot,
  plan: BookPlan,
  locale: Locale
): Told[][] =>
  useMemo(() => {
    const variety = createVariety();
    const toldBy = marriagesToldBy(plan);
    const oldest = oldestIn(snapshot, plan);
    return plan.chapters.map((chapter) =>
      chapter.entries.map((entry): Told => {
        const told = !(entry.living || entry.seeNumber);
        return {
          entry,
          line: lifeLine(snapshot, entry.personId, locale, entry.living),
          name: displayName(snapshot, entry.personId),
          note: told ? noteOf(snapshot, entry.personId) : null,
          portrait: entry.living
            ? null
            : faceOf(snapshot, entry.personId).portrait,
          story: told
            ? tellLife(snapshot, entry.personId, {
                locale,
                numberOf: plan.numberOf,
                oldest: entry.personId === oldest,
                toldWith: toldBy.get(entry.personId),
                variety,
              })
            : null,
        };
      })
    );
  }, [snapshot, plan, locale]);

const GENERATION_NAMES = 6;

/**
 * The book as it is read and printed: a title page, then one chapter per
 * generation with every person's life told in prose, sources as footnotes.
 */
/** "Dezember 2026": when the book was made, for its title page. */
const thisMonth = (locale: string): string =>
  new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(
    new Date()
  );

export const BookPages = ({
  snapshot,
  plan,
  locale,
  font,
  printed = false,
}: {
  snapshot: TreeSnapshot;
  plan: BookPlan;
  locale: Locale;
  font: BookFont;
  printed?: boolean;
}) => {
  const { t } = useTranslation("book");
  const lives = useToldLives(snapshot, plan, locale);
  const rootName = displayName(snapshot, plan.rootId);
  const today = thisMonth(locale);
  return (
    <article
      className="urahn-book"
      data-font={font}
      data-printed={printed ? "" : undefined}
    >
      <section className="book-title">
        <p className="book-kicker">{t("kicker")}</p>
        <h1>{t("titleFor", { name: rootName })}</h1>
        <p>
          {t("extent", {
            count: plan.personCount,
            generations: plan.chapters.length,
          })}
        </p>
        <p className="book-made">{t("made", { date: today })}</p>
      </section>
      {plan.chapters.map((chapter, index) => (
        <section className="book-chapter" key={chapter.generation}>
          <header>
            <p className="book-kicker">
              {t("generation", { count: chapter.generation })}
            </p>
            <h2>
              {chapter.generation <= GENERATION_NAMES
                ? t(`generationName.${chapter.generation}`)
                : t("generationName.more")}
            </h2>
          </header>
          {(lives[index] ?? []).map((told) => (
            <div className="book-entry" key={told.entry.number}>
              {told.portrait ? (
                <img alt="" className="book-portrait" src={told.portrait} />
              ) : null}
              <h3>
                <span className="book-number">{told.entry.number}</span>
                {told.name}
              </h3>
              {told.line ? <p className="book-dates">{told.line}</p> : null}
              {told.entry.seeNumber ? (
                <p className="book-see">
                  {t("see", { number: told.entry.seeNumber })}
                </p>
              ) : null}
              {told.entry.living ? (
                <p className="book-see">{t("living")}</p>
              ) : null}
              {told.story?.paragraphs.map((paragraph, at) => (
                // oxlint-disable-next-line react/no-array-index-key -- paragraphs have no identity of their own
                <p key={at}>
                  {paragraph.map((sentence, position) => (
                    // oxlint-disable-next-line react/no-array-index-key -- sentences have no identity of their own
                    <span key={position}>
                      {position > 0 ? " " : ""}
                      {sentence.text}
                      {sentence.notes.length > 0 ? (
                        <sup>{sentence.notes.join(",")}</sup>
                      ) : null}
                    </span>
                  ))}
                </p>
              ))}
              {told.note ? (
                <blockquote>
                  <span>{t("fromNotes")}</span>
                  {told.note}
                </blockquote>
              ) : null}
              {told.story && told.story.footnotes.length > 0 ? (
                <ol className="book-notes">
                  {told.story.footnotes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ol>
              ) : null}
            </div>
          ))}
        </section>
      ))}
    </article>
  );
};

export const isLivingRoot = (
  snapshot: TreeSnapshot,
  personId: string
): boolean => isTreatedAsLiving(snapshot, personId);
