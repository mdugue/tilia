import {
  createMenuController,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import type { MenuController } from "@ui-sdk/react/menu";
import { Textarea } from "@ui-sdk/react/textarea";
import {
  birthOf,
  createVariety,
  deathOf,
  marriagesToldBy,
  displayName,
  nextWording,
  isTreatedAsLiving,
  tellLife,
  targetKey,
  yearOf,
  fromCanonical,
} from "@urahn/core";
import type {
  BookEntry,
  BookPlan,
  StoryPart,
  StorySentence,
  TreeSnapshot,
} from "@urahn/core";
import {
  EyeIcon,
  EyeOffIcon,
  PencilLineIcon,
  RefreshCwIcon,
  Undo2Icon,
} from "lucide-react";
import { useMemo, useState } from "react";

import { faceOf } from "../../components/person-avatar";
import { useTranslation } from "../../i18n";
import type { Locale } from "../../i18n";
import { formatDateValue } from "../../lib/labels";
import {
  pickWording,
  resetLife,
  toggleSentence,
  useBookText,
  writeParagraph,
} from "./adjust";
import type { BookText } from "./adjust";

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
  locale: Locale,
  text: BookText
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
                adjustments: text.lives[entry.personId],
                locale,
                numberOf:
                  text.style.numbers === false ? undefined : plan.numberOf,
                style: text.style,
                oldest: entry.personId === oldest,
                toldWith: toldBy.get(entry.personId),
                variety,
              })
            : null,
        };
      })
    );
  }, [snapshot, plan, locale, text]);

const Notes = ({ notes }: { notes: number[] }) =>
  notes.length > 0 ? <sup>{notes.join(",")}</sup> : null;

/** The sentence a click on the paper chose, and where it stands. */
interface SentenceTarget {
  personId: string;
  part: StoryPart;
  told: StorySentence;
}

/** The paragraph being written in the reader's own words. */
interface Writing {
  personId: string;
  part: StoryPart;
}

type SentenceMenuController = MenuController<SentenceTarget>;

/** One menu for every sentence of the book (only one book is adjusted). */
const sentenceMenu: SentenceMenuController =
  createMenuController<SentenceTarget>();

/** One sentence while adjusting: a button that opens the book's menu. */
const AdjustableSentence = ({
  menu,
  target,
}: {
  menu: SentenceMenuController;
  target: SentenceTarget;
}) => (
  <MenuTrigger
    controller={menu}
    payload={target}
    render={
      <span
        className="book-sentence"
        data-hidden={target.told.hidden ? "" : undefined}
      />
    }
  >
    {target.told.text}
    <Notes notes={target.told.notes} />
  </MenuTrigger>
);

/** What can be done to the sentence clicked: one menu for the whole book. */
const SentenceMenu = ({
  menu,
  onWrite,
}: {
  menu: SentenceMenuController;
  onWrite: (writing: Writing) => void;
}) => {
  const { t } = useTranslation("book");
  return (
    <Menu controller={menu}>
      <MenuContent<SentenceTarget>>
        {(state) => {
          const target = state.payload;
          if (!target) {
            return null;
          }
          const { personId, part, told } = target;
          const next = told.hidden ? null : nextWording(told.choices);
          return (
            <>
              {next ? (
                <MenuItem
                  onSelect={() => {
                    pickWording(personId, next);
                  }}
                  value="reword"
                >
                  <RefreshCwIcon aria-hidden="true" />
                  {t("adjust.reword")}
                </MenuItem>
              ) : null}
              <MenuItem
                onSelect={() => {
                  toggleSentence(personId, told.key ?? "");
                }}
                value="hide"
              >
                {told.hidden ? (
                  <EyeIcon aria-hidden="true" />
                ) : (
                  <EyeOffIcon aria-hidden="true" />
                )}
                {told.hidden ? t("adjust.show") : t("adjust.hide")}
              </MenuItem>
              <MenuItem
                onSelect={() => {
                  onWrite({ part, personId });
                }}
                value="write"
              >
                <PencilLineIcon aria-hidden="true" />
                {t("adjust.write")}
              </MenuItem>
            </>
          );
        }}
      </MenuContent>
    </Menu>
  );
};

/** A paragraph written in the reader's own words, in place. */
const OwnParagraph = ({
  personId,
  part,
  start,
  onDone,
}: {
  personId: string;
  part: StoryPart;
  start: string;
  onDone: () => void;
}) => {
  const { t } = useTranslation("book");
  const [value, setValue] = useState(start);
  return (
    <Textarea
      aria-label={t("adjust.ownLabel")}
      autoFocus
      autoResize
      className="book-own"
      onBlur={() => {
        writeParagraph(personId, part, value);
        onDone();
      }}
      onChange={(event) => {
        setValue(event.currentTarget.value);
      }}
      value={value}
    />
  );
};

const Paragraph = ({
  adjusting,
  menu,
  personId,
  part,
  paragraph,
  onWrite,
}: {
  adjusting: boolean;
  menu: SentenceMenuController;
  personId: string;
  part: StoryPart;
  paragraph: StorySentence[];
  onWrite: (part: StoryPart) => void;
}) => {
  const { t } = useTranslation("book");
  const own = paragraph[0]?.own === true;
  if (!adjusting) {
    const shown = paragraph.filter((told) => !told.hidden);
    return shown.length > 0 ? (
      <p>
        {shown.map((told, position) => (
          <span key={told.key ?? position}>
            {position > 0 ? " " : ""}
            {told.text}
            <Notes notes={told.notes} />
          </span>
        ))}
      </p>
    ) : null;
  }
  if (own) {
    return (
      <p>
        {paragraph[0]?.text}{" "}
        <button
          className="book-undo"
          onClick={() => {
            onWrite(part);
          }}
          type="button"
        >
          <PencilLineIcon aria-hidden="true" />
          {t("adjust.edit")}
        </button>{" "}
        <button
          className="book-undo"
          onClick={() => {
            writeParagraph(personId, part, "");
          }}
          type="button"
        >
          <Undo2Icon aria-hidden="true" />
          {t("adjust.toldAgain")}
        </button>
      </p>
    );
  }
  return (
    <p>
      {paragraph.map((told, position) => (
        <span key={told.key ?? position}>
          {position > 0 ? " " : ""}
          <AdjustableSentence menu={menu} target={{ part, personId, told }} />
        </span>
      ))}
    </p>
  );
};

/** The told life of one person: read, or adjusted sentence by sentence. */
const Story = ({
  adjusting,
  menu,
  personId,
  story,
  writing,
  onWrite,
}: {
  adjusting: boolean;
  menu: SentenceMenuController;
  personId: string;
  story: NonNullable<Told["story"]>;
  /** The paragraph of this life being written, if one is. */
  writing: StoryPart | null;
  onWrite: (writing: Writing | null) => void;
}) => {
  const { t } = useTranslation("book");
  const life = useBookText().lives[personId];
  const changed = life !== undefined;
  return (
    <>
      {story.paragraphs.map((paragraph, at) => {
        const part = story.parts[at] ?? "origin";
        if (writing === part) {
          const start = paragraph
            .filter((told) => !told.hidden)
            .map((told) => told.text)
            .join(" ");
          return (
            <OwnParagraph
              key={part}
              onDone={() => {
                onWrite(null);
              }}
              part={part}
              personId={personId}
              start={start}
            />
          );
        }
        return (
          <Paragraph
            adjusting={adjusting}
            key={part}
            menu={menu}
            onWrite={(chosen) => {
              onWrite({ part: chosen, personId });
            }}
            paragraph={paragraph}
            part={part}
            personId={personId}
          />
        );
      })}
      {adjusting && changed ? (
        <button
          className="book-undo"
          onClick={() => {
            resetLife(personId);
          }}
          type="button"
        >
          <Undo2Icon aria-hidden="true" />
          {t("adjust.reset")}
        </button>
      ) : null}
    </>
  );
};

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
  adjusting = false,
}: {
  snapshot: TreeSnapshot;
  plan: BookPlan;
  locale: Locale;
  font: BookFont;
  printed?: boolean;
  /** Sentences can be clicked to reword or leave them out. */
  adjusting?: boolean;
}) => {
  const { t } = useTranslation("book");
  const text = useBookText();
  const lives = useToldLives(snapshot, plan, locale, text);
  const menu = sentenceMenu;
  const [writing, setWriting] = useState<Writing | null>(null);
  const rootName = displayName(snapshot, plan.rootId);
  const today = thisMonth(locale);
  return (
    <article
      className="urahn-book"
      data-adjusting={adjusting ? "" : undefined}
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
              {told.story ? (
                <Story
                  adjusting={adjusting}
                  menu={menu}
                  onWrite={setWriting}
                  personId={told.entry.personId}
                  story={told.story}
                  writing={
                    writing?.personId === told.entry.personId
                      ? writing.part
                      : null
                  }
                />
              ) : null}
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
      {adjusting ? <SentenceMenu menu={menu} onWrite={setWriting} /> : null}
    </article>
  );
};

export const isLivingRoot = (
  snapshot: TreeSnapshot,
  personId: string
): boolean => isTreatedAsLiving(snapshot, personId);
